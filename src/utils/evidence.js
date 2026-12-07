/**
 * Evidence for a review: which pages were read, and what they say.
 *
 * A review used to see 4,000 characters of one page. Everything a platform says
 * about export, moderation or funding lives on other pages, so "not on this
 * page" was routinely reported as "does not exist". This reads the platform's
 * own about / terms / privacy / help pages too, gives each an id (S1, S2 ...)
 * findings must cite, and hands each dimension the passages relevant to it.
 */

const MAX_PAGES = 8;
const MAX_PAGE_CHARS = 60000;
const MIN_USEFUL_CHARS = 300;
const OPENING_CHARS = 1000;   // of the homepage, given to every dimension   // below this it is probably an unrendered SPA shell

// Any platform, any common European language. Languages missing here still get
// pages: see the filler step in collectEvidence.
const POLICY_LINK = new RegExp([
  'about', '\\bom\\b', 'über|ueber-uns|\\bueber', 'propos', 'acerca|sobre', 'chi-siamo|chi siamo', 'over-ons|over ons', 'o-nas|o nas', 'tietoa', 'mission',
  'terms', 'vilk[aåo]+r', 'villkor', 'nutzungsbeding|\\bagb\\b', 'conditions', 'condiciones|termos|t[eé]rminos', 'termini', 'voorwaarden', 'regulamin', 'k[aä]ytt[oö]ehdot',
  'privacy|privatliv|personvern|integritet', 'datenschutz', 'confidentialit', 'privacidad', 'prywatno', 'tietosuoja',
  'rules|regler|regeln|r[eè]gles|normas|regole|regels', 'guideline|retningslinj|richtlin', 'community-standards', 'moderation|moderer', 'safety|sikkerhed|sicherheit',
  'faq|help|support|hilfe|aide\\b|ayuda|aiuto|ajuda|pomoc', 'hj(?:æ|ae|ä|e)lp', 'vejledning', 'changelog|release-notes|nyheder',
  'pricing|priser|preise|tarifs|precios', 'transparen', 'interoperab', 'impressum', 'projektbeskriv',
].join('|'), 'i');

/** Danish and English stems; matched case-insensitively against passages. */
const KEYWORDS = {
  'social-object':    ['post', 'opslag', 'export', 'eksport', 'zip', 'portab', 'open source', 'reklam', 'advert', 'redigere', 'edited'],
  identity:           ['identi', 'mitid', 'verif', 'anonym', 'pseudonym', 'cpr', 'real name', 'profil', 'hash'],
  conversations:      ['kommentar', 'comment', 'besked', 'message', 'tråd', 'thread', 'notif', 'bot', 'krypter', 'encrypt'],
  sharing:            ['share', 'sharing', 'deling', 'dele ', 'gemme', 'bookmark', 'offentlig', 'public', 'feed', 'fediverse'],
  presence:           ['online', 'last seen', 'sidst aktiv', 'read receipt', 'læst', 'typing', 'lokation', 'location', 'notif'],
  relationships:      ['friend', 'ven', 'follow', 'følg', 'kontakt', 'contact', 'connection', 'netværk'],
  reputation:         ['reaktion', 'reaction', 'like', 'badge', 'populær', 'popular', 'rating', 'verif'],
  groups:             ['gruppe', 'group', 'admin', 'moderator', 'rolle', 'role', 'regler', 'rules', 'medlem', 'member'],
  agency:             ['export', 'eksport', 'slet', 'delet', 'algorit', 'sorter', 'sort', 'chronolog', 'kronolog', 'notif', 'indstilling', 'settings'],
  'enable-dimension': ['regler', 'rules', 'moderat', 'ejer', 'owner', 'demokrat', 'govern', 'welcome', 'velkom'],
  'grow-dimension':   ['finans', 'fund', 'fond', 'non-profit', 'business', 'forretning', 'reklam', 'advert', 'ejer', 'owner', 'interoperab'],
  'protect-dimension':['anmeld', 'report', 'klage', 'appeal', 'complain', 'moderat', 'sikker', 'safety', 'begrund', '18', 'børn', 'child'],
};

/** Origins that share a site: example.dk matches app.example.dk, but a.co.uk does not match b.co.uk. */
export function sameSite(a, b) {
  const site = (h) => {
    const p = h.toLowerCase().split('.');
    return p.slice(p.length > 2 && p[p.length - 2].length <= 3 ? -3 : -2).join('.');
  };
  try {
    const x = new URL(a).hostname, y = new URL(b).hostname;
    return x === y || site(x) === site(y) || x.endsWith(`.${y}`) || y.endsWith(`.${x}`);
  } catch { return false; }
}

export function normaliseUrl(raw, base) {
  try {
    const u = new URL(raw, base);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = '';
    u.search = '';
    return u.href.replace(/\/$/, '');
  } catch { return null; }
}

/** URLs pasted into the free-text description are sources, not prose. */
export function extractUrls(text = '') {
  return (text.match(/https?:\/\/[^\s<>"')\]]+/g) || [])
    .map(u => normaliseUrl(u.replace(/[.,;:]+$/, '')))
    .filter(Boolean);
}

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

export function parsePage(html, pageUrl) {
  const links = [];
  const re = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null && links.length < 300) {
    const url = normaliseUrl(decode(m[1]), pageUrl);
    if (url) links.push({ url, label: m[2].replace(/<[^>]+>/g, ' ').trim() });
  }
  // The site's own one-line description is often the clearest statement of
  // what it is, and it is in the HTML, so it is part of the page's text.
  const description = decode(
    html.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]+content=["']([^"']+)/i)?.[1] ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["'](?:og:)?description["']/i)?.[1] || ''
  ).trim();
  // nav and footer stay: that is where platforms put policies and controls.
  const body = decode(html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|section|tr|summary|details)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
  const text = (description && !body.includes(description) ? `${description}\n${body}` : body).slice(0, MAX_PAGE_CHARS);
  return { text, links };
}

export function policyLinks(links, siteUrl) {
  return links
    .filter(l => sameSite(l.url, siteUrl))
    .filter(l => POLICY_LINK.test(l.label) || POLICY_LINK.test(new URL(l.url).pathname))
    .map(l => l.url);
}

/**
 * Pages are read by this site's own /api/page. The free CORS proxies used
 * before stopped working, and with no page read a whole review came back
 * "Not assessed".
 */
async function fetchHtml(url) {
  try {
    const resp = await fetch(`/api/page?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(20000) });
    if (!resp.ok) return null;
    const { html } = await resp.json();
    return typeof html === 'string' && html.length >= 100 ? html : null;
  } catch {
    return null;
  }
}

/**
 * The same page in another language, or with and without www., is not
 * another source. A language switcher links /ar/about, /be/about ... and each
 * one used to take one of the eight places. A locale segment only counts when more path follows it, so a
 * Danish /om ("about") is left alone.
 */
const LOCALE_PREFIX = /^\/[a-z]{2}(?:[-_][a-z]{2,4})?(?=\/.)/i;
function pageKey(url) {
  try {
    const u = new URL(url);
    return u.host.replace(/^www\./, '') + (u.pathname.replace(LOCALE_PREFIX, '') || '/');
  } catch { return url; }
}

/** Read the platform's pages. Returns [{ id, url, text, status: 'read'|'thin'|'failed' }]. */
export async function collectEvidence(platformUrl, description = '', { fetcher = fetchHtml } = {}) {
  const first = normaliseUrl(platformUrl);
  const seen = new Set();
  const sources = [];

  async function read(urls) {
    const fresh = [];
    for (const u of urls) {
      if (fresh.length >= MAX_PAGES - sources.length) break;
      if (!u || seen.has(pageKey(u))) continue;
      seen.add(pageKey(u));
      fresh.push(u);
    }
    const pages = await Promise.all(fresh.map(async url => {
      const html = await fetcher(url);
      if (!html) return { url, text: '', links: [], status: 'failed' };
      const page = parsePage(html, url);
      return { url, ...page, status: page.text.length < MIN_USEFUL_CHARS ? 'thin' : 'read' };
    }));
    pages.forEach(p => sources.push({ ...p, id: `S${sources.length + 1}` }));
    return pages;
  }

  const seeds = await read([first, ...extractUrls(description).slice(0, 3)]);
  const found = seeds.flatMap(p => policyLinks(p.links, first || p.url));
  // Second hop: an "about" page is usually what links to terms and privacy.
  const second = await read(found.slice(0, MAX_PAGES));
  await read(second.flatMap(p => policyLinks(p.links, first || p.url)));
  // Filler: where the link words are in a language we do not list, read from the
  // end of the page, since footers are where policies live.
  if (sources.length < 4) {
    await read(seeds.flatMap(p => p.links.filter(l => sameSite(l.url, first || p.url)).map(l => l.url).reverse()).slice(0, 4));
  }

  return sources.map(({ id, url, text, status }) => ({ id, url, text, status }));
}

function passages(text, size = 450) {
  const out = [];
  let cur = '';
  for (const piece of text.split(/\n|(?<=[.!?])\s+/)) {
    if (cur && cur.length + piece.length > size) { out.push(cur); cur = ''; }
    cur += (cur ? ' ' : '') + piece;
    while (cur.length > size * 2) { out.push(cur.slice(0, size)); cur = cur.slice(size); }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * The passages most relevant to one dimension, within budget, in reading order.
 * Ties go to the start of every page, so a language the keywords do not cover
 * still gets an even sample instead of one page taking the whole budget.
 */
export function evidenceFor(conceptId, sources, budget = 12000) {
  const words = KEYWORDS[conceptId] || [...new Set(Object.values(KEYWORDS).flat())];
  const usable = sources.filter(s => s.status === 'read' && (conceptId === 'all' || !s.upload));
  // The homepage's opening says what the platform is. Picked by keywords
  // alone, 5 of 12 dimensions of a theta.dk review never saw it and had to
  // guess, and one guessed a video platform from the site's own critique of
  // TikTok. So every dimension gets it first.
  const home = usable.findIndex(s => !s.upload);
  let opening = 0, openingChars = 0;   // contiguous from the top
  const all = usable.flatMap((s, si) => passages(s.text).map((text, pi) => {
    const low = text.toLowerCase();
    let score = words.reduce((n, w) => n + (low.includes(w) ? 1 : 0), 0) + (pi === 0 ? 0.5 : 0);
    if (si === home && opening === pi && (pi === 0 || openingChars + text.length <= OPENING_CHARS)) {
      opening += 1;
      openingChars += text.length;
      score = Infinity;
    }
    return { si, pi, text, score };
  }));
  let used = 0;
  const picked = [...all].sort((a, b) => b.score - a.score || a.pi - b.pi).filter(p => {
    if (used + p.text.length > budget) return false;
    used += p.text.length;
    return true;
  });
  return usable.map((s, si) => {
    const mine = picked.filter(p => p.si === si).sort((a, b) => a.pi - b.pi);
    return mine.length ? `[${s.id}] ${s.url}\n${mine.map(p => p.text).join('\n[...]\n')}` : '';
  }).filter(Boolean).join('\n\n');
}
