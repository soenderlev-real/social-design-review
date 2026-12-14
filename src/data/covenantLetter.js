/**
 * Write your covenant: a platform states, in its own words, what it commits
 * to under the five promises of the Rebuild Covenant (from the Social Design
 * Principles group at Rebuild), and leaves with a letter for people and the
 * same content as JSON for agents.
 *
 * The guided sessions question a platform against the promises. This turns
 * them round: a promise kept is a commitment someone could check, so each step
 * ends in one — a statement, where to check it, and an honest status — that
 * the team keeps or rewrites before moving on.
 *
 * The letter's frame (title, date, "not certified by Rebuild") is added here in
 * code, never by the model, so no wording the model chooses can make a
 * platform's own promises look like an endorsement.
 */

import { FRAMEWORK_REFERENCE } from './frameworkReference';
import { ACCURACY_RULES, CONCEPTS } from './framework';
import { supportedItems, splitBullets } from '../utils/reviewCheck';

const COVENANTS = FRAMEWORK_REFERENCE.find(g => g.id === 'covenants');
export const COVENANT_SOURCE = COVENANTS.source;

const ICONS = {
  'no-hidden-agendas': 'Eye',
  'you-stay-in-charge': 'Hand',
  'we-win-when-you-do': 'Compass',
  'kind-by-design': 'Heart',
  'your-memory-is-yours': 'KeyRound',
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Step 0 is who the platform serves; then one step per promise. */
export const COVENANT_STEPS = [
  {
    id: 'who-you-serve',
    title: 'Who you serve',
    icon: 'Users',
    shortDesc: 'What the platform is, who owns it and pays for it, and whose interests come first when they pull apart.',
    preamble: true,
  },
  ...COVENANTS.items.map(i => ({
    id: slug(i.name),
    title: i.name,
    icon: ICONS[slug(i.name)] || 'Circle',
    shortDesc: i.desc,
    promptContext: i.promptContext,
    keyQuestion: i.keyQuestion,
  })),
];

export const COVENANT_SYSTEM_PROMPT = `You help the team behind a social platform write its covenant: a short public statement of what the platform commits to, written with the five promises of the Rebuild Covenant, for the people who use it and for the AI agents that act in it.

Your perspective is rooted in European values: democratic participation, the commons, community empowerment, data sovereignty, human dignity.

## What a covenant is here
A commitment someone could check, not a mission statement. The Rebuild Covenant is five promises for life-enriching social networks from the Social Design Principles group at Rebuild, itself a living draft: No hidden agendas, You stay in charge, We win when you do, Kind by design, Your memory is yours. Each promise reaches the business, its algorithms and any AI agents acting in the network. The covenant you help write is the platform's own: their words, their promises. It is not a certification or an audit, and you never suggest that Rebuild has approved or will approve it, or that it qualifies for any mark (one has been proposed; no scheme exists). No promise rules out a way of making money; "it doesn't fit yet" or "we choose not to" is an honest answer, and you never help word a promise so that it sounds kept when it is not.

## How every commitment is written
- **First person plural, plain words, one or two sentences.** "We ..." No PR language: no "we care deeply", "we value your privacy", "best-in-class".
- **Concrete.** It names what a person will see or be able to do, or what the platform will not do.
- **Checkable.** "How to check" names where anyone could verify it: a screen or setting, a public document, a published number, the source code. If nothing could show it, say so and offer a version that could be checked.
- **Honest status.** "True today" only when they say it already holds. "Committed by <month year>" when they give a date. Otherwise "Not yet". Never raise a status they did not give.
- **Only what they said.** Never add a promise they did not make. Committing to less is fine; a covenant that overpromises is worse than none.

## Register
Warm, direct and brief: a facilitator helping a team find its words, not a lawyer drafting terms. Under 150 words a turn.

${ACCURACY_RULES}`;

function ideaBlock(idea) {
  return idea ? `The platform, as described so far:\n"""\n${idea}\n"""\n\n` : '';
}

const clip = (s, n) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};
// "[CONFIRMED S7] \"quote\" — note" -> "\"quote\" — note": the tier matters to the review, not here.
const untag = (s) => s.replace(/^\[[^\]]*\]\s*/, '');

/**
 * A review or design workshop, boiled down to what a covenant session can use
 * (beta): per dimension, what already holds and what would break a covenant,
 * plus the sentences where the analysis named a covenant outright. Only
 * findings the review kept as supported go in; "to verify" items stay out.
 */
export function buildCovenantSeed({ mode, platformUrl = '', platformDescription = '', results = {} }) {
  const isDesign = mode === 'design';
  const covenants = COVENANT_STEPS.filter(s => !s.preamble);
  const mentions = Object.fromEntries(covenants.map(s => [s.id, []]));
  const blocks = [];
  for (const c of CONCEPTS) {
    const r = results[c.id];
    if (r?.status !== 'done') continue;
    const lines = [];
    if (isDesign) {
      splitBullets(r.suggestions || '').slice(0, 2).forEach(x => lines.push(`Suggested: ${clip(x, 200)}`));
      splitBullets(r.watchOutFor || '').slice(0, 2).forEach(x => lines.push(`Watch out for: ${clip(x, 200)}`));
    } else {
      supportedItems(r.strengthFindings).slice(0, 2).forEach(x => lines.push(`Holds: ${clip(untag(x), 200)}`));
      supportedItems(r.findings).slice(0, 2).forEach(x => lines.push(`Dark pattern: ${clip(untag(x), 200)}`));
    }
    if (lines.length) blocks.push(`${c.title}${!isDesign && r.score != null ? ` (${r.score}/5)` : ''}\n${lines.map(l => `- ${l}`).join('\n')}`);

    const text = [r.assessment, r.considerations, r.suggestions, r.watchOutFor, r.europeanPerspective].filter(Boolean).join(' ');
    // "... tension. (Kind by design.) Next ..." — the promise in brackets
    // closes the sentence before it, so it goes back there.
    const sentences = [];
    for (let piece of text.split(/(?<=[.!?])\s+/)) {
      const lead = piece.match(/^\([^)]*\)\s*/);
      if (lead && sentences.length) {
        sentences[sentences.length - 1] += ` ${lead[0].trim()}`;
        piece = piece.slice(lead[0].length);
      }
      if (piece.trim()) sentences.push(piece);
    }
    for (const sentence of sentences) {
      for (const s of covenants) {
        if (mentions[s.id].length < 3 && sentence.toLowerCase().includes(s.title.toLowerCase())) {
          mentions[s.id].push(`${c.title}: ${clip(sentence.replace(/[*_]/g, ''), 280)}`);
        }
      }
    }
  }
  return {
    from: isDesign ? 'design' : 'review',
    platformUrl: isDesign ? '' : platformUrl,
    description: platformDescription,
    brief: blocks.join('\n\n'),
    mentions,
  };
}

/** What the platform is, for the prompts: a seeded session knows its address. */
export function seedIdea(seed, fallback = '') {
  if (!seed) return fallback;
  return [seed.platformUrl && `Web address: ${seed.platformUrl}`, seed.description].filter(Boolean).join('\n');
}

function seedBlock(seed, step) {
  if (!seed) return '';
  const what = seed.from === 'design'
    ? 'their design workshop found (a concept, not yet built)'
    : `an AI review of ${seed.platformUrl || 'their platform'} found`;
  let p = `## What ${what}\nA starting point, not their words: they decide what to commit to.\n${seed.brief || 'Nothing specific.'}\n\n`;
  const named = step && !step.preamble ? seed.mentions?.[step.id] : null;
  if (named?.length) p += `Where it named ${step.title}:\n${named.map(m => `- ${m}`).join('\n')}\n\n`;
  return p;
}

/** Introduce a step and ask what they will commit to. */
export function buildCovenantAskPrompt(step, idea, { isFirst = false, previous = null, seed = null } = {}) {
  let p = ideaBlock(idea) + seedBlock(seed, step);
  const source = seed?.from === 'design' ? 'design workshop' : 'review';
  if (isFirst && seed) {
    p += `This is the first turn. Welcome them in one sentence: you will help them turn what their ${source} found into their platform's covenant — first who it serves, then five commitments, one at a time. The findings are a starting point; they decide what goes in. For each step, you will draft a line they can keep or change, and they can type "write the letter" whenever they want the covenant written from what they have kept so far.\n\n`;
  } else if (isFirst) {
    p += `This is the first turn. Welcome them in one sentence: you will help them write their platform's covenant — first who it serves, then five commitments, one at a time. For each, you will draft a line they can keep or change, and they can type "write the letter" whenever they want the covenant written from what they have kept so far.\n\n`;
  } else if (previous?.kept) {
    p += `They kept their commitment for "${previous.title}". Acknowledge it in a few words at most, then move on.\n\n`;
  } else if (previous?.skipped) {
    p += `They chose not to commit on "${previous.title}" yet. Acknowledge that in a few words without judgement — committing to less is honest — then move on.\n\n`;
  }

  if (step.preamble) {
    p += `## Now: ${step.title}\n${step.shortDesc}\n\n`;
    // With a description or a review behind it, confirm rather than re-ask.
    if (seed || idea) {
      p += `In one sentence, say what the ${seed ? 'findings and description' : 'description'} above suggest${seed ? '' : 's'}: the platform's name and web address, what it is for, who owns it and how it is paid for — only what they actually say. Then ask ONE question with two parts: is that right (they correct anything wrong or missing), and whose interests come first when the people using it and the platform pull apart? Do not ask again for anything you have just summarised. End with the question.`;
      return p;
    }
    p += `Ask, as ONE question, for the platform's name and web address, what it is for, who owns it and how it is paid for, and whose interests come first when the people using it and the platform pull apart. End with the question.`;
    return p;
  }
  p += `## Now: ${step.title}\n${step.shortDesc}\n\n`;
  p += `Context (for you, do not recite it):\n${step.promptContext}\n\n`;
  p += `In two or three sentences, speaking to them as "you", say what this promise would ask of a platform like theirs. Do not write it as "we": nothing is theirs until they say it, and the commitment is drafted only after they answer. `;
  if (seed) p += `Then, in one or two sentences, point to what their ${source} found that bears on it — something that already seems to hold, or something that would break it — naming the dimension. If nothing above bears on it, say so plainly. `;
  p += `Then ask ONE question that gets at what they are willing to commit to here, and what already holds today. End with the question.`;
  return p;
}

/** Draft their answer back as a commitment block, or rework it. */
export function buildCovenantDraftPrompt(step, idea, answer, { previousDraft = null, change = null, seed = null } = {}) {
  let p = ideaBlock(idea) + seedBlock(seed, step);
  p += `## ${step.preamble ? 'Their preamble' : `Promise: ${step.title}`}\n${step.shortDesc}\n\n`;
  p += `What they said:\n"""\n${answer}\n"""\n\n`;
  if (previousDraft && change) {
    p += `Your previous draft:\n"""\n${previousDraft}\n"""\n\nWhat they want changed:\n"""\n${change}\n"""\n\nRedraft it with that change and nothing else.\n\n`;
  }

  if (step.preamble) {
    p += `Write it as exactly this block, then one short line after it:\n\n**Who we are:** <name> (<web address, if they gave one>) is ...\n**Who owns us and pays for us:** ...\n**Whose interests come first:** ...\n\n`;
    p += `Use only what they told you. Where they did not say, write "not stated" rather than guess. After the block, write: "Keep it, or tell me what to change."`;
    return p;
  }
  p += `Write their commitment as exactly this block, then one short line after it:\n\n**Commitment:** We ...\n**How to check:** ...\n**Status:** True today | Committed by <month year> | Not yet\n\n`;
  p += `After the block: if what they said is vague, or nothing anyone could look at would show it, say so in one sentence and make the block a version that could be checked — by naming where it could be shown, not by adding features, systems or promises they did not mention. `;
  if (seed) p += `Use the findings above only as a check, never as a source of commitments: if they say something holds today and a finding contradicts it, say so in one sentence, naming the dimension, and keep their status — they decide. `;
  p += `Otherwise write: "Keep it, or tell me what to change."`;
  return p;
}

/**
 * A step drafted straight from the review, before they have said anything
 * (beta). It is a suggestion they keep, change or skip, so it may claim only
 * what the findings show: "True today" needs a finding that it already holds,
 * and no date is ever invented. Nothing bearing on the step means no draft,
 * and the session asks instead.
 */
export function buildCovenantPrefillPrompt(step, idea, seed) {
  const isDesign = seed?.from === 'design';
  let p = ideaBlock(idea) + seedBlock(seed, step);
  p += `## ${step.preamble ? 'Their preamble' : `Promise: ${step.title}`}\n${step.shortDesc}\n\n`;
  if (!step.preamble) p += `Context (for you):\n${step.promptContext}\n\n`;
  p += `They have not said anything yet. Draft this step for them from what the ${isDesign ? 'workshop' : 'review'} found above, as a suggestion they will keep, change or skip.\n\n`;

  if (step.preamble) {
    p += `Write exactly this block:\n\n**Who we are:** <name> (<web address>) is ...\n**Who owns us and pays for us:** ...\n**Whose interests come first:** ...\n\n`;
    p += `Use only what the description and findings state outright. Where they do not say, write "not stated" rather than guess: ownership, funding and whose interests come first are usually theirs to fill in.\n`;
    p += `After the block, one line: "Drafted from: " and, in a few words, what it rests on.`;
    return p;
  }
  p += `Write exactly this block:\n\n**Commitment:** We ...\n**How to check:** ...\n**Status:** ${isDesign ? 'Not yet' : 'True today | Not yet'}\n\n`;
  p += `Rules:\n`;
  p += `- Rest it on one or two findings above that bear on this promise, and add nothing they do not point to: no features, systems or promises of your own.\n`;
  p += `- Commit to the concrete thing the finding shows — a screen, a setting, a default, a rule — not to a sweeping "we never" or "we only count success when".\n`;
  p += `- Ownership, non-profit status or the business model is context, not evidence: it never by itself shows a promise kept. A non-profit can still build hooks.\n`;
  if (isDesign) {
    p += `- This is a concept, not yet built: commit to what the workshop suggested for this promise. Status is always "Not yet".\n`;
  } else {
    p += `- If a finding shows the product already doing what this promise asks, commit to keeping exactly that: status "True today", and "How to check" names where the review saw it.\n`;
    p += `- If a finding shows the promise broken, commit to changing that one thing: status "Not yet".\n`;
  }
  p += `- The finding must show what THIS promise asks (the context above), not a neighbouring promise: a finding that fits another promise better belongs there, not here.\n`;
  p += `- Never write "Committed by": they have not given a date.\n\n`;
  p += `After the block, one line: "Drafted from: " naming the dimension and the finding it rests on, in a few words.\n\n`;
  p += `If nothing above shows what this promise specifically asks, reply with only the word NOTHING: the session will ask them instead, which is better than a draft that does not fit.`;
  return p;
}

/** The block and its basis from a prefill reply, or null when there is none. */
export function parsePrefill(text) {
  const t = String(text || '').trim();
  if (!t || /^NOTHING\b/i.test(t)) return null;
  const lines = t.split('\n');
  const block = lines.filter(l => /^\s*\*\*[^*]+:\*\*/.test(l)).map(l => l.trim()).join('\n');
  if (!block) return null;
  const basisLine = lines.find(l => /^\s*\**\s*drafted from\s*:?/i.test(l));
  const basis = basisLine ? basisLine.replace(/^\s*\**\s*drafted from\s*:?\**\s*/i, '').trim() : '';
  // A step is only drafted when it says what it commits to.
  if (!/\*\*(Commitment|Who we are):\*\*/.test(block)) return null;
  return { draft: block, basis };
}

/** The kept drafts turned into the covenant's content, as JSON. */
export function buildCovenantLetterPrompt(idea, kept, skipped) {
  const preamble = kept.find(k => k.preamble);
  const commitments = kept.filter(k => !k.preamble);
  let p = ideaBlock(idea);
  p += `Turn what they kept into their covenant. Use only what is below. Do not add, strengthen or soften anything, and keep their wording wherever it is already clear.\n\n`;
  p += `## Who they serve\n${preamble ? preamble.draft : 'They did not finish this step. Take the platform name from the description above if there is one; otherwise use "Our platform", and keep the preamble to what is known.'}\n\n`;
  p += `## Commitments they kept\n`;
  p += commitments.length
    ? commitments.map(c => `### ${c.title} (id: ${c.id})\n${c.draft}`).join('\n\n')
    : 'None.';
  p += `\n\n## Promises they have not committed on yet\n`;
  p += skipped.length ? skipped.map(s => `- ${s.title}: ${s.shortDesc}`).join('\n') : 'None.';
  p += `\n\nReply with JSON only, inside a \`\`\`json block, in exactly this shape:\n`;
  p += `{"platformName": "...", "platformUrl": "the web address, or empty", "preamble": "two or three sentences in first person plural: who we are, who owns and pays for us, whose interests come first", "commitments": [{"covenant": "<id from above>", "statement": "We ...", "check": "...", "status": "true-today | committed | not-yet", "by": "month year, or empty"}], "notYet": ["one sentence per promise they have not committed on, in first person plural, naming the promise in quotation marks — for example: We have not yet committed to \\"Kind by design\\": it would ask us to ... — and saying in a few words what it would ask of us"]}`;
  return p;
}

const STATUSES = new Set(['true-today', 'committed', 'not-yet']);

/** "theta.dk" -> "https://theta.dk"; anything that is not a web address -> "". */
function normaliseUrl(raw) {
  const v = typeof raw === 'string' ? raw.trim() : '';
  if (!v) return '';
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try { return new URL(withScheme).hostname.includes('.') ? withScheme : ''; } catch { return ''; }
}

/** The model's JSON, checked and completed. Throws if it is not usable. */
export function parseCovenant(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  const data = JSON.parse(raw);
  const byId = new Map(COVENANT_STEPS.filter(s => !s.preamble).map(s => [s.id, s]));
  const commitments = (Array.isArray(data.commitments) ? data.commitments : [])
    .filter(c => c && byId.has(c.covenant) && typeof c.statement === 'string' && c.statement.trim())
    .map(c => ({
      covenant: c.covenant,
      title: byId.get(c.covenant).title,
      statement: c.statement.trim(),
      check: typeof c.check === 'string' ? c.check.trim() : '',
      status: STATUSES.has(c.status) ? c.status : 'not-yet',
      by: c.status === 'committed' && typeof c.by === 'string' ? c.by.trim() : '',
    }));
  return {
    platformName: (typeof data.platformName === 'string' && data.platformName.trim()) || 'Our platform',
    platformUrl: normaliseUrl(data.platformUrl),
    preamble: typeof data.preamble === 'string' ? data.preamble.trim() : '',
    commitments,
    notYet: (Array.isArray(data.notYet) ? data.notYet : []).filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()),
    date: new Date().toISOString().slice(0, 10),
  };
}

export function statusLabel(c) {
  if (c.status === 'true-today') return 'True today';
  if (c.status === 'committed') return c.by ? `Committed by ${c.by}` : 'Committed';
  return 'Not yet';
}

export const NOT_CERTIFIED = (name) =>
  `These are ${name}'s own commitments. They are not certified or endorsed by Rebuild.`;

/** The letter for people. */
export function covenantToMarkdown(c) {
  let md = `# The ${c.platformName} covenant\n\n`;
  md += `*Written with the five promises of the [Rebuild Covenant](${COVENANT_SOURCE.url}), from the Social Design Principles group at Rebuild · version 1 · ${c.date}*  \n`;
  md += `*${NOT_CERTIFIED(c.platformName)}*\n\n`;
  if (c.preamble) md += `## Who we serve\n\n${c.preamble}\n\n`;
  if (c.commitments.length) {
    md += `## Our commitments\n\n`;
    c.commitments.forEach((x, i) => {
      md += `### ${i + 1}. ${x.title}\n\n${x.statement}\n\n`;
      if (x.check) md += `**How to check:** ${x.check}  \n`;
      md += `**Status:** ${statusLabel(x)}\n\n`;
    });
  }
  if (c.notYet.length) md += `## What we don't promise yet\n\n${c.notYet.map(s => `- ${s}`).join('\n')}\n\n`;
  md += `---\n\nA machine-readable version of this covenant, for AI agents, is published as covenant.json.\n`;
  return md;
}

/** The same covenant for agents. */
export function covenantToJson(c) {
  return {
    type: 'platform-covenant',
    version: 1,
    date: c.date,
    platform: { name: c.platformName, ...(c.platformUrl ? { url: c.platformUrl } : {}) },
    writtenWith: {
      name: 'The Rebuild Covenant (draft)',
      by: 'Social Design Principles group at Rebuild',
      publication: `${COVENANTS.publication.title} (${COVENANTS.publication.edition})`,
      url: COVENANT_SOURCE.url,
    },
    certified: false,
    note: NOT_CERTIFIED(c.platformName),
    whoWeServe: c.preamble,
    commitments: c.commitments.map(x => ({
      covenant: x.covenant,
      title: x.title,
      statement: x.statement,
      howToCheck: x.check,
      status: x.status,
      ...(x.by ? { by: x.by } : {}),
    })),
    notYet: c.notYet,
    generatedWith: 'The Social Design Tools — https://socialdesignframework.eu',
  };
}
