import { useState, useEffect, useRef, useCallback } from 'react';
import { Globe, Key, FileText, ArrowRight, ExternalLink, AlertCircle, Check, Upload, X, ImageIcon, FileText as FileTextIcon, Loader2, Search, Lightbulb, Bot, Download, MessageSquare, BarChart3, GitFork, Maximize2, Presentation, Users, Smile, BookOpen, ArrowUpRight, GraduationCap, MapPin, Rocket, Terminal, Copy, ScrollText, FileJson, ShieldCheck, ChevronDown } from 'lucide-react';
import { PROVIDERS } from '../providers';
import * as Icons from 'lucide-react';
import { BetaTag } from './CovenantWriter';
import { CONCEPTS } from '../data/framework';
import { REBUILD_COUNT, REBUILD_COUNTRIES } from '../data/rebuildDirectoryMeta';
import { FRAMEWORK_REFERENCE, REFERENCE_FACILITATION } from '../data/frameworkReference';
import { processFiles, IMAGE_TYPES, PDF_TYPE, MAX_IMAGES, MAX_PDFS } from '../utils/fileProcessing';
import Lightbox from './Lightbox';

const FRAMEWORK_ALT =
  'Social Design Framework diagram — Social Object at the centre, surrounded by Platform Intent and Experience Intent, the eight core dimensions (Conversations, Agency, Reputation, Presence, Relationships, Sharing, Identity, Groups), and the Enable, Grow and Protect meta-dimensions';

/**
 * The Builder's Manual: the whole framework as one document, so it leads the
 * section as a full-width card rather than a fifth tile that sits alone.
 * Served from public/; the size is shown because it is a 21 MB download.
 */
const MANUAL = {
  title: "The Builder's Manual",
  desc: 'The whole framework in one document, written with the builders at the Rebuild gatherings in Copenhagen, Helsinki and Paris: why rebuild, the dimensions and the research behind them, Enable, Sustain and Protect, the directory categories, finitude and social UX patterns, and how to run a review in 60 minutes.',
  href: '/social-design-framework-builders-manual.pdf',
  meta: 'PDF · 35 pages · 21 MB',
  cover: '/builders-manual-cover.webp',
  coverAlt: "Cover of the Builder's Manual: The Social Design Framework, with the framework wheel — the Social Object at the centre, nine dimensions around it, and Enable, Sustain and Protect on the outer ring.",
};

const RESOURCES = [
  {
    icon: Presentation,
    title: 'Social Design Framework presentation',
    desc: 'The full deck — the framework explained slide by slide, ready to present to a team or a class.',
    href: 'https://claude.ai/code/artifact/8049b9af-09a1-4af7-b7f1-541d4e81bc6f',
  },
  {
    icon: Users,
    title: 'Workshop Kit',
    desc: 'Run the framework as a workshop: the session structure, exercises and materials.',
    href: 'https://claude.ai/code/artifact/1f8a2687-1589-4c53-8e70-08b5d4b37a64',
  },
  {
    icon: Smile,
    title: 'Workshop Kit for kids',
    desc: 'The same platform-design workshop, adapted for children — simpler language, hands-on exercises.',
    href: 'https://claude.ai/code/artifact/a544e152-b418-4226-92a8-384d9adc97ba',
  },
  {
    icon: BookOpen,
    title: 'Go to the library',
    desc: 'Get smart on social design — the theory and literature behind every dimension of the framework.',
    internal: 'reading-list',
  },
];

const MCP_URL = 'https://socialdesignframework.eu/api/mcp';

/** The endpoint, and the one interaction anyone actually wants with it. */
function McpEndpoint() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(MCP_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be refused; the URL is on screen to select by hand.
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-stretch gap-2">
      <code className="flex-1 min-w-0 px-4 py-3 border-2 border-dark bg-light text-xs text-dark break-all">
        {MCP_URL}
      </code>
      <button
        type="button"
        onClick={copy}
        className="flex-shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-3 border-2 border-dark bg-dark text-light text-xs font-bold hover:bg-darker transition-colors"
      >
        {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
      </button>
    </div>
  );
}

/**
 * Plain-language notes for the accordion. Keyed by concept id so the icon comes
 * from CONCEPTS — the same field the diagram and review cards use, rather than
 * a second list that could drift from it.
 */
const clipText = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

/** How many directory platforms a dimension shows on the landing page. */
const PLATFORMS_SHOWN = 8;

const DIMENSION_NOTES = [
  { id: 'social-object', name: 'Social Object', desc: 'The shared thing that gives people a reason to interact — a photo, a repair, a neighbourhood issue. Whether it is rich enough to sustain real sociality, who controls it, and whether it has value outside the platform.' },
  { id: 'identity', name: 'Identity', desc: 'How the platform lets people present themselves — authentically, selectively, or anonymously — and who controls that representation.' },
  { id: 'conversations', name: 'Conversations', desc: 'The structures that shape how people talk: threading, reach, moderation, and whether dialogue can go somewhere meaningful.' },
  { id: 'sharing', name: 'Sharing', desc: 'What gets shared, with whom, and on whose terms — including defaults around re-sharing, attribution, and visibility.' },
  { id: 'presence', name: 'Presence', desc: 'Whether people can be seen as online, active, or available — and how much control they have over their own visibility.' },
  { id: 'relationships', name: 'Relationships', desc: 'How connections form, what they mean, and whether the platform fosters genuine ties or inflates shallow ones.' },
  { id: 'reputation', name: 'Reputation', desc: 'How standing is built and displayed — scores, follower counts, badges — and whether these systems serve users or exploit them.' },
  { id: 'groups', name: 'Groups', desc: 'How communities form, govern themselves, and protect their culture as they grow.' },
  { id: 'agency', name: 'Agency', desc: 'The degree to which users can understand, shape, and override what the platform does — including its algorithms and defaults.' },
  { id: 'enable-dimension', name: 'Enable', meta: true, desc: 'The foundational conditions for healthy social life: whether the architecture makes constructive participation the default, whether governance is transparent and participatory, and whether the platform as a whole restores edges or removes them.' },
  { id: 'grow-dimension', name: 'Grow', meta: true, desc: 'Sustainable value without extraction — shared-value growth, a quality floor rather than a volume target, and low-friction exit treated as a trust strategy rather than a leak.' },
  { id: 'protect-dimension', name: 'Protect', meta: true, desc: 'The immune system against threats to safety and trust, judged by procedural justice: voice, neutrality, respect and a trustworthy rationale — not deterrence alone.' },
];

/** Icon sits on the heading line; one short line of copy beneath. */
function Feature({ icon: Icon, title, body, link }) {
  return (
    <div>
      <h3 className="font-bold text-sm text-dark mb-2 flex items-center gap-2">
        <Icon size={16} className="flex-shrink-0" />
        {title}
      </h3>
      <p className="text-xs text-muted leading-relaxed">{body}</p>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs inline-flex items-center gap-1 mt-2 underline underline-offset-2 text-darker hover:text-dark break-all"
        >
          {link.replace(/^https?:\/\//, '')} <ExternalLink size={10} className="flex-shrink-0" />
        </a>
      )}
    </div>
  );
}

/**
 * What each mode gives you back, shown under the selector once it is chosen.
 *
 * These used to be a standalone feature grid further up the page, which
 * restated the mode cards, the upload step and the provider step in different
 * words. Shown here they answer the live question instead: having picked this,
 * what do I get?
 */
/**
 * Feedback link. A mailto rather than a hosted form: the app has no backend to
 * post to, and a third-party form service would mean routing someone's words
 * through a company this tool never mentions — which sits badly with a page
 * that promises keys and PDFs never leave the browser.
 */
const FEEDBACK_EMAIL = 'soenderlev@gmail.com';
const FEEDBACK_MAILTO =
  `mailto:${FEEDBACK_EMAIL}` +
  `?subject=${encodeURIComponent('The Social Design Tools — feedback')}` +
  `&body=${encodeURIComponent(
    'What I was doing:\n\n\nWhat worked:\n\n\nWhat did not:\n\n\nWhat the framework is missing:\n\n'
  )}`;

const MODE_FEATURES = {
  review: [
    { icon: BarChart3,     title: 'Radar chart & report',  body: `A radar across all ${CONCEPTS.length} dimensions, plus the full report as Markdown.` },
    { icon: MessageSquare, title: 'Chat about the results', body: 'Ask follow-up questions with the whole analysis already loaded.' },
    { icon: MapPin,        title: 'European comparators',   body: `${REBUILD_COUNT} platforms from the Rebuild.net directory, per dimension, with links.` },
    { icon: Bot,           title: 'Agent .md export',       body: 'Findings as a CLAUDE.md, .cursorrules or Windsurf instruction file.' },
  ],
  design: [
    { icon: Rocket,        title: 'Prototype in Lovable',   body: 'Send the workshop straight to Lovable as a build brief, in one click.' },
    { icon: MessageSquare, title: 'Chat about the results', body: 'Ask follow-up questions with the whole workshop already loaded.' },
    { icon: MapPin,        title: 'European comparators',   body: `${REBUILD_COUNT} platforms from the Rebuild.net directory, per dimension, with links.` },
    { icon: Bot,           title: 'Agent .md export',       body: 'Guidance as a CLAUDE.md, .cursorrules or Windsurf instruction file.' },
  ],
  guide: [
    { icon: MapPin,        title: 'European examples',      body: `Good examples from the ${REBUILD_COUNT} Rebuild.net platforms, per dimension, with links.` },
    { icon: BookOpen,      title: 'Go deeper on any dimension', body: 'Ask questions, request references, or linger before moving on.' },
    { icon: Download,      title: 'Export the session',     body: 'Answers, wrap-up and full transcript as Markdown — a workshop record.' },
    { icon: Rocket,        title: 'Prototype in Lovable',   body: 'Turn what your team decided into a build brief, in one click.' },
  ],
  covenant: [
    { icon: ScrollText,    title: 'Five commitments, in your words', body: 'Who you serve, then one commitment per promise of the Rebuild Covenant: keep, change or skip each draft.' },
    { icon: ShieldCheck,   title: 'Checkable, not PR',     body: 'Every commitment names where anyone can check it and an honest status. Vague promises get pushed back.' },
    { icon: FileText,      title: 'A letter for people',   body: 'The covenant laid out as a letter, downloadable as Markdown to publish on your site.' },
    { icon: FileJson,      title: 'covenant.json for agents', body: 'The same commitments as structured data, for AI agents that read your platform.' },
  ],
};

/** "DifferentiatedTimeExperiences" -> "Differentiated Time Experiences", for reading.
 *  Display only: the one-word form stays the name the prompts and ids use. */
const spaced = (name) => name.replace(/([a-z])([A-Z])/g, '$1 $2');

const MODE_LABELS = {
  review: 'Review a platform',
  design: 'Design a new platform',
  guide: 'Learn the framework',
  covenant: 'Write a covenant (beta)',
};

/**
 * One step of the form as an accordion section. The header is a button inside
 * the heading (the usual accessible pattern); closed, it shows what was chosen
 * instead of the instructions, so the form reads as a summary. The panel is
 * hidden rather than unmounted, so inputs, refs and the file picker survive.
 */
function FormStep({ id, n, first = false, open, onToggle, title, subtitle, summary, onContinue, continueLabel = 'Continue', continueDisabled = false, children }) {
  const panelId = `form-step-${id}`;
  return (
    <div id={`form-step-wrap-${id}`} className={`border-2 ${first ? '' : 'border-t-0 '}border-dark bg-white scroll-mt-20`}>
      <h2 className="m-0">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="w-full px-6 pt-5 pb-4 flex items-center gap-3 text-left hover:bg-light transition-colors"
        >
          <span className="w-7 h-7 bg-dark text-light flex items-center justify-center text-sm font-bold flex-shrink-0">{n}</span>
          <span className="flex-1 min-w-0">
            <span className="block text-base font-bold text-dark">{title}</span>
            {open
              ? <span className="block text-xs text-muted font-normal">{subtitle}</span>
              : <span className="block text-xs text-darker font-normal truncate">{summary}</span>}
          </span>
          <ChevronDown size={18} className={`text-dark flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </h2>
      <div id={panelId} hidden={!open}>
        {children}
        {onContinue && (
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={onContinue}
              disabled={continueDisabled}
              className="inline-flex items-center gap-2 px-4 py-2 border-2 border-dark text-dark hover:bg-dark hover:text-light disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-dark disabled:cursor-not-allowed transition-colors text-xs font-bold"
            >
              {continueLabel} <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LandingView({ onStart, onReadingList }) {
  const [mode, setMode] = useState('review'); // 'review' | 'design' | 'guide' | 'covenant'
  const [lightboxOpen, setLightboxOpen] = useState(false);
  // The free hosted Mistral by default, so a first visit can start without a
  // key; a deployment without a hosted key falls back to Anthropic as before.
  const [provider, setProvider] = useState(() => PROVIDERS.find(p => p.hostedKey)?.id ?? 'anthropic');
  const [url, setUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [description, setDescription] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [openDimension, setOpenDimension] = useState(null);
  // European platforms per dimension, from the Rebuild directory. The
  // directory is ~190 kB, so it loads only when someone asks for a list.
  const [platformsOpen, setPlatformsOpen] = useState(null);   // dimension id
  const [platformLists, setPlatformLists] = useState({});     // id -> platforms | 'error'

  function togglePlatforms(id) {
    if (platformsOpen === id) { setPlatformsOpen(null); return; }
    setPlatformsOpen(id);
    if (Array.isArray(platformLists[id])) return;
    import('../data/rebuildDirectory')
      .then(m => setPlatformLists(prev => ({ ...prev, [id]: m.platformsAcrossCategories(id, PLATFORMS_SHOWN) })))
      .catch(() => setPlatformLists(prev => ({ ...prev, [id]: 'error' })));
  }
  const [openReference, setOpenReference] = useState(null);
  const [error, setError] = useState('');
  const [ollamaStatus, setOllamaStatus] = useState(null);
  const [ollamaModels, setOllamaModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('mistral');

  // File upload state
  const [rawFiles, setRawFiles] = useState([]);           // File objects from input
  const [processedFiles, setProcessedFiles] = useState([]); // Processed { base64, text, ... }
  const [processingFiles, setProcessingFiles] = useState(false);
  const [fileErrors, setFileErrors] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const imageCount = processedFiles.filter(f => f.type === 'image').length;
  const pdfCount   = processedFiles.filter(f => f.type === 'pdf').length;

  const addFiles = useCallback(async (newFiles) => {
    const accepted = Array.from(newFiles).filter(
      f => IMAGE_TYPES.includes(f.type) || f.type === PDF_TYPE
    );
    if (!accepted.length) return;

    setProcessingFiles(true);
    setFileErrors([]);
    const { files, errors } = await processFiles(accepted);
    setProcessedFiles(prev => {
      // Merge, dedupe by id, respect limits
      const merged = [...prev, ...files];
      const images = merged.filter(f => f.type === 'image').slice(0, MAX_IMAGES);
      const pdfs   = merged.filter(f => f.type === 'pdf').slice(0, MAX_PDFS);
      return [...images, ...pdfs];
    });
    if (errors.length) setFileErrors(errors);
    setProcessingFiles(false);
  }, []);

  function removeFile(id) {
    setProcessedFiles(prev => prev.filter(f => f.id !== id));
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }

  const selectedProvider = PROVIDERS.find(p => p.id === provider);
  const isOllama = provider === 'ollama';
  const isHostedKey = !!selectedProvider?.hostedKey;
  const hostedProvider = PROVIDERS.find(p => p.hostedKey);

  // The form as accordion steps: the first is open, Continue moves on, and a
  // failed submit opens the step that needs attention.
  const stepOrder = mode === 'covenant' ? ['mode', 'input', 'llm'] : ['mode', 'input', 'files', 'llm'];
  const stepNumber = (id) => stepOrder.indexOf(id) + 1;
  const [openSteps, setOpenSteps] = useState(() => new Set(['mode']));
  const isOpen = (id) => openSteps.has(id);

  function scrollToStep(id) {
    setTimeout(() => document.getElementById(`form-step-wrap-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }
  function toggleStep(id) {
    setOpenSteps(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  function openStep(id) {
    setOpenSteps(prev => new Set(prev).add(id));
    scrollToStep(id);
  }
  function advance(id) {
    const nextId = stepOrder[stepOrder.indexOf(id) + 1];
    setOpenSteps(prev => {
      const next = new Set(prev);
      next.delete(id);
      if (nextId) next.add(nextId);
      return next;
    });
    if (nextId) scrollToStep(nextId);
  }

  const clip = (t, n = 70) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
  const inputSummary = mode === 'review'
    ? (url.trim() || 'No platform URL yet')
    : description.trim()
      ? clip(description.trim())
      : mode === 'design' ? 'No idea described yet' : 'Nothing added — optional';
  const filesSummary = processedFiles.length
    ? [imageCount && `${imageCount} image${imageCount === 1 ? '' : 's'}`, pdfCount && `${pdfCount} PDF${pdfCount === 1 ? '' : 's'}`].filter(Boolean).join(' and ') + ' added'
    : 'Nothing added — optional';
  const llmSummary = `${selectedProvider?.name || 'No model chosen'}${
    isOllama ? ` · ${selectedModel}` : isHostedKey ? ' · no key needed' : apiKey.trim() ? ' · key entered' : ' · needs your API key'}`;
  const inputMissing = (mode === 'review' && !url.trim()) || (mode === 'design' && !description.trim());

  /**
   * Straight into a guided session from the framework introduction — no form,
   * no key. Only offered when a hosted provider exists, so a deployment
   * without one shows nothing rather than a button that 503s.
   */
  /** Straight into writing a covenant, on the hosted key like the guided sessions. */
  function startCovenant() {
    if (!hostedProvider) return;
    onStart({
      mode: 'covenant',
      providerId: hostedProvider.id,
      apiKey: '',
      platformUrl: '',
      platformDescription: '',
      ollamaConfig: undefined,
      processedFiles: [],
      startConceptId: null,
      track: 'covenants',
    });
  }

  function startGuidedSession(startConceptId = null, track = 'dimensions') {
    if (!hostedProvider) return;
    onStart({
      mode: 'guide',
      providerId: hostedProvider.id,
      apiKey: '',
      platformUrl: '',
      platformDescription: '',
      ollamaConfig: undefined,
      processedFiles: [],
      // Entering from a dimension starts there, and opens with a fuller
      // explanation instead of the usual brisk introduction.
      startConceptId,
      track,
    });
  }

  useEffect(() => {
    if (!isOllama) return;
    const testOllama = async () => {
      setOllamaStatus('checking');
      try {
        const endpoint = apiKey || 'http://localhost:11434';
        const response = await fetch(`${endpoint}/api/tags`, { signal: AbortSignal.timeout(5000) });
        if (!response.ok) { setOllamaStatus('error'); setOllamaModels([]); return; }
        const data = await response.json();
        setOllamaModels(data.models || []);
        setOllamaStatus('connected');
        if (data.models?.length > 0 && !selectedModel) setSelectedModel(data.models[0].name);
      } catch { setOllamaStatus('error'); setOllamaModels([]); }
    };
    const timer = setTimeout(testOllama, 500);
    return () => clearTimeout(timer);
  }, [isOllama, apiKey, selectedModel]);

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'review' && !url.trim()) { setError('Please enter a platform URL'); openStep('input'); return; }
    if (mode === 'design' && !description.trim()) { setError('Please describe your platform idea'); openStep('input'); return; }
    // guide and covenant need nothing — both work with or without a description
    if (isOllama) {
      if (!apiKey.trim()) { setError('Please enter the Ollama endpoint URL'); openStep('llm'); return; }
      if (ollamaStatus !== 'connected') { setError('Cannot connect to Ollama. Check the endpoint URL and that Ollama is running.'); openStep('llm'); return; }
      if (!selectedModel) { setError('Please select a model'); openStep('llm'); return; }
    } else if (!isHostedKey) {
      if (!apiKey.trim()) { setError(`An API key is required for ${selectedProvider.name}`); openStep('llm'); return; }
    }
    onStart({
      mode,
      providerId: provider,
      platformUrl: url.trim(),
      apiKey: apiKey.trim(),
      platformDescription: description.trim(),
      ollamaConfig: isOllama ? { endpoint: apiKey.trim(), modelName: selectedModel } : undefined,
      processedFiles: mode === 'covenant' ? [] : processedFiles,
    });
  }

  return (
    <div className="animate-fade-in">

      {/* Framework — leads the page: the model first, the tool second */}
      <section className="bg-light border-b-2 border-dark">
        {/* Header holds the framing only — the model has moved down to sit
            beside the dimensions it labels. */}
        <div className="max-w-5xl mx-auto px-6 py-14">
          <p className="text-sm text-muted mb-4 uppercase tracking-widest">A Rebuild.net Tool</p>
          <h1 className="text-3xl md:text-4xl font-normal text-dark mb-5 leading-tight max-w-2xl">
            The Social Design Framework
          </h1>
          <p className="text-sm text-darker leading-relaxed max-w-2xl">
            A practical lens for designing and evaluating social platforms around genuine human connection rather than pure engagement metrics. It emerged from the <a href="https://rebuild.net" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-dark">Rebuild.net</a> European social platforms sprint.
          </p>
        </div>
      </section>

      {/* The dimensions — collapsed by default, so the header stays a header */}
      <section className="bg-white border-t-2 border-dark">
        <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-x-14 gap-y-10 lg:items-start">

          {/* The model, beside the list it labels */}
          <div className="lg:sticky lg:top-20">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Enlarge the Social Design Framework diagram"
              className="group relative block w-full cursor-zoom-in"
            >
              <img src="/framework.png" alt={FRAMEWORK_ALT} className="w-full" />
              <span className="absolute bottom-0 right-0 flex items-center gap-1.5 border-2 border-dark bg-light px-2 py-1 text-xs text-dark opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Maximize2 size={11} /> Enlarge
              </span>
            </button>

            {hostedProvider && (
              <div className="mt-5">
                {/* An action, not navigation — kept as a button for keyboard and
                    screen-reader semantics, styled as a link. */}
                <button
                  type="button"
                  onClick={() => startGuidedSession()}
                  className="inline-flex items-center gap-2 text-sm font-bold text-dark underline underline-offset-4 decoration-2 hover:text-rb-blue-shade transition-colors"
                >
                  <GraduationCap size={16} className="flex-shrink-0" />
                  Learn the framework — start a guided session
                  <ArrowRight size={14} className="flex-shrink-0" />
                </button>
                <p className="text-xs text-muted mt-2">
                  A conversation, one dimension at a time. No API key needed.
                </p>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-normal text-dark mb-2">The dimensions</h2>
            <p className="text-sm text-darker leading-relaxed mb-8">
              Eight core dimensions of social platform design, and three holistic qualities on the outer ring.
              Every review and workshop works through all {CONCEPTS.length}.
            </p>

            <div className="border-t-2 border-dark">
            {DIMENSION_NOTES.map(({ id, name, desc, meta }) => {
              const concept = CONCEPTS.find(c => c.id === id);
              const Icon = (concept && Icons[concept.icon]) || Icons.Circle;
              const open = openDimension === name;
              return (
                /* Header and panel are siblings: a button cannot contain the
                   "explore" button, and nesting them would be invalid markup
                   and unreachable by keyboard. */
                <div key={name} className="border-b-2 border-dark">
                  <button
                    type="button"
                    onClick={() => setOpenDimension(open ? null : name)}
                    aria-expanded={open}
                    className="w-full text-left px-1 py-4 hover:bg-light transition-colors flex items-center gap-3"
                  >
                    <Icon size={16} className="flex-shrink-0 text-dark" />
                    {meta && (
                      <span className="text-xs font-bold uppercase tracking-widest text-muted flex-shrink-0">
                        Outer ring
                      </span>
                    )}
                    <span className="font-bold text-sm text-dark flex-1">{name}</span>
                    <span className="text-muted flex-shrink-0 text-lg leading-none">{open ? '\u2212' : '+'}</span>
                  </button>

                  {open && (
                    <div className="px-1 pb-5 -mt-1">
                      <p className="text-xs text-muted leading-relaxed max-w-3xl mb-4">{desc}</p>
                      <div className="flex flex-col items-start gap-3">
                        {hostedProvider && concept && (
                          <button
                            type="button"
                            onClick={() => startGuidedSession(id)}
                            className="inline-flex items-center gap-2 text-xs font-bold text-dark underline underline-offset-4 decoration-2 hover:text-rb-blue-shade transition-colors"
                          >
                            <GraduationCap size={14} className="flex-shrink-0" />
                            Explore {name} in a guided session
                            <ArrowRight size={13} className="flex-shrink-0" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => togglePlatforms(id)}
                          aria-expanded={platformsOpen === id}
                          aria-controls={`platforms-${id}`}
                          className="inline-flex items-center gap-2 text-xs font-bold text-dark underline underline-offset-4 decoration-2 hover:text-rb-blue-shade transition-colors text-left"
                        >
                          <MapPin size={14} className="flex-shrink-0" />
                          {platformsOpen === id ? 'Hide' : 'See'} {PLATFORMS_SHOWN} European platforms for {name} from the Rebuild directory
                          <ChevronDown size={13} className={`flex-shrink-0 transition-transform ${platformsOpen === id ? 'rotate-180' : ''}`} />
                        </button>
                      </div>

                      {platformsOpen === id && (
                        <div id={`platforms-${id}`} className="mt-4 max-w-3xl">
                          {platformLists[id] === 'error' ? (
                            <p className="text-xs text-darker">The directory could not be loaded. Close this and try again.</p>
                          ) : !platformLists[id] ? (
                            <p className="text-xs text-muted inline-flex items-center gap-2"><Loader2 size={12} className="animate-spin" /> Loading the directory…</p>
                          ) : (
                            <>
                              <ul className="border-t border-lighter">
                                {platformLists[id].map(p => (
                                  <li key={p.name + p.url} className="border-b border-lighter py-2.5 sm:flex sm:gap-4">
                                    <div className="sm:w-56 sm:flex-shrink-0 mb-0.5 sm:mb-0">
                                      <a href={p.url} target="_blank" rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-bold text-xs text-dark underline underline-offset-2 hover:text-rb-blue-shade">
                                        {p.name} <ExternalLink size={10} className="flex-shrink-0" />
                                      </a>
                                      <div className="text-[11px] text-muted">
                                        {[p.country, p.categories.join(', ')].filter(Boolean).join(' · ')}
                                      </div>
                                    </div>
                                    <p className="text-xs text-muted leading-relaxed">{clipText(p.description, 180)}</p>
                                  </li>
                                ))}
                              </ul>
                              <p className="text-[11px] text-muted mt-2">
                                Picked by platform type and by what each one's own directory description says, spread across
                                countries: examples to look at, not endorsements.{' '}
                                <a href="https://www.rebuild.net/directory/" target="_blank" rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-dark">
                                  Browse all {REBUILD_COUNT} in the Rebuild directory <ExternalLink size={10} />
                                </a>
                              </p>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          </div>

        </div>
      </section>

      {/* Applied on top of the dimensions: the vocabulary and the law */}
      <section className="bg-white border-t-2 border-dark">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <h2 className="text-2xl font-normal text-dark mb-2">Applied across every dimension</h2>
          <p className="text-sm text-darker leading-relaxed max-w-2xl mb-8">
            Four lenses the framework brings to all {CONCEPTS.length} dimensions — the design vocabulary it
            argues for, how that has to land on a screen, where European law already requires it, and the
            five promises of the Rebuild Covenant.
          </p>

          <div className="border-t-2 border-dark">
            {FRAMEWORK_REFERENCE.map(({ id, title, lede, items, source, origin, publication }) => {
              const open = openReference === id;
              return (
                <div key={id} className="border-b-2 border-dark">
                  <button
                    type="button"
                    onClick={() => setOpenReference(open ? null : id)}
                    aria-expanded={open}
                    className="w-full text-left px-1 py-4 hover:bg-light transition-colors flex items-center gap-3"
                  >
                    <span className="font-bold text-sm text-dark flex-1">{title}</span>
                    <span className="text-xs text-muted flex-shrink-0">{items.length}</span>
                    <span className="text-muted flex-shrink-0 text-lg leading-none">{open ? '\u2212' : '+'}</span>
                  </button>

                  {open && (
                    <div className="px-1 pb-6 -mt-1">
                      {origin && (
                        <p className="text-xs text-dark font-bold leading-relaxed max-w-3xl mb-2">
                          From {origin}
                          {publication && (
                            <span className="font-normal text-darker">
                              {' '}— published in <cite>{publication.title}</cite> ({publication.edition})
                            </span>
                          )}
                        </p>
                      )}
                      <p className={`text-xs text-darker leading-relaxed max-w-3xl ${source ? 'mb-2' : 'mb-5'}`}>{lede}</p>
                      {source && (
                        <a href={source.url} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-darker underline underline-offset-4 hover:text-dark mb-5">
                          Source: {source.label} <ExternalLink size={11} />
                        </a>
                      )}
                      <dl className="space-y-3 max-w-3xl">
                        {items.map(({ name, desc }) => (
                          <div key={name} className="sm:flex sm:gap-4">
                            <dt className="font-bold text-xs text-dark sm:w-56 sm:flex-shrink-0 mb-1 sm:mb-0">{spaced(name)}</dt>
                            <dd className="text-xs text-muted leading-relaxed">{desc}</dd>
                          </div>
                        ))}
                      </dl>

                      {hostedProvider && REFERENCE_FACILITATION[id]?.wrapUp && (
                        <button
                          type="button"
                          onClick={() => startGuidedSession(null, id)}
                          className="inline-flex items-center gap-2 mt-6 text-xs font-bold text-dark underline underline-offset-4 decoration-2 hover:text-rb-blue-shade transition-colors"
                        >
                          <GraduationCap size={14} className="flex-shrink-0" />
                          Work through {REFERENCE_FACILITATION[id].inSentence ?? `the ${title.toLowerCase()}`} in a guided session
                          <ArrowRight size={13} className="flex-shrink-0" />
                        </button>
                      )}
                      {hostedProvider && id === 'covenants' && (
                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={startCovenant}
                            className="inline-flex items-center gap-2 text-xs font-bold text-dark underline underline-offset-4 decoration-2 hover:text-rb-blue-shade transition-colors"
                          >
                            <ScrollText size={14} className="flex-shrink-0" />
                            Write your platform's covenant
                            <ArrowRight size={13} className="flex-shrink-0" />
                            <BetaTag />
                          </button>
                          <p className="text-xs text-muted mt-1 max-w-2xl">
                            State what your platform stands on, in your own words: who it serves and five commitments
                            people can check. You leave with a letter for people and a file for AI agents.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* The tool, introduced immediately before the form that runs it */}
      <section className="bg-white border-t-2 border-dark">
        <div className="max-w-5xl mx-auto px-6 pt-16 pb-8">
          <h2 className="text-2xl font-normal text-dark mb-2">The Social Design Tools</h2>
          <p className="text-sm text-darker leading-relaxed max-w-2xl">
            AI-powered analysis of social platforms through this lens — review what exists, design what is next, or learn the framework. Built for European platform founders, designers and researchers.
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="bg-white">
        <div className="max-w-5xl mx-auto px-6 py-16">
        <form onSubmit={handleSubmit} className="space-y-0">

          {/* Step 1 — Mode selector */}
          <FormStep
            id="mode" n={stepNumber('mode')} first
            open={isOpen('mode')} onToggle={() => toggleStep('mode')}
            title="Choose what you want to do"
            subtitle="Review an existing platform, design a new one, learn the framework, or write your platform's covenant"
            summary={MODE_LABELS[mode]}
            onContinue={() => advance('mode')}
            continueLabel={`Continue with ${MODE_LABELS[mode]}`}
          >
            <div className="px-6 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => { setMode('review'); setError(''); }}
                className={`p-5 border-2 text-left transition-colors ${mode === 'review' ? 'border-dark bg-dark text-light' : 'border-dark bg-light hover:bg-lighter text-dark'}`}
              >
                <Search size={18} className="mb-3" />
                <div className="font-bold text-sm mb-1">Review a platform</div>
                <div className={`text-xs leading-relaxed ${mode === 'review' ? 'text-lighter' : 'text-muted'}`}>
                  Analyse an existing social platform through all {CONCEPTS.length} framework dimensions and get a scored review.
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setMode('design'); setError(''); }}
                className={`p-5 border-2 text-left transition-colors ${mode === 'design' ? 'border-dark bg-dark text-light' : 'border-dark bg-light hover:bg-lighter text-dark'}`}
              >
                <Lightbulb size={18} className="mb-3" />
                <div className="font-bold text-sm mb-1">Design a new platform</div>
                <div className={`text-xs leading-relaxed ${mode === 'design' ? 'text-lighter' : 'text-muted'}`}>
                  Describe your platform idea and get concrete design suggestions for each framework dimension.
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setMode('guide'); setError(''); }}
                className={`p-5 border-2 text-left transition-colors ${mode === 'guide' ? 'border-dark bg-dark text-light' : 'border-dark bg-light hover:bg-lighter text-dark'}`}
              >
                <GraduationCap size={18} className="mb-3" />
                <div className="font-bold text-sm mb-1">Learn the framework</div>
                <div className={`text-xs leading-relaxed ${mode === 'guide' ? 'text-lighter' : 'text-muted'}`}>
                  A guided walkthrough, one dimension at a time, applying each to your own idea. Works as a team workshop.
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setMode('covenant'); setError(''); }}
                className={`p-5 border-2 text-left transition-colors ${mode === 'covenant' ? 'border-dark bg-dark text-light' : 'border-dark bg-light hover:bg-lighter text-dark'}`}
              >
                <ScrollText size={18} className="mb-3" />
                <div className="font-bold text-sm mb-1 flex items-center gap-2 flex-wrap">Write a covenant <BetaTag /></div>
                <div className={`text-xs leading-relaxed ${mode === 'covenant' ? 'text-lighter' : 'text-muted'}`}>
                  State what your platform stands on: who it serves and five commitments people can check, as a letter and a file for agents.
                </div>
              </button>
            </div>

            {/* What this mode gives you — toggles with the selection above */}
            <div className="px-6 pb-6 -mt-1">
              <p className="text-xs font-bold uppercase tracking-widest text-muted mb-4">What you get</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5">
                {(MODE_FEATURES[mode] || []).map(f => <Feature key={f.title} {...f} />)}
              </div>
            </div>
          </FormStep>

          {/* Step 2 — Platform input */}
          <FormStep
            id="input" n={stepNumber('input')}
            open={isOpen('input')} onToggle={() => toggleStep('input')}
            title={{
              covenant: 'Which platform is the covenant for?',
              guide: 'What are you working on?',
              review: 'Review a social platform',
              design: 'Describe your platform idea',
            }[mode]}
            subtitle={{
              covenant: 'Optional — the session asks who you serve first, so you can also leave this blank',
              guide: 'Optional — the walkthrough adapts to your idea, but works without one',
              review: 'Enter the platform you want to analyse',
              design: 'The more detail you provide, the more tailored the guidance',
            }[mode]}
            summary={inputSummary}
            onContinue={() => advance('input')}
            continueDisabled={inputMissing}
            continueLabel={inputMissing ? (mode === 'review' ? "Enter the platform's URL to continue" : 'Describe your idea to continue') : 'Continue'}
          >
            <div className="px-6 py-6 space-y-5">
              {mode === 'review' && (
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-muted mb-2 block">Platform URL</label>
                  <input
                    type="url"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    placeholder="https://example-social-platform.com"
                    className="w-full px-4 py-3 border-2 border-dark bg-light text-dark placeholder-muted focus:outline-none focus:bg-white transition-colors text-sm"
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-muted mb-2 block">
                  {mode === 'design'
                    ? 'Platform idea'
                    : <> Platform {mode === 'guide' ? 'or idea' : mode === 'covenant' ? '' : 'description'} <span className="text-muted font-normal normal-case tracking-normal">(optional)</span></>}
                </label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder={mode === 'covenant'
                    ? "Optional — its name, web address and a line about what it is for, who owns it and how it is paid for."
                    : mode === 'guide'
                    ? "Optional — a sentence or two about what you're building, or the idea you're carrying. Leave blank to explore the framework on its own."
                    : mode === 'review'
                      ? "Describe the platform's purpose, target audience, business model, key features..."
                      : "Describe your platform concept — what brings people together, who it's for, what the core social object is, how it would be governed and funded..."}
                  rows={mode === 'design' ? 7 : 4}
                  className="w-full px-4 py-3 border-2 border-dark bg-light text-dark placeholder-muted focus:outline-none focus:bg-white transition-colors text-sm resize-y"
                />
                {mode === 'design' && (
                  <p className="text-xs text-muted mt-2">Tip: include purpose, target audience, core social object, governance model, and business model if you have ideas.</p>
                )}
              </div>
            </div>
          </FormStep>

          {/* Step 3 — File upload. Not offered for a covenant: the session
              works from what the team says, so files would go unread. */}
          {mode !== 'covenant' && (
          <FormStep
            id="files" n={stepNumber('files')}
            open={isOpen('files')} onToggle={() => toggleStep('files')}
            title={<>Upload supporting materials <span className="text-muted font-normal normal-case tracking-normal text-xs">(optional)</span></>}
            subtitle={mode === 'review'
              ? 'Screenshots, pitch decks, research docs — helps the AI see beyond the public homepage. PDFs are parsed in your browser and never sent to a server.'
              : 'Concept docs, pitch decks, wireframes, mood boards — used to tailor the guidance. PDFs are parsed in your browser and never sent to a server.'}
            summary={filesSummary}
            onContinue={() => advance('files')}
            continueLabel={processedFiles.length ? 'Continue' : 'Skip — continue without files'}
          >
            <div className="px-6 py-6 space-y-4">

              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed cursor-pointer transition-colors px-6 py-8 flex flex-col items-center gap-2 text-center ${
                  isDragging ? 'border-dark bg-light' : 'border-muted hover:border-dark hover:bg-light'
                }`}
              >
                {processingFiles
                  ? <Loader2 size={20} className="animate-spin text-muted" />
                  : <Upload size={20} className="text-muted" />
                }
                <p className="text-sm text-darker font-bold">
                  {processingFiles ? 'Processing files...' : 'Drop files here or click to browse'}
                </p>
                <p className="text-xs text-muted">
                  Screenshots (PNG, JPG, WebP) · PDFs · up to {MAX_IMAGES} images + {MAX_PDFS} PDFs
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                  className="hidden"
                  onChange={e => addFiles(e.target.files)}
                />
              </div>

              {/* Uploaded files list */}
              {processedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted">
                    {imageCount > 0 && `${imageCount} screenshot${imageCount > 1 ? 's' : ''}`}
                    {imageCount > 0 && pdfCount > 0 && ' · '}
                    {pdfCount > 0 && `${pdfCount} PDF${pdfCount > 1 ? 's' : ''}`}
                  </p>
                  {processedFiles.map(f => (
                    <div key={f.id} className="flex items-center gap-3 border-2 border-dark bg-light px-3 py-2">
                      {f.type === 'image'
                        ? <ImageIcon size={14} className="text-muted flex-shrink-0" />
                        : <FileTextIcon size={14} className="text-muted flex-shrink-0" />
                      }
                      <span className="text-xs text-darker flex-1 truncate">{f.name}</span>
                      {f.type === 'pdf' && (
                        <span className="text-xs text-muted flex-shrink-0">{f.pageCount}pp</span>
                      )}
                      {f.type === 'image' && (
                        <img src={`data:${f.mediaType};base64,${f.base64}`} alt="" className="w-8 h-8 object-cover border border-dark flex-shrink-0" />
                      )}
                      <button onClick={() => removeFile(f.id)} className="flex-shrink-0 text-muted hover:text-dark transition-colors">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Provider vision note */}
              {processedFiles.filter(f => f.type === 'image').length > 0 && !selectedProvider?.supportsVision && (
                <div className="flex items-start gap-2 border-2 border-rb-orange bg-rb-orange-tint px-3 py-2 text-xs text-dark">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5 text-rb-orange" />
                  <span><strong>{selectedProvider?.name}</strong> doesn't support image analysis — screenshots will be skipped. Switch to Claude or GPT-4o to use vision.</span>
                </div>
              )}

              {fileErrors.length > 0 && fileErrors.map((e, i) => (
                <div key={i} className="text-xs text-rb-red border-2 border-rb-red bg-rb-red-tint px-3 py-2">{e}</div>
              ))}
            </div>
          </FormStep>
          )}

          {/* Step 4 — LLM chooser. Last: no Continue, the Start button follows. */}
          <FormStep
            id="llm" n={stepNumber('llm')}
            open={isOpen('llm')} onToggle={() => toggleStep('llm')}
            title="Choose your LLM"
            subtitle="Start free on a shared EU-hosted key, or bring your own — Anthropic, OpenAI, Mistral, Gemini, Groq, Together.ai or LLMBase. Your key stays in your browser; Ollama runs fully offline."
            summary={llmSummary}
          >
            <div className="px-6 py-6 space-y-6">

              {/* Hosted — no key required. Button and its explanation are wrapped
                  together so the parent's space-y does not push them apart. */}
              <div>
              {PROVIDERS.filter(p => p.category === 'hosted').map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProvider(p.id)}
                  className={`w-full p-4 border-2 border-dark text-left transition-colors ${
                    provider === p.id
                      ? 'bg-rb-blue-shade text-light'
                      : 'bg-rb-blue text-dark hover:bg-rb-blue-shade hover:text-light'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-bold text-sm">{p.name}</span>
                    <span className={`px-2 py-0.5 text-xs font-bold border ${
                      provider === p.id ? 'border-light text-light' : 'border-dark text-dark'
                    }`}>NO KEY</span>
                  </div>
                  <div className={`text-xs ${provider === p.id ? 'text-lighter' : 'text-darker'}`}>
                    {p.description}
                  </div>
                </button>
              ))}

              {/* Explanation sits directly under the blue button it describes */}
              {isHostedKey && (
                <div className="border-2 border-dark border-t-0 bg-rb-green-tint p-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-rb-green-shade mb-2">
                    No API key needed
                  </p>
                  <p className="text-sm text-darker">
                    This runs on a shared Mistral key provided by the Social Design Framework team,
                    hosted in the EU. It is fair-use limited, so a busy day may mean waiting —
                    using your own key below always works and is faster.
                  </p>
                  <p className="text-xs text-muted mt-2">
                    Your platform URL, description and any uploaded files are sent to this site's
                    server, which forwards them to Mistral. With your own key, they go straight
                    from your browser to the provider instead.
                  </p>
                </div>
              )}
              </div>

              {/* Cloud providers */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Or bring your own key — Cloud APIs</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PROVIDERS.filter(p => p.category === 'cloud').map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`p-4 border-2 text-left transition-colors ${
                        provider === p.id
                          ? 'border-dark bg-dark text-light'
                          : 'border-dark bg-light hover:bg-lighter text-dark'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm">{p.name}</span>
                        {p.supportsVision && (
                          <span className={`px-1.5 py-0.5 text-xs font-bold border ${provider === p.id ? 'border-light text-light' : 'border-rb-blue text-rb-blue'}`}>Vision</span>
                        )}
                      </div>
                      <div className={`text-xs mb-2 ${provider === p.id ? 'text-lighter' : 'text-muted'}`}>{p.description}</div>
                      <a
                        href={p.docs}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`text-xs flex items-center gap-1 underline underline-offset-2 ${provider === p.id ? 'text-lighter' : 'text-darker'}`}
                        onClick={e => e.stopPropagation()}
                      >
                        Get API key <ExternalLink size={10} />
                      </a>
                    </button>
                  ))}
                </div>
              </div>

              {/* Local providers */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Local & Private</p>
                <div className="grid grid-cols-1 gap-2">
                  {PROVIDERS.filter(p => p.category === 'local').map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`p-4 border-2 text-left transition-colors ${
                        provider === p.id
                          ? 'border-dark bg-dark text-light'
                          : 'border-dark bg-light hover:bg-lighter text-dark'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm">{p.name}</span>
                        <span className={`px-2 py-0.5 text-xs font-bold border ${provider === p.id ? 'border-light text-light' : 'border-rb-green text-rb-green'}`}>FREE</span>
                      </div>
                      <div className={`text-xs mb-2 ${provider === p.id ? 'text-lighter' : 'text-muted'}`}>{p.description}</div>
                      <a
                        href={p.docs}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`text-xs flex items-center gap-1 underline underline-offset-2 ${provider === p.id ? 'text-lighter' : 'text-darker'}`}
                        onClick={e => e.stopPropagation()}
                      >
                        Learn about Ollama <ExternalLink size={10} />
                      </a>
                    </button>
                  ))}
                </div>
              </div>

              {/* Ollama config */}
              {isOllama && (
                <div className="border-2 border-dark p-4 space-y-4 bg-light">
                  <div className="flex items-start gap-2 text-sm text-dark">
                    <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                    <span>Download from <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer" className="underline">ollama.ai</a>, install a model (<code className="bg-white px-1">ollama pull mistral</code>), then start the server.</span>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-muted mb-2 block">Ollama Endpoint</label>
                    <input
                      type="url"
                      value={apiKey}
                      onChange={e => setApiKey(e.target.value)}
                      placeholder="http://localhost:11434"
                      className="w-full px-4 py-3 border-2 border-dark bg-white text-dark focus:outline-none text-sm"
                    />
                    <div className="mt-2 text-sm">
                      {ollamaStatus === 'checking' && <span className="text-muted">Checking connection...</span>}
                      {ollamaStatus === 'connected' && <span className="text-rb-green flex items-center gap-1"><Check size={14}/> Connected</span>}
                      {ollamaStatus === 'error' && <span className="text-rb-red flex items-center gap-1"><AlertCircle size={14}/> Cannot connect</span>}
                    </div>
                  </div>
                  {ollamaStatus === 'connected' && ollamaModels.length > 0 && (
                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest text-muted mb-2 block">Model</label>
                      <select
                        value={selectedModel}
                        onChange={e => setSelectedModel(e.target.value)}
                        className="w-full px-4 py-3 border-2 border-dark bg-white text-dark focus:outline-none text-sm"
                      >
                        {ollamaModels.map(m => (
                          <option key={m.name} value={m.name}>
                            {m.name} ({(m.size / 1024 / 1024 / 1024).toFixed(1)}GB)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {ollamaStatus === 'connected' && ollamaModels.length === 0 && (
                    <p className="text-sm text-darker">No models found. Run <code className="bg-white px-1">ollama pull mistral</code> to download one.</p>
                  )}
                </div>
              )}

              {/* API Key */}
              {!isOllama && !isHostedKey && (
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-muted mb-2 block">
                    API Key — {selectedProvider?.name}
                  </label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={e => setApiKey(e.target.value)}
                      placeholder={selectedProvider?.keyPlaceholder}
                      className="w-full px-4 py-3 border-2 border-dark bg-light text-dark placeholder-muted focus:outline-none focus:bg-white transition-colors text-sm pr-16"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-dark"
                    >
                      {showApiKey ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <p className="text-xs text-muted mt-2">
                    Your key stays in your browser and is never sent to any server other than your chosen provider.
                  </p>
                </div>
              )}
            </div>
          </FormStep>

          {/* Error */}
          {error && (
            <div className="border-2 border-rb-red bg-rb-red-tint px-4 py-3 text-sm text-dark flex items-start gap-2 mt-4">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5 text-rb-red" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-dark text-light border-2 border-dark py-4 font-bold text-sm hover:bg-darker transition-colors flex items-center justify-center gap-2 mt-6"
          >
            {mode === 'review' ? 'Start Review' : mode === 'guide' ? 'Start Walkthrough' : mode === 'covenant' ? 'Start Writing Your Covenant' : 'Start Design Workshop'} <ArrowRight size={16} />
          </button>
        </form>

        {/* Build on it: the code and the MCP endpoint, the two ways to take the
            framework into your own work, side by side under the form */}
        <div className="mt-10 border-2 border-dark bg-rb-blue-tint grid grid-cols-1 lg:grid-cols-2">
          <div className="p-6 border-b-2 lg:border-b-0 lg:border-r-2 border-dark">
            <h3 className="font-bold text-sm text-dark mb-2 flex items-center gap-2">
              <GitFork size={16} className="flex-shrink-0" /> Open source on GitHub
            </h3>
            <p className="text-xs text-darker leading-relaxed mb-4">
              Fork it — add dimensions, support new providers, or adapt the tool for your own research and community.
            </p>
            <a
              href="https://github.com/soenderlev-real/social-design-review"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 border-2 border-dark bg-white text-dark hover:bg-dark hover:text-light transition-colors text-xs font-bold"
            >
              <GitFork size={13} /> View on GitHub <ExternalLink size={11} />
            </a>
          </div>
          <div className="p-6 min-w-0">
            <h3 className="font-bold text-sm text-dark mb-2 flex items-center gap-2">
              <Terminal size={16} className="flex-shrink-0" /> Use the framework from your own AI tools
            </h3>
            <p className="text-xs text-darker leading-relaxed mb-4">
              The framework, the finitude and regulatory lenses, and all {REBUILD_COUNT} European
              platforms are available over the Model Context Protocol, so Claude, Cursor or any
              agent can read them directly. No key needed.
            </p>
            <McpEndpoint />
          </div>
        </div>

        <p className="mt-8 text-xs text-muted text-center leading-relaxed">
          {CONCEPTS.length} dimensions across the Social Design Framework —<br/>
          Social Object · Identity · Conversations · Sharing · Presence · Relationships · Reputation · Groups · Agency · Enable · Grow · Protect
        </p>
        </div>
      </section>

      {/* Learn more & workshop kits */}
      <section className="bg-light border-t-2 border-dark">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <h2 className="text-2xl font-normal text-dark mb-2">Learn more and workshop kits</h2>
          <p className="text-sm text-darker mb-10 max-w-xl leading-relaxed">
            Take the framework down off the screen and work with it — read the manual, present it, run it as a workshop, or read your way into the theory behind it.
          </p>

          <a
            href={MANUAL.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group grid grid-cols-1 lg:grid-cols-2 border-2 border-dark bg-white hover:bg-lighter transition-colors"
          >
            {/* The cover's navy is the site's dark, so any height the text
                adds beside it reads as part of the cover */}
            <div className="bg-dark flex items-center border-b-2 lg:border-b-0 lg:border-r-2 border-dark">
              <img
                src={MANUAL.cover}
                alt={MANUAL.coverAlt}
                width={2000}
                height={1214}
                loading="lazy"
                className="w-full h-auto block"
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col justify-center min-w-0">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted mb-1">Start here</p>
                <div className="font-bold text-lg text-dark mb-2 group-hover:underline underline-offset-4">{MANUAL.title}</div>
                <p className="text-sm text-darker leading-relaxed max-w-3xl">{MANUAL.desc}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-dark text-light border-2 border-dark text-xs font-bold group-hover:bg-darker transition-colors">
                    <Download size={13} /> Open the manual
                  </span>
                  <span className="text-xs text-muted">{MANUAL.meta}</span>
                </div>
              </div>
            </div>
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
            {RESOURCES.map(({ icon: Icon, title, desc, href, internal }, i) => {
              const inner = (
                <>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <Icon size={18} className="text-dark flex-shrink-0" />
                    {internal
                      ? <ArrowRight size={13} className="text-muted flex-shrink-0 transition-transform group-hover:translate-x-1" />
                      : <ArrowUpRight size={13} className="text-muted flex-shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
                  </div>
                  <div className="font-bold text-sm text-dark mb-2 group-hover:underline underline-offset-4">{title}</div>
                  <p className="text-xs text-muted leading-relaxed">{desc}</p>
                </>
              );

              const cls =
                'group block text-left p-6 border-2 border-dark bg-white hover:bg-lighter transition-colors ' +
                // collapse shared borders into single 2px rules; the manual
                // card above supplies the top rule of the first row
                (i % 2 === 1 ? 'sm:border-l-0 ' : '') +
                'border-t-0 ';

              return internal ? (
                <button key={title} type="button" onClick={onReadingList} className={cls + 'w-full'}>
                  {inner}
                </button>
              ) : (
                <a key={title} href={href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inner}
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feedback, last: the thing to do once you have used it */}
      <section className="bg-white border-t-2 border-dark">
        <div className="max-w-5xl mx-auto px-6 py-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-dark mb-1 flex items-center gap-2">
              <MessageSquare size={16} className="flex-shrink-0" /> Send feedback
            </h2>
            <p className="text-xs text-darker leading-relaxed max-w-xl">
              Tell us what worked, what did not, and what the framework is missing.
            </p>
          </div>
          <a
            href={FEEDBACK_MAILTO}
            className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 border-2 border-dark bg-dark text-light hover:bg-darker transition-colors text-xs font-bold"
          >
            <MessageSquare size={13} /> Send feedback
          </a>
        </div>
      </section>

      {lightboxOpen && (
        <Lightbox
          src="/framework.png"
          alt={FRAMEWORK_ALT}
          caption="The Social Design Framework"
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}
