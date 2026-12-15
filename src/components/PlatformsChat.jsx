import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, MapPin, RefreshCw, GraduationCap, ExternalLink, ArrowLeft } from 'lucide-react';
import * as Icons from 'lucide-react';
import { Bubble } from './GuidedWalkthrough';
import { createProvider } from '../providers';
import { createPacer } from '../utils/streamPacer';
import { loadChunk, StaleBuildError } from '../utils/loadChunk';
import { CONCEPTS, PLATFORMS_SYSTEM_PROMPT, buildPlatformsPrompt, buildPlatformsQuestionPrompt } from '../data/framework';
import { REBUILD_COUNT } from '../data/rebuildDirectoryMeta';

/** Platforms per draw. */
const COUNT = 6;
const OTHERS_PATTERN = /^\s*(show( me)?\s+)?(some\s+)?(other|more|new|different)(\s+(ones|platforms?|examples?))?\s*[.!?]?\s*$|^\s*(next|again)\s*[.!?]?\s*$/i;

/**
 * European platforms for one dimension, as a chat: a random draw from the
 * Rebuild.net directory, each platform explained through the dimension, then
 * questions or another draw. Opened from a dimension on the landing page.
 */
export default function PlatformsChat({ conceptId, providerId, apiKey, ollamaConfig, onBack, onStartGuided }) {
  const concept = CONCEPTS.find(c => c.id === conceptId) || CONCEPTS[0];
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [exhausted, setExhausted] = useState(false);
  const shownRef = useRef([]);          // every platform offered so far, for questions and "others"
  const directoryRef = useRef(null);
  const startedRef = useRef(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isLoading]);

  // Guarded so StrictMode's double mount cannot draw twice.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    draw([], false);
  }, []);

  const provider = () => createProvider(providerId, apiKey, ollamaConfig || {});
  const links = (list) => list.map(p => ({ name: p.name, url: p.url }));

  async function streamTurn(userPrompt, current, meta) {
    setIsLoading(true);
    setError('');
    setMessages([...current, { role: 'assistant', content: '', streaming: true, conceptId: concept.id, ...meta }]);
    const paint = (text) => setMessages(prev => {
      const next = [...prev];
      const last = next.length - 1;
      if (next[last]?.streaming) next[last] = { ...next[last], content: text };
      return next;
    });
    const pacer = createPacer({ onUpdate: paint });
    try {
      await provider().sendMessageStream(PLATFORMS_SYSTEM_PROMPT, userPrompt, [], piece => pacer.push(piece));
      const full = (await pacer.end()).trim();
      if (!full) throw new Error('The model spent its whole budget thinking and never got to an answer. Try that again — it usually works on a second attempt.');
      setMessages(prev => {
        const next = [...prev];
        const last = next.length - 1;
        if (next[last]?.streaming) next[last] = { ...next[last], content: full, streaming: false };
        return next;
      });
    } catch (err) {
      pacer.cancel();
      setMessages(current);
      setError(err.message);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }

  /** A fresh random draw, skipping everything already shown. */
  async function draw(current, again) {
    try {
      if (!directoryRef.current) directoryRef.current = await loadChunk(() => import('../data/rebuildDirectory'));
    } catch (err) {
      setError(err instanceof StaleBuildError
        ? 'This page is out of date. Reload it to load the directory.'
        : `The directory could not be loaded — ${err.message}`);
      return;
    }
    const picked = directoryRef.current.platformsAcrossCategories(concept.id, COUNT, {
      random: true,
      exclude: shownRef.current.map(p => p.name),
    });
    if (!picked.length) {
      setExhausted(true);
      setMessages([...current, { role: 'assistant', conceptId: concept.id, content: `That is every platform in the directory's categories for ${concept.title}. Ask about any of the ones above, or browse the whole directory on Rebuild.net.` }]);
      return;
    }
    shownRef.current = [...shownRef.current, ...picked];
    await streamTurn(buildPlatformsPrompt(concept, picked, { again }), current, { links: links(picked) });
  }

  function handleOthers() {
    if (isLoading || exhausted) return;
    const current = [...messages, { role: 'user', content: 'Show me other platforms.' }];
    setMessages(current);
    draw(current, true);
  }

  async function send() {
    const question = input.trim();
    if (!question || isLoading) return;
    setInput('');
    const current = [...messages, { role: 'user', content: question }];
    setMessages(current);
    // "show me others", "more platforms", "next" — another draw, not a question.
    if (!exhausted && OTHERS_PATTERN.test(question)) {
      await draw(current, true);
      return;
    }
    await streamTurn(buildPlatformsQuestionPrompt(concept, shownRef.current, question), current, { links: links(shownRef.current) });
  }

  const Icon = Icons[concept.icon] || Icons.Circle;

  return (
    <div className="animate-fade-in">
      <div className="border-b-2 border-dark bg-light sticky top-14 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 sm:py-4 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted mb-0.5">European platforms · Rebuild directory</p>
            <h2 className="text-sm sm:text-lg font-bold text-dark flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 sm:w-6 sm:h-6 border-2 border-dark flex items-center justify-center flex-shrink-0">
                <Icon size={12} className="text-dark" />
              </span>
              <span className="truncate">{concept.title}</span>
            </h2>
          </div>
          <button onClick={onBack} aria-label="Back to the start"
            className="flex items-center gap-2 px-2 sm:px-4 py-1.5 sm:py-2 border-2 border-dark text-dark hover:bg-dark hover:text-light transition-colors text-sm font-bold">
            <ArrowLeft size={14} /> <span className="hidden sm:inline">Back</span>
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="border-b-2 border-dark pb-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-dark text-light flex items-center justify-center border-2 border-dark flex-shrink-0">
            <MapPin size={16} />
          </div>
          <div>
            <h3 className="font-bold text-dark text-sm">European platforms for {concept.title}, and why they matter</h3>
            <p className="text-xs text-muted">
              {COUNT} at a time, drawn at random from the {REBUILD_COUNT} in the{' '}
              <a href="https://www.rebuild.net/directory/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-dark">
                Rebuild.net directory <ExternalLink size={10} className="inline" />
              </a>
              {' '}· explained from their directory descriptions · examples to look at, not endorsements
            </p>
          </div>
        </div>

        <div className="py-7 space-y-6 min-h-[300px]">
          {messages.map((m, i) => <Bubble key={i} msg={m} items={CONCEPTS} />)}
          {error && <div className="border-2 border-rb-red bg-rb-red-tint px-4 py-3 text-sm text-dark">{error}</div>}
          <div ref={bottomRef} />
        </div>

        {messages.length > 0 && (
          <div className="border-t-2 border-dark pt-4 pb-1 flex flex-wrap gap-2">
            {!exhausted && (
              <button type="button" onClick={handleOthers} disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dark bg-dark text-light text-xs hover:bg-darker disabled:opacity-30 transition-colors">
                <RefreshCw size={11} /> Show me {COUNT} others
              </button>
            )}
            {onStartGuided && (
              <button type="button" onClick={() => onStartGuided(concept.id)} disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dark text-xs text-dark hover:bg-dark hover:text-light disabled:opacity-30 transition-colors">
                <GraduationCap size={11} /> Explore {concept.title} in a guided session
              </button>
            )}
          </div>
        )}

        <div className="py-4 flex gap-3">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={isLoading ? 'Thinking…' : 'Ask about any of these platforms…'}
            rows={2}
            disabled={isLoading}
            className="flex-1 px-4 py-3 border-2 border-dark bg-light text-dark placeholder-muted focus:outline-none focus:bg-white transition-colors text-sm resize-none disabled:opacity-50"
          />
          <button onClick={send} disabled={!input.trim() || isLoading} aria-label="Send"
            className="flex-shrink-0 w-12 border-2 border-dark bg-dark text-light hover:bg-darker disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center">
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
