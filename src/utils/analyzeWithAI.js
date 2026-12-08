import { ANALYSIS_SYSTEM_PROMPT, DESIGN_SYSTEM_PROMPT, RECENT_LAW, buildConceptPrompt, buildDesignPrompt } from '../data/framework';
import { createProvider } from '../providers';
import { parseAnalysisResponse, parseDesignResponse } from '../providers/base';
import { buildFileContext } from './fileProcessing';
import { collectEvidence, evidenceFor } from './evidence';
import { CHECK_SYSTEM_PROMPT, buildCheckPrompt, evidencedItems, gradeFindings, missingSections, parseCheck, supportedItems } from './reviewCheck';

/**
 * Rebuild directory lines per dimension, loaded once per run. Lazily imported
 * so the ~146KB dataset stays out of the main bundle, and failure is non-fatal:
 * a review without European comparators is still a review.
 */
async function loadEuropeanExamples(concepts) {
  try {
    const { directoryLines } = await import('../data/rebuildDirectory');
    const map = {};
    concepts.forEach(c => { map[c.id] = directoryLines(c.id, 6); });
    return map;
  } catch {
    return {};
  }
}

/**
 * Rate limits are a normal condition here, not an exceptional one.
 *
 * A full 13-dimension run costs roughly 96k tokens (a ~3.7k-token system prompt
 * plus page content, times thirteen, plus reserved output). On a 30k tokens-per-
 * minute key that cannot physically complete inside one minute — so the ceiling
 * WILL be reached on any tier-1 key, and the correct response is to wait, not to
 * discard the dimension. Previously a 429 became a permanent per-dimension error
 * even though the API had replied "try again in 5.572s".
 */
const RETRYABLE_STATUS = new Set([408, 409, 425, 429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 5;
const MAX_BACKOFF_MS = 60000;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function isRetryable(err) {
  if (RETRYABLE_STATUS.has(err?.status)) return true;
  // Network blips surface as TypeError with no status
  if (err?.status === undefined && /fetch|network|load failed/i.test(err?.message || '')) return true;
  return false;
}

/**
 * Prefer the server's own hint; otherwise exponential backoff with jitter so a
 * whole batch does not wake up and retry in lockstep.
 */
function backoffMs(err, attempt) {
  if (Number.isFinite(err?.retryAfterMs) && err.retryAfterMs > 0) {
    return Math.min(err.retryAfterMs + 500, MAX_BACKOFF_MS);
  }
  const base = Math.min(2000 * Math.pow(2, attempt - 1), MAX_BACKOFF_MS);
  return base + Math.random() * 1000;
}

async function withRetry(fn, { label, onStatus } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err) || attempt === MAX_ATTEMPTS) throw err;
      const wait = backoffMs(err, attempt);
      onStatus?.(
        `Rate limited on ${label} — waiting ${(wait / 1000).toFixed(1)}s (attempt ${attempt} of ${MAX_ATTEMPTS - 1})...`
      );
      await sleep(wait);
    }
  }
  throw lastErr;
}

/**
 * Analyze a single concept using the selected provider.
 * processedFiles: array of { type: 'image'|'pdf', base64?, mediaType?, text?, name }
 */
export async function analyzeConcept(provider, concept, platformUrl, platformDescription, sources, processedFiles = [], europeanExamples = '', corrections = []) {
  const images   = processedFiles.filter(f => f.type === 'image');
  const pdfs     = processedFiles.filter(f => f.type === 'pdf');

  // PDF text + image note (for non-vision providers) always goes into the prompt
  const fileContext = buildFileContext(processedFiles);
  const userPrompt  = buildConceptPrompt(concept, platformUrl, platformDescription, evidenceFor(concept.id, sources), fileContext, europeanExamples, corrections);

  // Vision providers get the actual images; others get text-only
  const imagesToSend = provider.supportsVision ? images : [];
  const shots = new Set(imagesToSend.map((_, i) => `SHOT${i + 1}`));

  const run = async () => parseAnalysisResponse(
    await provider.sendMessage(ANALYSIS_SYSTEM_PROMPT, userPrompt, imagesToSend)
  );
  let result = await run();
  // A reply that stopped early is retried once, then shown as incomplete.
  if (missingSections(result).length) {
    const second = await run().catch(() => null);
    if (second && missingSections(second).length < missingSections(result).length) result = second;
  }
  const findings = gradeFindings(result.darkPatterns, sources, shots);
  const strengthFindings = gradeFindings(result.strengths, sources, shots, { absence: false });
  // No finding with evidence or labelled knowledge: whatever the model says, it
  // is not a score. A score with knowledge behind it but no evidence says so.
  const supported = supportedItems(findings).length + supportedItems(strengthFindings).length;
  const evidenced = evidencedItems(findings).length + evidencedItems(strengthFindings).length;

  return {
    ...result,
    score: supported ? result.score : null,
    basis: evidenced ? 'evidence' : supported ? 'knowledge' : null,
    missing: missingSections(result),
    findings,
    strengthFindings,
  };
}

/**
 * Run the full analysis for all concepts in parallel (with concurrency limit).
 * Ollama (local) runs sequentially to avoid overwhelming the local model.
 */
export async function analyzeAll(providerId, apiKey, concepts, platformUrl, platformDescription, onProgress, onStatus, ollamaConfig, processedFiles = [], onCheck) {
  // Create provider instance
  let provider;
  try {
    const config = ollamaConfig || {};
    provider = createProvider(providerId, apiKey, config);
  } catch (err) {
    throw new Error(`Failed to initialise provider: ${err.message}`);
  }

  // Read the platform's own pages once, shared across all dimensions
  onStatus?.('Reading the platform\'s pages...');
  const sources = [
    ...await collectEvidence(platformUrl, platformDescription).catch(() => []),
    ...processedFiles.filter(f => f.type === 'pdf').map((f, i) => ({ id: `D${i + 1}`, url: f.name, text: f.text, status: 'read', upload: true })),
  ];
  const readCount = sources.filter(s => s.status === 'read').length;
  onStatus?.(readCount ? `Read ${readCount} pages. Starting analysis...` : 'No pages could be read — relying on uploaded material...');

  // Local Ollama runs sequentially to avoid overloading the local model.
  // Cloud batches are 3, not 5: at ~7.4k tokens per call a batch of 5 costs
  // ~37k, which exceeds a 30k-TPM key's entire per-minute budget in one go.
  // The hosted key is this site's own, with limits far above that, so it runs
  // six at a time: two rounds instead of four.
  const isLocal = providerId === 'ollama';
  const CONCURRENCY = isLocal ? 1 : providerId === 'hosted-mistral' ? 6 : 3;

  const euExamples = await loadEuropeanExamples(concepts);
  const results = {};

  // Run in parallel batches
  async function runConcept(concept) {
    try {
      const result = await withRetry(
        () => analyzeConcept(provider, concept, platformUrl, platformDescription, sources, processedFiles, euExamples[concept.id]),
        { label: concept.title, onStatus }
      );
      results[concept.id] = { status: 'done', ...result };
    } catch (err) {
      results[concept.id] = { status: 'error', error: err.message };
    }
    onProgress(concept.id, results[concept.id]);
  }

  // Process concepts in batches of CONCURRENCY
  for (let i = 0; i < concepts.length; i += CONCURRENCY) {
    const batch = concepts.slice(i, i + CONCURRENCY);
    const remaining = concepts.length - i - batch.length;
    onStatus?.(`Analysing ${batch.length} dimensions in parallel${remaining > 0 ? ` · ${remaining} queued` : ''}...`);
    await Promise.all(batch.map(runConcept));
  }

  // Check the whole review, then re-analyse any dimension the pages refute.
  const check = {
    sources: sources.map(({ id, url, status }) => ({ id, url, status })),
    screenshots: provider.supportsVision ? processedFiles.filter(f => f.type === 'image').length : 0,
    refuted: [], stillRefuted: [], unsupported: [], contradictions: [], cautions: [], error: null,
  };
  try {
    onStatus?.('Checking the review against its sources...');
    const evidence = evidenceFor('all', sources, 40000);
    // An unreadable reply (empty, or prose instead of JSON) is asked for once
    // more. It is intermittent: a re-check that failed in a live run passed
    // three times out of three when repeated on its own.
    const runCheck = async (subset) => {
      for (let attempt = 1; ; attempt++) {
        const text = await withRetry(
          () => provider.sendMessage(CHECK_SYSTEM_PROMPT, buildCheckPrompt(concepts, subset, evidence, RECENT_LAW)),
          { label: 'review check', onStatus }
        );
        try {
          return parseCheck(text, sources, subset);
        } catch (err) {
          if (attempt >= 2) throw err;
          onStatus?.('The check gave an unreadable answer — asking again...');
        }
      }
    };
    if (!concepts.some(c => results[c.id]?.status === 'done')) throw new Error('no dimension was analysed');
    Object.assign(check, await runCheck(results));
    // Corrections run in parallel, in the same batch size as the analysis.
    // One after another, three of them took a minute and a half.
    const toFix = concepts
      .map(concept => ({ concept, corrections: check.refuted.filter(r => r.dimension === concept.id) }))
      .filter(x => x.corrections.length);
    for (let i = 0; i < toFix.length; i += CONCURRENCY) {
      const batch = toFix.slice(i, i + CONCURRENCY);
      onStatus?.(`Re-analysing ${batch.map(x => x.concept.title).join(', ')} with corrections...`);
      await Promise.all(batch.map(async ({ concept, corrections }) => {
        try {
          const fixed = await withRetry(
            () => analyzeConcept(provider, concept, platformUrl, platformDescription, sources, processedFiles, euExamples[concept.id], corrections),
            { label: concept.title, onStatus }
          );
          results[concept.id] = { status: 'done', ...fixed, corrected: true };
        } catch {
          // Keep the text, but a score resting on a refuted claim is not a score.
          results[concept.id] = { ...results[concept.id], score: null };
        }
        onProgress(concept.id, results[concept.id], { update: true });
      }));
    }
    // Check the rewrites too. What is still refuted loses its score. Their old
    // unsupported statements went with the old text, so those are replaced.
    const redone = Object.fromEntries(Object.entries(results).filter(([, r]) => r.corrected));
    if (Object.keys(redone).length) {
      check.unsupported = check.unsupported.filter(u => !redone[u.dimension]);
      try {
        const again = await runCheck(redone);
        check.unsupported.push(...again.unsupported);
        // Kept, so the review can say what the rewrite still got wrong. Before,
        // the card only said "Not assessed" and the reason was lost.
        check.stillRefuted = again.refuted;
        for (const r of again.refuted) {
          const disputes = [...(results[r.dimension].disputes || []), r];
          results[r.dimension] = { ...results[r.dimension], score: null, disputed: true, disputes };
          onProgress(r.dimension, results[r.dimension], { update: true });
        }
      } catch (err) {
        // The first pass still stands. Only the rewrites went unchecked, so
        // say that about them instead of voiding the whole review.
        check.recheckError = err.message;
        for (const id of Object.keys(redone)) {
          results[id] = { ...results[id], unchecked: true };
          onProgress(id, results[id], { update: true });
        }
      }
    }
  } catch (err) {
    check.error = err.message;
  }
  onCheck?.(check);

  return results;
}

// ─── Design mode ────────────────────────────────────────────────────────────

export async function designConcept(provider, concept, platformDescription, processedFiles = [], europeanExamples = '') {
  const fileContext = buildFileContext(processedFiles);
  const userPrompt = buildDesignPrompt(concept, platformDescription, fileContext, europeanExamples);
  const images = provider.supportsVision ? processedFiles.filter(f => f.type === 'image') : [];
  const text = await provider.sendMessage(DESIGN_SYSTEM_PROMPT, userPrompt, images);
  return parseDesignResponse(text);
}

export async function designAll(providerId, apiKey, concepts, platformDescription, onProgress, onStatus, ollamaConfig, processedFiles = []) {
  let provider;
  try {
    provider = createProvider(providerId, apiKey, ollamaConfig || {});
  } catch (err) {
    throw new Error(`Failed to initialise provider: ${err.message}`);
  }

  const isLocal = providerId === 'ollama';
  const CONCURRENCY = isLocal ? 1 : 3;
  const euExamples = await loadEuropeanExamples(concepts);
  const results = {};

  async function runConcept(concept) {
    try {
      const result = await withRetry(
        () => designConcept(provider, concept, platformDescription, processedFiles, euExamples[concept.id]),
        { label: concept.title, onStatus }
      );
      results[concept.id] = { status: 'done', ...result };
    } catch (err) {
      results[concept.id] = { status: 'error', error: err.message };
    }
    onProgress(concept.id, results[concept.id]);
  }

  for (let i = 0; i < concepts.length; i += CONCURRENCY) {
    const batch = concepts.slice(i, i + CONCURRENCY);
    const remaining = concepts.length - i - batch.length;
    onStatus?.(`Mapping ${batch.length} dimensions${remaining > 0 ? ` · ${remaining} queued` : ''}...`);
    await Promise.all(batch.map(runConcept));
  }

  return results;
}
