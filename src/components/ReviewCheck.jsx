import { CONCEPTS } from '../data/framework';

const title = (id) => CONCEPTS.find(c => c.id === id)?.title || id;

function Block({ heading, children }) {
  return (
    <div className="mt-5">
      <h4 className="text-xs font-bold uppercase tracking-widest text-dark mb-2">{heading}</h4>
      <ul className="list-disc pl-5 space-y-1 text-sm text-darker">{children}</ul>
    </div>
  );
}

export default function ReviewCheck({ check, results }) {
  const scored = CONCEPTS.filter(c => results[c.id]?.score != null).length;
  const fromKnowledge = CONCEPTS.filter(c => results[c.id]?.score != null && results[c.id]?.basis === 'knowledge').length;
  const incomplete = CONCEPTS.filter(c => results[c.id]?.missing?.length);
  const read = check.sources.filter(s => s.status === 'read');

  return (
    <div className="border-2 border-dark bg-white p-6 mb-10">
      <h3 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Review check</h3>
      <p className="text-sm text-darker">
        {scored} of {CONCEPTS.length} dimensions could be scored{fromKnowledge > 0 && `, ${fromKnowledge} of them on general knowledge alone (no page or screenshot backed them)`}. Based on {read.length} page(s)
        or document(s) and {check.screenshots} screenshot(s). An automatic check catches many errors, not all.
      </p>
      {check.error && <p className="text-sm text-rb-red mt-2">The cross-check could not run ({check.error}). Treat findings as unchecked.</p>}
      {check.recheckError && <p className="text-sm text-rb-red mt-2">The re-analysed dimensions could not be checked again ({check.recheckError}). Treat {CONCEPTS.filter(c => results[c.id]?.unchecked).map(c => c.title).join(', ')} as unchecked; the rest of the check stands.</p>}

      {check.refuted.length > 0 && (
        <Block heading="Refuted by the platform's own pages">
          {check.refuted.map((r, i) => (
            <li key={i}><strong>{title(r.dimension)}:</strong> {r.claim} → {r.correction} <em>“{r.quote}”</em> [{r.source}]{results[r.dimension]?.corrected ? (results[r.dimension].disputed ? ' — re-analysed, still disputed, score removed' : results[r.dimension].unchecked ? ' — re-analysed, not checked again' : ' — re-analysed') : ' — NOT re-analysed'}</li>
          ))}
        </Block>
      )}
      {check.stillRefuted?.length > 0 && (
        <Block heading="Still refuted after re-analysis — score removed">
          {check.stillRefuted.map((r, i) => (
            <li key={i}><strong>{title(r.dimension)}:</strong> {r.claim} → {r.correction} <em>“{r.quote}”</em> [{r.source}]</li>
          ))}
        </Block>
      )}
      {check.unsupported.length > 0 && (
        <Block heading="Stated without support — do not rely on">
          {check.unsupported.map((u, i) => <li key={i}><strong>{title(u.dimension)}:</strong> “{u.claim}” {u.why}</li>)}
        </Block>
      )}
      {check.contradictions.length > 0 && (
        <Block heading="Contradictions between dimensions (before re-analysis)">
          {check.contradictions.map((c, i) => <li key={i}>{(Array.isArray(c.dimensions) ? c.dimensions : []).map(title).join(' / ')}: {c.issue}</li>)}
        </Block>
      )}
      {check.cautions.length > 0 && (
        <Block heading="Check before sharing">
          {check.cautions.map((c, i) => <li key={i}>{title(c.dimension)}: {c.issue}</li>)}
        </Block>
      )}
      {incomplete.length > 0 && (
        <Block heading="Incomplete sections">
          {incomplete.map(c => <li key={c.id}>{c.title}: missing {results[c.id].missing.join(', ')}</li>)}
        </Block>
      )}
      <Block heading="Sources">
        {check.sources.map(s => (
          <li key={s.id}>[{s.id}] {s.url}{s.status === 'failed' ? ' — could not be read' : s.status === 'thin' ? ' — almost no text, probably needs a browser; not used' : ''}</li>
        ))}
      </Block>
    </div>
  );
}

export function checkToMarkdown(check, results) {
  let md = `## Review check\n\n`;
  if (check.error) md += `**The cross-check could not run (${check.error}). Treat findings as unchecked.**\n\n`;
  if (check.recheckError) md += `**The re-analysed dimensions could not be checked again (${check.recheckError}). Treat ${CONCEPTS.filter(c => results[c.id]?.unchecked).map(c => c.title).join(', ')} as unchecked; the rest of the check stands.**\n\n`;
  const section = (h, items) => { if (items.length) md += `### ${h}\n${items.map(i => `- ${i}`).join('\n')}\n\n`; };
  section("Refuted by the platform's own pages", check.refuted.map(r => `**${title(r.dimension)}:** ${r.claim} → ${r.correction} [${r.source}] ${results[r.dimension]?.corrected ? (results[r.dimension].disputed ? '(re-analysed, still disputed, score removed)' : results[r.dimension].unchecked ? '(re-analysed, not checked again)' : '(re-analysed)') : '(NOT re-analysed)'}`));
  section('Still refuted after re-analysis — score removed', (check.stillRefuted || []).map(r => `**${title(r.dimension)}:** ${r.claim} → ${r.correction} [${r.source}]`));
  section('Stated without support — do not rely on', check.unsupported.map(u => `**${title(u.dimension)}:** "${u.claim}" ${u.why || ''}`));
  section('Contradictions between dimensions (before re-analysis)', check.contradictions.map(c => `${(Array.isArray(c.dimensions) ? c.dimensions : []).map(title).join(' / ')}: ${c.issue}`));
  section('Check before sharing', check.cautions.map(c => `${title(c.dimension)}: ${c.issue}`));
  section('Incomplete sections', CONCEPTS.filter(c => results[c.id]?.missing?.length).map(c => `${c.title}: ${results[c.id].missing.join(', ')}`));
  section('Sources', [`${check.screenshots} screenshot(s)`, ...check.sources.map(s => `[${s.id}] ${s.url} (${s.status})`)]);
  return md + `---\n\n`;
}
