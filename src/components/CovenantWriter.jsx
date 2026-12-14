import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, RotateCcw, ScrollText, Check, SkipForward, HelpCircle, FileText, FileJson, ExternalLink, ArrowLeft } from 'lucide-react';
import * as Icons from 'lucide-react';
import { Bubble } from './GuidedWalkthrough';
import { createProvider } from '../providers';
import { createPacer } from '../utils/streamPacer';
import {
  COVENANT_STEPS, COVENANT_SYSTEM_PROMPT, COVENANT_SOURCE, NOT_CERTIFIED,
  buildCovenantAskPrompt, buildCovenantDraftPrompt, buildCovenantLetterPrompt,
  buildCovenantPrefillPrompt, parsePrefill,
  parseCovenant, covenantToMarkdown, covenantToJson, statusLabel, seedIdea,
} from '../data/covenantLetter';

/** The beta tag for sessions seeded from a review or design workshop. */
export function BetaTag() {
  return (
    <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-rb-blue-shade text-white align-middle">Beta</span>
  );
}

const LETTER_PATTERNS = /^\s*(write (the|my|our) (letter|covenant)|wrap[\s-]?up|finish|done)\s*[.!]?\s*$/i;
const KEEP_PATTERNS = /^\s*(keep( it)?|ok(ay)?|yes|yep|good|looks good|fine|perfect|accept|next|that'?s (it|right|good))\s*[.!]?\s*$/i;

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** The finished covenant, laid out as the document it is. */
function LetterCard({ covenant }) {
  return (
    <div className="border-2 border-dark bg-white p-6 sm:p-8">
      <h3 className="text-2xl font-normal text-dark mb-2">The {covenant.platformName} covenant</h3>
      <p className="text-xs text-muted mb-1">
        Written with the five promises of the{' '}
        <a href={COVENANT_SOURCE.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Rebuild Covenant</a>,
        from the Social Design Principles group at Rebuild · version 1 · {covenant.date}
      </p>
      <p className="text-xs text-muted italic mb-6">{NOT_CERTIFIED(covenant.platformName)}</p>

      {covenant.preamble && (
        <section className="mb-6">
          <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">Who we serve</h4>
          <p className="text-sm text-dark leading-relaxed">{covenant.preamble}</p>
        </section>
      )}

      {covenant.commitments.length > 0 && (
        <section className="mb-6">
          <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Our commitments</h4>
          <ol className="space-y-4">
            {covenant.commitments.map((c, i) => (
              <li key={c.covenant} className="border-l-2 border-dark pl-4">
                <p className="font-bold text-sm text-dark mb-1">{i + 1}. {c.title}</p>
                <p className="text-sm text-dark leading-relaxed mb-1">{c.statement}</p>
                {c.check && <p className="text-xs text-darker"><strong>How to check:</strong> {c.check}</p>}
                <p className="text-xs text-darker"><strong>Status:</strong> {statusLabel(c)}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {covenant.notYet.length > 0 && (
        <section>
          <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">What we don't promise yet</h4>
          <ul className="list-disc pl-5 space-y-1">
            {covenant.notYet.map((s, i) => <li key={i} className="text-sm text-dark">{s}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * seed (beta): what a review or design workshop found, from buildCovenantSeed.
 * With one, every step arrives already drafted from the findings — all six
 * are drafted at once in the background, so each is ready by the time they
 * reach it — and they keep, change or skip it. A step the findings say nothing
 * about falls back to the question. onBack returns to that review.
 */
export default function CovenantWriter({ providerId, apiKey, platformDescription, ollamaConfig, seed = null, onBack }) {
  const [messages, setMessages] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState('ask');          // 'ask': waiting for their answer · 'confirm': a draft is on screen
  const [answer, setAnswer] = useState('');           // their answer for this step, kept for redrafts
  const [draft, setDraft] = useState('');             // the draft on screen
  const [kept, setKept] = useState([]);               // { id, title, draft, preamble }
  const [skipped, setSkipped] = useState([]);         // steps they chose not to commit on
  const [covenant, setCovenant] = useState(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [awaitingQuestion, setAwaitingQuestion] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const startedRef = useRef(false);
  const prefillRef = useRef({});                      // stepId -> Promise<{ draft, basis } | null>

  const step = COVENANT_STEPS[stepIndex];
  const finished = !!covenant;
  const idea = seedIdea(seed, platformDescription);
  const sourceLabel = seed?.from === 'design' ? 'workshop' : 'review';

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isLoading, covenant]);

  // Guarded so StrictMode's double mount cannot send the greeting twice.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (seed) {
      startPrefill();
      const intro = {
        role: 'assistant',
        content: `I've drafted your covenant from what the ${sourceLabel} found: who you serve, then the five promises, one at a time. Each draft is a suggestion — keep it, tell me what to change, or skip it. Only what you keep goes in the letter, and you can type "write the letter" whenever you like.`,
      };
      setMessages([intro]);
      present(0, [intro]);
    } else {
      ask(0, [], { isFirst: true });
    }
  }, []);

  const provider = () => createProvider(providerId, apiKey, ollamaConfig || {});

  /**
   * Draft every step from the findings, in step order, a few at a time: six on
   * the site's own key, one on a local model, three on anyone else's key.
   * A step that fails twice gets no draft and is asked instead.
   */
  function startPrefill() {
    const limit = providerId === 'ollama' ? 1 : providerId === 'hosted-mistral' ? 6 : 3;
    const queue = [...COVENANT_STEPS];
    const resolvers = {};
    for (const s of COVENANT_STEPS) {
      prefillRef.current[s.id] = new Promise(r => { resolvers[s.id] = r; });
    }
    const worker = async () => {
      while (queue.length) {
        const s = queue.shift();
        let result = null;
        for (let attempt = 0; attempt < 2 && !result; attempt++) {
          try {
            result = parsePrefill(await provider().sendMessage(COVENANT_SYSTEM_PROMPT, buildCovenantPrefillPrompt(s, idea, seed), []));
            if (!result) break; // NOTHING is an answer, not a failure
          } catch { /* one retry, then ask instead */ }
        }
        resolvers[s.id](result);
      }
    };
    for (let i = 0; i < limit; i++) worker();
  }

  /** Put a prefilled step on screen; without a draft, ask instead. */
  async function present(index, current, previous = null) {
    setStepIndex(index);
    setAnswer('');
    setDraft('');
    const s = COVENANT_STEPS[index];
    const pending = prefillRef.current[s.id];
    if (!pending) return ask(index, current, { previous });
    setIsLoading(true);
    setError('');
    setMessages([...current, { role: 'assistant', content: '', streaming: true, conceptId: s.id }]);
    const result = await pending;
    setIsLoading(false);
    if (!result) {
      setMessages(current);
      return ask(index, current, { previous });
    }
    const basis = result.basis ? `\n\n*Drafted from the ${sourceLabel}: ${result.basis}*` : '';
    const close = s.preamble ? `Keep it, or tell me what to fix — what the ${sourceLabel} could not see is marked "not stated".` : 'Keep it, tell me what to change, or skip it.';
    setMessages([...current, { role: 'assistant', conceptId: s.id, content: `${result.draft}${basis}\n\n${close}` }]);
    // A change request redrafts from this, as if it were their answer.
    setAnswer(`Nothing yet: this draft was suggested from the ${sourceLabel}${result.basis ? ` (${result.basis})` : ''}.`);
    setDraft(result.draft);
    setPhase('confirm');
    inputRef.current?.focus();
  }

  /** One streamed turn. Returns the text, or null if it failed. */
  async function streamTurn(userPrompt, current, meta) {
    setIsLoading(true);
    setError('');
    setMessages([...current, { role: 'assistant', content: '', streaming: true, ...meta }]);
    const paint = (text) => setMessages(prev => {
      const next = [...prev];
      const last = next.length - 1;
      if (next[last]?.streaming) next[last] = { ...next[last], content: text };
      return next;
    });
    const pacer = createPacer({ onUpdate: paint });
    try {
      await provider().sendMessageStream(COVENANT_SYSTEM_PROMPT, userPrompt, [], piece => pacer.push(piece));
      const full = (await pacer.end()).trim();
      if (!full) throw new Error('The model spent its whole budget thinking and never got to an answer. Try that again — it usually works on a second attempt.');
      setMessages(prev => {
        const next = [...prev];
        const last = next.length - 1;
        if (next[last]?.streaming) next[last] = { ...next[last], content: full, streaming: false };
        return next;
      });
      return full;
    } catch (err) {
      pacer.cancel();
      setMessages(current);
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }

  async function ask(index, current, opts = {}) {
    setStepIndex(index);
    setPhase('ask');
    setAnswer('');
    setDraft('');
    const s = COVENANT_STEPS[index];
    await streamTurn(buildCovenantAskPrompt(s, idea, { ...opts, seed }), current, { conceptId: s.id });
  }

  async function drafted(text, current, opts = {}) {
    const out = await streamTurn(buildCovenantDraftPrompt(step, idea, text, { ...opts, seed }), current, { conceptId: step.id });
    if (out) {
      // Only the block is kept: the line after it is talk, not covenant.
      const block = out.split('\n').filter(l => /^\s*\*\*[^*]+:\*\*/.test(l)).join('\n');
      setDraft(block || out);
      setPhase('confirm');
    }
  }

  async function advance(nextKept, nextSkipped, current, previous) {
    const next = stepIndex + 1;
    if (next >= COVENANT_STEPS.length) await writeLetter(nextKept, nextSkipped, current);
    else if (seed) await present(next, current, previous);
    else await ask(next, current, { previous });
  }

  async function keep(current) {
    const nextKept = [...kept, { id: step.id, title: step.title, draft, preamble: !!step.preamble }];
    setKept(nextKept);
    await advance(nextKept, skipped, current, { title: step.title, kept: true });
  }

  async function skip() {
    if (isLoading || finished || step.preamble) return;
    const current = [...messages, { role: 'user', content: `Not yet — we don't commit on ${step.title} for now.` }];
    setMessages(current);
    const nextSkipped = [...skipped, step];
    setSkipped(nextSkipped);
    await advance(kept, nextSkipped, current, { title: step.title, skipped: true });
  }

  /**
   * The covenant itself. Not streamed: the reply is JSON, which would scroll
   * past as code, and the letter is laid out from it here instead. One retry,
   * because a reply that does not parse is usually fine on a second ask.
   */
  async function writeLetter(finalKept, finalSkipped, current) {
    if (!finalKept.length) {
      setError('Keep at least one step before writing the letter — there is nothing to put in it yet.');
      return;
    }
    // Everything not yet reached counts as not committed on.
    const reached = new Set([...finalKept.map(k => k.id), ...finalSkipped.map(s => s.id)]);
    const notCovered = COVENANT_STEPS.filter(s => !s.preamble && !reached.has(s.id));
    const allSkipped = [...finalSkipped, ...notCovered];

    setIsLoading(true);
    setError('');
    setMessages([...current, { role: 'assistant', content: 'Writing your covenant from what you kept…', isWrapUp: true }]);
    const prompt = buildCovenantLetterPrompt(idea, finalKept, allSkipped);
    try {
      let result = null, lastError = null;
      for (let attempt = 0; attempt < 2 && !result; attempt++) {
        try {
          result = parseCovenant(await provider().sendMessage(COVENANT_SYSTEM_PROMPT, prompt, []));
        } catch (err) { lastError = err; }
      }
      if (!result) throw new Error(`The covenant could not be written (${lastError?.message || 'no answer'}). Try "write the letter" again.`);
      setMessages(current);
      setCovenant(result);
    } catch (err) {
      setMessages(current);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function send(text) {
    const message = (text ?? input).trim();
    if (!message || isLoading || finished) return;
    setInput('');
    const current = [...messages, { role: 'user', content: message }];
    setMessages(current);

    if (LETTER_PATTERNS.test(message)) {
      setAwaitingQuestion(false);
      // A draft on screen but not yet kept is not part of the covenant.
      await writeLetter(kept, skipped, current);
      return;
    }
    if (awaitingQuestion) {
      setAwaitingQuestion(false);
      const p = `They are on "${step.title}" and asked a question before answering. Their question:\n"""\n${message}\n"""\n\nAnswer it briefly and concretely in the context of their platform, then ${phase === 'confirm' ? 'in one sentence invite them to keep the draft above, change it or skip it' : 'repeat, in one sentence, the question you asked them about this step'}. Do not draft a commitment.`;
      await streamTurn(p, current, { conceptId: step.id, isExplore: true });
      return;
    }
    if (phase === 'confirm') {
      if (KEEP_PATTERNS.test(message)) await keep(current);
      else await drafted(answer, current, { previousDraft: draft, change: message });
      return;
    }
    setAnswer(message);
    await drafted(message, current);
  }

  function handleKeepChip() {
    if (isLoading || finished || phase !== 'confirm') return;
    const current = [...messages, { role: 'user', content: 'Keep it.' }];
    setMessages(current);
    keep(current);
  }

  function handleQuestionChip() {
    if (isLoading || finished) return;
    setAwaitingQuestion(true);
    setMessages(m => [...m, { role: 'assistant', conceptId: step.id, isExplore: true, content: `Sure — what would you like to know about ${step.title}?` }]);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  const fileBase = covenant ? covenant.platformName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'platform' : 'platform';
  const done = kept.length + skipped.length;
  const progress = finished ? 100 : (done / COVENANT_STEPS.length) * 100;
  const StepIcon = Icons[step?.icon] || Icons.Circle;

  return (
    <div className="animate-fade-in">
      <div className="border-b-2 border-dark bg-light sticky top-14 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted mb-0.5 flex items-center gap-2">
                Write your covenant <BetaTag />
              </p>
              <h2 className="text-sm sm:text-lg font-bold text-dark flex items-center gap-2 min-w-0">
                {!finished && (
                  <span className="w-5 h-5 sm:w-6 sm:h-6 border-2 border-dark flex items-center justify-center flex-shrink-0">
                    <StepIcon size={12} className="text-dark" />
                  </span>
                )}
                <span className="truncate">{finished ? 'Covenant written' : step.title}</span>
              </h2>
            </div>
            <div className="text-center flex-shrink-0">
              <div className="text-lg sm:text-2xl font-bold text-dark">{done}<span className="text-muted">/{COVENANT_STEPS.length}</span></div>
              <div className="text-[10px] sm:text-xs text-muted uppercase tracking-widest">Steps</div>
            </div>
            {finished && !seed && (
              <button onClick={onBack} aria-label="Start over"
                className="flex items-center gap-2 px-2 sm:px-4 py-1.5 sm:py-2 bg-dark text-light border-2 border-dark hover:bg-darker transition-colors text-sm font-bold">
                <RotateCcw size={14} /> <span className="hidden sm:inline">Start over</span>
              </button>
            )}
            {seed && (
              <button onClick={onBack} aria-label={`Back to the ${sourceLabel}`}
                className={`flex items-center gap-2 px-2 sm:px-4 py-1.5 sm:py-2 border-2 border-dark transition-colors text-sm font-bold ${finished ? 'bg-dark text-light hover:bg-darker' : 'text-dark hover:bg-dark hover:text-light'}`}>
                <ArrowLeft size={14} /> <span className="hidden sm:inline">Back to the {sourceLabel}</span>
              </button>
            )}
          </div>
          <div className="h-1 bg-lighter w-full mt-2 sm:mt-3">
            <div className="h-full bg-dark transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="border-b-2 border-dark pb-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-dark text-light flex items-center justify-center border-2 border-dark">
            <ScrollText size={16} />
          </div>
          <div>
            <h3 className="font-bold text-dark text-sm">Your platform's covenant, in your own words</h3>
            <p className="text-xs text-muted">
              Who you serve, then five commitments · keep or change each draft · type <strong className="text-darker">write the letter</strong> when you're ready
            </p>
            {seed && (
              <p className="text-xs text-darker mt-1">
                <BetaTag />{' '}
                Drafted from your {sourceLabel}{seed.platformUrl ? ` of ${seed.platformUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}` : ''}: each step
                arrives filled in from what it found. They are suggestions; only what you keep goes in the covenant.
              </p>
            )}
          </div>
        </div>

        <div className="py-7 space-y-6 min-h-[300px]">
          {messages.map((m, i) => <Bubble key={i} msg={m} items={COVENANT_STEPS} />)}
          {isLoading && messages[messages.length - 1]?.isWrapUp && (
            <div className="flex items-center gap-2 text-xs text-muted pl-10"><Loader2 size={13} className="animate-spin" /> Writing…</div>
          )}
          {error && <div className="border-2 border-rb-red bg-rb-red-tint px-4 py-3 text-sm text-dark">{error}</div>}

          {covenant && (
            <>
              <LetterCard covenant={covenant} />
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => download(`${fileBase}-covenant.md`, covenantToMarkdown(covenant), 'text/markdown')}
                  className="inline-flex items-center gap-2 px-4 py-2 border-2 border-dark bg-dark text-light hover:bg-darker transition-colors text-xs font-bold">
                  <FileText size={13} /> Download the letter (.md)
                </button>
                <button type="button" onClick={() => download('covenant.json', JSON.stringify(covenantToJson(covenant), null, 2) + '\n', 'application/json')}
                  className="inline-flex items-center gap-2 px-4 py-2 border-2 border-dark bg-white text-dark hover:bg-dark hover:text-light transition-colors text-xs font-bold">
                  <FileJson size={13} /> Download covenant.json for agents
                </button>
              </div>
              <p className="text-xs text-darker leading-relaxed max-w-3xl">
                To publish it, put the letter on a page of its own (for example <code className="bg-light px-1">/covenant</code>) and
                covenant.json where agents can find it (for example <code className="bg-light px-1">/.well-known/covenant.json</code>), and link
                one from the other. A covenant is worth what you can show: review it when the product changes, and update the statuses as
                commitments come true.{' '}
                <a href={COVENANT_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
                  About the Rebuild Covenant and the Covenant Canvas <ExternalLink size={10} />
                </a>
              </p>
            </>
          )}
          <div ref={bottomRef} />
        </div>

        {!finished && messages.length > 0 && (
          <div className="border-t-2 border-dark pt-4 pb-1 flex flex-wrap gap-2">
            {phase === 'confirm' && (
              <button type="button" onClick={handleKeepChip} disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dark bg-dark text-light text-xs hover:bg-darker disabled:opacity-30 transition-colors">
                <Check size={11} /> Keep this
              </button>
            )}
            {!step.preamble && (
              <button type="button" onClick={skip} disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dark text-xs text-dark hover:bg-dark hover:text-light disabled:opacity-30 transition-colors">
                <SkipForward size={11} /> Not yet — skip {step.title}
              </button>
            )}
            <button type="button" onClick={handleQuestionChip} disabled={isLoading || awaitingQuestion}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dark text-xs text-dark hover:bg-dark hover:text-light disabled:opacity-30 transition-colors">
              <HelpCircle size={11} /> Ask a question
            </button>
            {kept.length > 0 && (
              <button type="button" onClick={() => send('write the letter')} disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dark text-xs text-dark hover:bg-dark hover:text-light disabled:opacity-30 transition-colors">
                <ScrollText size={11} /> Write the letter now
              </button>
            )}
          </div>
        )}

        {!finished && (
          <div className="py-4 flex gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={
                isLoading ? 'Thinking…'
                : awaitingQuestion ? `Your question about ${step.title}…`
                : phase === 'confirm' ? 'Keep it — or say what to change'
                : 'Your answer'
              }
              rows={2}
              disabled={isLoading}
              className="flex-1 px-4 py-3 border-2 border-dark bg-light text-dark placeholder-muted focus:outline-none focus:bg-white transition-colors text-sm resize-none disabled:opacity-50"
            />
            <button onClick={() => send()} disabled={!input.trim() || isLoading}
              className="flex-shrink-0 w-12 border-2 border-dark bg-dark text-light hover:bg-darker disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center">
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
