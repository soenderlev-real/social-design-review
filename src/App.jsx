import { useState, useEffect, useRef } from 'react';
import LandingView from './components/LandingView';
import ReviewDashboard from './components/ReviewDashboard';
import GuidedWalkthrough from './components/GuidedWalkthrough';
import CovenantWriter from './components/CovenantWriter';
import PlatformsChat from './components/PlatformsChat';
import InstructionsView from './components/InstructionsView';
import ReadingListView from './components/ReadingListView';
import Header from './components/Header';

function viewFromHash() {
  if (window.location.hash === '#instructions') return 'instructions';
  if (window.location.hash === '#reading-list') return 'reading-list';
  return 'landing';
}

export default function App() {
  const [view, setView] = useState(viewFromHash); // 'landing' | 'review' | 'instructions' | 'reading-list'
  const [config, setConfig] = useState({
    mode: 'review',
    providerId: '',
    apiKey: '',
    platformUrl: '',
    platformDescription: '',
    ollamaConfig: undefined,
    processedFiles: [],
    startConceptId: null,
    track: 'dimensions',
  });

  // A covenant session started from a review (beta) keeps that review mounted,
  // hidden, so "Back to the review" returns to it instead of re-running it.
  const [covenantSeed, setCovenantSeed] = useState(null);
  const reviewScrollRef = useRef(0);

  useEffect(() => {
    function onHashChange() {
      setView(v => (v === 'review' || v === 'guide' || v === 'covenant' || v === 'platforms' ? v : viewFromHash()));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function handleStartReview(cfg) {
    setCovenantSeed(null);
    setConfig(cfg);
    setView(cfg.mode === 'guide' ? 'guide' : cfg.mode === 'covenant' ? 'covenant' : cfg.mode === 'platforms' ? 'platforms' : 'review');
    // Opened from deep in the landing page; the chat starts at its top.
    if (cfg.mode === 'platforms') window.scrollTo(0, 0);
  }

  /** From the platforms chat into a guided session on the same dimension. */
  function handleGuidedFromPlatforms(startConceptId) {
    handleStartReview({ ...config, mode: 'guide', startConceptId, track: 'dimensions' });
  }

  function handleStartCovenantFromReview(seed) {
    reviewScrollRef.current = window.scrollY;
    setCovenantSeed(seed);
    setView('covenant');
    window.scrollTo(0, 0);
  }

  function handleBackToReview() {
    setView('review');
    setCovenantSeed(null);
    requestAnimationFrame(() => window.scrollTo(0, reviewScrollRef.current));
  }

  function handleBackToLanding() {
    setCovenantSeed(null);
    setView('landing');
    if (window.location.hash) window.history.pushState('', document.title, window.location.pathname + window.location.search);
  }

  function handleShowInstructions() {
    setView('instructions');
    window.location.hash = 'instructions';
  }

  function handleShowReadingList() {
    setView('reading-list');
    window.location.hash = 'reading-list';
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        onLogoClick={handleBackToLanding}
        onInstructionsClick={handleShowInstructions}
        onReadingListClick={handleShowReadingList}
        showBack={view !== 'landing'}
      />
      <main className="flex-1">
        {view === 'landing' && <LandingView onStart={handleStartReview} onReadingList={handleShowReadingList} />}
        {view === 'instructions' && <InstructionsView />}
        {view === 'reading-list' && <ReadingListView />}
        {view === 'guide' && (
          <GuidedWalkthrough
            providerId={config.providerId}
            apiKey={config.apiKey}
            platformDescription={config.platformDescription}
            ollamaConfig={config.ollamaConfig}
            startConceptId={config.startConceptId}
            track={config.track}
            onBack={handleBackToLanding}
          />
        )}
        {view === 'platforms' && (
          <PlatformsChat
            key={config.startConceptId}
            conceptId={config.startConceptId}
            providerId={config.providerId}
            apiKey={config.apiKey}
            ollamaConfig={config.ollamaConfig}
            onBack={handleBackToLanding}
            onStartGuided={handleGuidedFromPlatforms}
          />
        )}
        {view === 'covenant' && (
          <CovenantWriter
            providerId={config.providerId}
            apiKey={config.apiKey}
            platformDescription={config.platformDescription}
            ollamaConfig={config.ollamaConfig}
            seed={covenantSeed}
            onBack={covenantSeed ? handleBackToReview : handleBackToLanding}
          />
        )}
        {(view === 'review' || (view === 'covenant' && covenantSeed)) && (
          <div className={view === 'review' ? undefined : 'hidden'}>
          <ReviewDashboard
            mode={config.mode}
            providerId={config.providerId}
            apiKey={config.apiKey}
            platformUrl={config.platformUrl}
            platformDescription={config.platformDescription}
            ollamaConfig={config.ollamaConfig}
            processedFiles={config.processedFiles}
            onBack={handleBackToLanding}
            onStartCovenant={handleStartCovenantFromReview}
          />
          </div>
        )}
      </main>
      <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-400">
        Social Design Framework &middot; Rebuild.net Sprint 2025&ndash;2026 &middot; Designing for empowerment
      </footer>
    </div>
  );
}
