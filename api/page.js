/**
 * Reads one public web page for a review — the platform's own about, terms,
 * privacy and help pages that its findings must cite.
 *
 * The browser cannot fetch another site's pages itself (CORS), and the free
 * proxies it used to go through stopped working: corsproxy.io now demands an
 * API key, and allorigins.win errors or times out. With no page read, every
 * finding lacked a source and a whole review came back "Not assessed".
 * Reading pages here also stops sending every reviewed URL to a third party.
 *
 * A server that fetches URLs for strangers is the classic way into a private
 * network, so this refuses anything but public http(s) on standard ports,
 * checks every redirect hop the same way, returns at most MAX_BYTES of HTML
 * or text, and never forwards cookies or credentials. The result goes back as
 * JSON — never as a page served from this domain.
 */

import { lookup } from 'node:dns/promises';
import net from 'node:net';

const MAX_BYTES     = 2_000_000;
const TIMEOUT_MS    = 10_000;
const MAX_REDIRECTS = 4;
const WINDOW_MS     = 10 * 60 * 1000;
const MAX_PER_IP    = 80;     // a review reads up to 8 pages, so ten reviews
const USER_AGENT    = 'Mozilla/5.0 (compatible; SocialDesignReview/1.0; +https://socialdesignframework.eu)';

/** Per-instance and best-effort, like the one in mistral.js. */
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every(t => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return recent.length > MAX_PER_IP;
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

/** Loopback, private, link-local, carrier-grade NAT, multicast, reserved. */
export function isPrivateAddress(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 198 && (b === 18 || b === 19));
  }
  const v = ip.toLowerCase();
  const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateAddress(mapped[1]);
  // Anything else IPv4-shaped inside IPv6 (hex-mapped, NAT64) is refused
  // rather than decoded.
  return v === '::' || v === '::1' || v.startsWith('::ffff:') || v.startsWith('64:ff9b:') ||
    /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith('ff');
}

/**
 * Throws if the URL is not something a review may read. The address is
 * resolved here and checked; the fetch resolves again, so a DNS answer that
 * changes in between is not caught. There is no private network behind this
 * function to reach, which is why that is accepted rather than engineered.
 */
export async function assertPublicUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw Object.assign(new Error('Not a valid URL'), { status: 400 }); }
  if (!/^https?:$/.test(u.protocol)) throw Object.assign(new Error('Only http and https pages can be read'), { status: 400 });
  if (u.username || u.password) throw Object.assign(new Error('URLs with credentials are not read'), { status: 400 });
  if (u.port && !['80', '443'].includes(u.port)) throw Object.assign(new Error('Only standard ports are read'), { status: 400 });

  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) {
    throw Object.assign(new Error('Private addresses are not read'), { status: 403 });
  }
  const addresses = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => {
    throw Object.assign(new Error('That site could not be found'), { status: 502 });
  });
  if (!addresses.length || addresses.some(a => isPrivateAddress(a.address))) {
    throw Object.assign(new Error('Private addresses are not read'), { status: 403 });
  }
  return u;
}

function charsetOf(contentType, head) {
  const fromHeader = contentType.match(/charset=["']?([\w-]+)/i)?.[1];
  const fromMeta = head.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  const label = (fromHeader || fromMeta || 'utf-8').toLowerCase();
  try { return new TextDecoder(label); } catch { return new TextDecoder('utf-8'); }
}

async function readCapped(response) {
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  const bytes = new Uint8Array(Math.min(size, MAX_BYTES));
  let offset = 0;
  for (const c of chunks) {
    const take = Math.min(c.length, bytes.length - offset);
    bytes.set(c.subarray(0, take), offset);
    offset += take;
    if (offset >= bytes.length) break;
  }
  return bytes;
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }
  if (rateLimited(clientIp(req))) {
    res.setHeader('Retry-After', '600');
    return res.status(429).json({ error: { message: 'Too many pages read. Try again in 10 minutes.' } });
  }

  const target = typeof req.query?.url === 'string' ? req.query.url : '';
  try {
    let url = await assertPublicUrl(target);
    let response;
    for (let hop = 0; ; hop++) {
      response = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1',
          'Accept-Language': 'en,da;q=0.9,*;q=0.5',
        },
      });
      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        if (hop >= MAX_REDIRECTS) throw Object.assign(new Error('Too many redirects'), { status: 502 });
        url = await assertPublicUrl(new URL(location, url).href);
        continue;
      }
      break;
    }

    if (!response.ok) {
      return res.status(502).json({ error: { message: `The page answered ${response.status}` } });
    }
    const contentType = response.headers.get('content-type') || '';
    if (contentType && !/text\/html|application\/xhtml\+xml|text\/plain/i.test(contentType)) {
      response.body?.cancel().catch(() => {});
      return res.status(415).json({ error: { message: 'Not a web page' } });
    }

    const bytes = await readCapped(response);
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
    const html = charsetOf(contentType, head).decode(bytes);

    // Pages change slowly and a review reads the same ones twice (review, then
    // re-analysis), so a short shared cache saves both sides a fetch.
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
    return res.status(200).json({ url: url.href, html });
  } catch (err) {
    const status = err.status || (err.name === 'TimeoutError' ? 504 : 502);
    const message = err.status ? err.message : err.name === 'TimeoutError' ? 'The page took too long to answer' : 'The page could not be read';
    return res.status(status).json({ error: { message } });
  }
}
