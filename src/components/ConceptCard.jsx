import { ChevronDown, ChevronUp, Loader2, AlertTriangle, CheckCircle2, Lightbulb, Pencil, Flag, ShieldAlert } from 'lucide-react';
import { supportedItems } from '../utils/reviewCheck';
import * as Icons from 'lucide-react';

const SCORE_STYLES = {
  1: { bg: 'bg-rb-red-tint border-rb-red', text: 'text-rb-red', label: 'Harmful' },
  2: { bg: 'bg-rb-orange-tint border-rb-orange', text: 'text-rb-orange', label: 'Problematic' },
  3: { bg: 'bg-lighter border-muted', text: 'text-darker', label: 'Adequate' },
  4: { bg: 'bg-rb-green-tint border-rb-green', text: 'text-rb-green-shade', label: 'Good' },
  5: { bg: 'bg-rb-green-tint border-rb-green', text: 'text-rb-green-shade', label: 'Exemplary' },
};

function ScoreBadge({ score, basis, disputed }) {
  if (disputed) {
    return <span className="inline-flex items-center px-3 py-1 border-2 border-rb-red text-rb-red text-xs font-bold"
      title="Re-analysed after the check, and the platform's own pages still refute part of it. Open the card to see what.">Score removed</span>;
  }
  if (score == null) {
    return <span className="inline-flex items-center px-3 py-1 border-2 border-muted text-muted text-xs font-bold">Not assessed</span>;
  }
  const s = SCORE_STYLES[score] || SCORE_STYLES[3];
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 border-2 text-xs font-bold ${s.bg} ${s.text}`}
      title={basis === 'knowledge' ? 'No page, screenshot or document in this review backs this score; it rests on general knowledge of the platform.' : undefined}>
      {score}/5 · {s.label}{basis === 'knowledge' ? ' · general knowledge' : ''}
    </span>
  );
}

/** Shown under a list that holds [KNOWN] findings, so the tag is never left unexplained. */
function KnownNote({ items }) {
  if (!items?.length) return null;
  return <p className="mt-3 text-xs text-muted">[KNOWN] = general knowledge of this platform, not seen in this review's pages or screenshots. Weighs less than evidence.</p>;
}

function renderMarkdown(text, { inverse = false } = {}) {
  if (!text) return null;
  const tone = inverse ? 'text-white' : 'text-darker';
  const lines = text.split('\n');
  const elements = [];
  let currentList = [];

  function flushList() {
    if (currentList.length > 0) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="list-disc pl-5 space-y-1 mb-3">
          {currentList.map((item, i) => (
            <li key={i} className={`text-sm ${tone}`} dangerouslySetInnerHTML={{ __html: boldify(item) }} />
          ))}
        </ul>
      );
      currentList = [];
    }
  }

  function boldify(s) {
    // Escaped first: this text is model output shaped by pages we do not control.
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      currentList.push(trimmed.slice(2));
    } else if (/^\d+\.\s/.test(trimmed)) {
      currentList.push(trimmed.replace(/^\d+\.\s/, ''));
    } else {
      flushList();
      if (trimmed) {
        elements.push(
          <p key={`p-${i}`} className={`text-sm ${tone} mb-3 last:mb-0`} dangerouslySetInnerHTML={{ __html: boldify(trimmed) }} />
        );
      }
    }
  });
  flushList();
  return <div className="ai-prose">{elements}</div>;
}

export default function ConceptCard({ concept, result, isExpanded, onToggle, mode = 'review' }) {
  const Icon = Icons[concept.icon] || Icons.Circle;
  const isDesignMode = mode === 'design';
  const status = result?.status || 'idle';
  const open = [...(result?.strengthFindings?.unverified || []), ...(result?.findings?.unverified || [])];

  return (
    <div className={`border-2 border-dark -mt-[2px] first:mt-0 bg-white transition-all duration-200 ${isExpanded ? 'col-span-1 lg:col-span-2' : ''}`}>
      {/* Header */}
      <button onClick={onToggle} className="w-full text-left px-5 py-4 flex items-center gap-4 hover:bg-light transition-colors">
        <div className="flex-shrink-0 w-8 h-8 border-2 border-dark flex items-center justify-center">
          <Icon size={16} className="text-dark" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-dark text-sm">{concept.title}</h4>
          <p className="text-xs text-muted truncate">{concept.shortDesc}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {status === 'pending' && <Loader2 size={16} className="animate-spin text-muted" />}
          {status === 'done' && !isDesignMode && <ScoreBadge score={result.score} basis={result.basis} disputed={result.disputed} />}
          {status === 'done' && isDesignMode && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 border-2 border-rb-blue bg-rb-blue-tint text-rb-blue-shade text-xs font-bold">
              <Lightbulb size={11} /> Mapped
            </span>
          )}
          {status === 'error' && (
            <span className="inline-flex items-center gap-1 text-rb-red text-xs font-bold border-2 border-rb-red px-2 py-1">
              <AlertTriangle size={12} /> Error
            </span>
          )}
          {isExpanded ? <ChevronUp size={16} className="text-muted" /> : <ChevronDown size={16} className="text-muted" />}
        </div>
      </button>

      {/* Expanded: done — design mode */}
      {isExpanded && status === 'done' && isDesignMode && (
        <div className="border-t-2 border-dark px-5 pb-6 pt-5 animate-fade-in">
          {result.considerations && (
            <div className="mb-6 p-4 bg-rb-blue-tint border-2 border-rb-blue">
              <h5 className="text-xs font-bold uppercase tracking-widest text-rb-blue-shade mb-3 flex items-center gap-2">
                <Pencil size={12} /> Design Considerations
              </h5>
              {renderMarkdown(result.considerations)}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
            <div>
              <h5 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Suggestions</h5>
              {renderMarkdown(result.suggestions)}
            </div>
            <div>
              {result.watchOutFor && (
                <>
                  <h5 className="text-xs font-bold uppercase tracking-widest text-rb-orange mb-3 flex items-center gap-2">
                    <ShieldAlert size={12} /> Watch Out For
                  </h5>
                  {renderMarkdown(result.watchOutFor)}
                </>
              )}
            </div>
          </div>
          {result.interfacePatterns && (
            <div className="mt-6 p-4 bg-white border-2 border-dark">
              <h5 className="text-xs font-bold uppercase tracking-widest text-dark mb-3 flex items-center gap-2">
                <Icons.LayoutTemplate size={12} /> Interface Patterns
              </h5>
              {renderMarkdown(result.interfacePatterns)}
            </div>
          )}
          {result.europeanPerspective && (
            <div className="mt-6 p-4 bg-rb-green-tint border-2 border-rb-green">
              <h5 className="text-xs font-bold uppercase tracking-widest text-rb-green-shade mb-3 flex items-center gap-2">
                <Flag size={12} /> European Perspective
              </h5>
              {renderMarkdown(result.europeanPerspective)}
            </div>
          )}
          <div className="mt-4 p-4 bg-light border-2 border-dark">
            <h5 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Key Questions for Your Team</h5>
            <ul className="space-y-1">
              {concept.keyQuestions.map((q, i) => (
                <li key={i} className="text-sm text-darker flex gap-2">
                  <span className="font-bold text-dark flex-shrink-0">{i + 1}.</span> {q}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Expanded: done — review mode */}
      {isExpanded && status === 'done' && !isDesignMode && (
        <div className="border-t-2 border-dark px-5 pb-6 pt-5 animate-fade-in">

          {result.disputes?.length > 0 && (
            <div className="mb-6 p-4 bg-rb-red-tint border-2 border-rb-red">
              <h5 className="text-xs font-bold uppercase tracking-widest text-rb-red mb-2 flex items-center gap-2">
                <AlertTriangle size={12} /> Score removed
              </h5>
              <p className="text-sm text-dark mb-2">This dimension was re-analysed after the check, and the platform's own pages still refute part of it. Read it with that in mind.</p>
              <ul className="list-disc pl-5 space-y-1">
                {result.disputes.map((d, i) => (
                  <li key={i} className="text-sm text-dark">“{d.claim}” — {d.correction} <em>“{d.quote}”</em> [{d.source}]</li>
                ))}
              </ul>
            </div>
          )}

          {result.assessment && (
            <div className="mb-6 p-5 bg-rb-blue-shade border-2 border-dark">
              <h5 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Assessment</h5>
              {renderMarkdown(result.assessment, { inverse: true })}
            </div>
          )}

          {supportedItems(result.strengthFindings).length > 0 && (
            <div className="mb-6 p-4 bg-rb-green-tint border-2 border-rb-green">
              <h5 className="text-xs font-bold uppercase tracking-widest text-rb-green-shade mb-3 flex items-center gap-2">
                <CheckCircle2 size={12} /> Strengths
              </h5>
              {renderMarkdown(supportedItems(result.strengthFindings).map(f => `- ${f}`).join('\n'))}
              <KnownNote items={result.strengthFindings?.known} />
            </div>
          )}

          {result.recommendations && (
            <div>
              <h5 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Recommendations</h5>
              {renderMarkdown(result.recommendations)}
            </div>
          )}

          {supportedItems(result.findings).length > 0 && (
            <div className="mt-6 p-4 bg-rb-red-tint border-2 border-rb-red">
              <h5 className="text-xs font-bold uppercase tracking-widest text-rb-red mb-3 flex items-center gap-2">
                <AlertTriangle size={12} /> Dark Patterns Detected
              </h5>
              {renderMarkdown(supportedItems(result.findings).map(f => `- ${f}`).join('\n'))}
              <KnownNote items={result.findings?.known} />
            </div>
          )}

          {open.length > 0 && (
            <div className="mt-4 p-4 bg-light border-2 border-muted">
              <h5 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">To verify — not findings</h5>
              {renderMarkdown(open.map(f => `- ${f}`).join('\n'))}
            </div>
          )}

          {result.interfacePatterns && (
            <div className="mt-4 p-4 bg-white border-2 border-dark">
              <h5 className="text-xs font-bold uppercase tracking-widest text-dark mb-3 flex items-center gap-2">
                <Icons.LayoutTemplate size={12} /> Interface Notes
              </h5>
              {renderMarkdown(result.interfacePatterns)}
            </div>
          )}

          {result.europeanPerspective && (
            <div className="mt-4 p-4 bg-rb-green-tint border-2 border-rb-green">
              <h5 className="text-xs font-bold uppercase tracking-widest text-rb-green-shade mb-3 flex items-center gap-2">
                <Icons.Flag size={12} /> European Perspective
              </h5>
              {renderMarkdown(result.europeanPerspective)}
            </div>
          )}

          <div className="mt-4 p-4 bg-light border-2 border-dark">
            <h5 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Key Questions for Your Team</h5>
            <ul className="space-y-1">
              {concept.keyQuestions.map((q, i) => (
                <li key={i} className="text-sm text-darker flex gap-2">
                  <span className="font-bold text-dark flex-shrink-0">{i + 1}.</span> {q}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Expanded: error */}
      {isExpanded && status === 'error' && (
        <div className="border-t-2 border-dark px-5 py-4">
          <div className="border-2 border-rb-red bg-rb-red-tint p-4 text-sm text-dark">{result.error}</div>
        </div>
      )}

      {/* Expanded: pending */}
      {isExpanded && status === 'pending' && (
        <div className="border-t-2 border-dark px-5 py-10 text-center text-muted text-sm">
          <Loader2 size={20} className="animate-spin mx-auto mb-2" />
          Analysing...
        </div>
      )}
    </div>
  );
}
