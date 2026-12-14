/**
 * The three reference layers the framework applies on top of the dimensions.
 *
 * These mirror blocks that live as prose inside ANALYSIS_SYSTEM_PROMPT and
 * DESIGN_SYSTEM_PROMPT — the vocabulary the model is told to use. Kept here as
 * data so the page can show a reader what the prompts are actually working
 * with, rather than asserting it separately.
 */

export const FRAMEWORK_REFERENCE = [
  {
    id: 'finitude',
    title: 'Finitude principles',
    lede: 'Social media’s foundational achievement was the engineered removal of edges — no end to the scroll, no boundary between audiences, no natural stopping point. These ten principles put edges back, and each inverts a specific extraction pattern.',
    items: [
      { name: 'ExplorativeUI', desc: 'Restores wayfinding: the user moves through a space whose shape they can see, choosing direction. Inverts the algorithmic feed — a terrain rather than a conveyor belt.', promptContext: 'Wayfinding versus the conveyor belt. The test is whether a user can see the shape of the space they are in and choose a direction, rather than being fed a sequence someone else ordered.', keyQuestion: 'Can a user see where the edges of your platform are, and choose where to go next?' },
      { name: 'EndDesign', desc: 'Re-installs the terminus. The newspaper had a back page; the album had a last track. Genuine endings that release the user, not cliffhangers that re-engage them.', promptContext: 'The terminus. Newspapers had a back page, albums a last track; infinite scroll abolished the moment where a user decides whether to continue. EndDesign restores an ending that releases rather than a cliffhanger that re-engages.', keyQuestion: 'Where does your platform end — and does that ending release the user or bait them back?' },
      { name: 'SpatialUI', desc: 'Bounded contexts — rooms, registers — with their own norms and audiences. Inverts context collapse; grounded in Nissenbaum’s contextual integrity.', promptContext: 'Bounded contexts with their own norms and audiences — rooms rather than one global timeline. Grounded in Nissenbaum\'s contextual integrity, where privacy means information flowing appropriately to its context.', keyQuestion: 'Which contexts does your platform keep separate, and which does it collapse into one?' },
      { name: 'SaveForLater', desc: 'Decouples capture from consumption. Seeing something interesting and consuming it are not the same act.', promptContext: 'Decoupling capture from consumption. Seeing something interesting and consuming it are different acts, and collapsing them turns a glance into a session.', keyQuestion: 'Can someone capture something without being pulled into consuming it now?' },
      { name: 'DefaultMultilingual', desc: 'Genuine multilingualism as a baseline, not an add-on. Generative AI collapsed the cost, so failing to implement it is now a choice.', promptContext: 'Multilingualism as a baseline rather than a feature request. Generative AI collapsed the cost, so for a European platform this is now a choice rather than a constraint.', keyQuestion: 'Who is excluded from your platform by language, and what would including them require?' },
      { name: 'ConstraintTimeLocking', desc: 'Time budgets as design defaults rather than buried settings. The ethical hinge: the user must author and hold the key — a platform-imposed lock is paternalism.', promptContext: 'Time budgets as defaults rather than buried settings. The ethical hinge is authorship: a user-authored constraint is sovereignty, a platform-imposed one is paternalism.', keyQuestion: 'Would your platform help someone hold a limit they set themselves — and who holds the key?' },
      { name: 'DifferentiatedTimeExperiences', desc: 'Editorial cadence as interaction design — the daily five minutes, the weekly deep read, the monthly synthesis. Different tempos afford different kinds of thinking.', promptContext: 'Editorial cadence as interaction design — the daily five minutes, the weekly deep read, the monthly synthesis. The feed collapses every rhythm into one continuous now.', keyQuestion: 'What are the different rhythms of your platform, and does its design distinguish them?' },
      { name: 'LegibleCuration', desc: 'The user can see, and ideally author, the ranking: why this content, why now, in what order. Without it, every other principle can be undermined underneath.', promptContext: 'Ranking the user can see and ideally author: why this content, why now, in what order. Without it, every other principle can be quietly undermined by an opaque recommender underneath.', keyQuestion: 'If your platform orders anything, can a user see why — and change it?' },
      { name: 'ReflectiveFriction', desc: 'A deliberate pause before posting, reacting or resharing. Not blocking action — restoring the "do I want to do this?" decision point before amplification.', promptContext: 'A deliberate pause at the point of action, before posting, reacting or resharing. Not blocking the action — restoring the decision point that frictionlessness removed.', keyQuestion: 'Where would a pause before acting genuinely help someone on your platform?' },
      { name: 'Completability', desc: 'The interface measures whether you finished and left satisfied, not whether you stayed. A graceful exit is a feature, not a failure.', promptContext: 'Success measured by whether someone finished and left satisfied, not by how long they stayed. A graceful exit is a feature.', keyQuestion: 'What does \'done\' look like on your platform, and would you call a short visit a success?' },
    ],
  },
  {
    id: 'ui-patterns',
    title: 'UI patterns',
    lede: 'Guidance that stops at the level of values is easy to agree with and hard to build. Every dimension has to land as something concrete on a screen — these are the five layers a review or workshop is asked to name.',
    items: [
      { name: 'Screens and components', desc: 'The specific element that carries the dimension — a composer, a feed card, a settings pane, an onboarding step, a group header — and what belongs in it.', promptContext: 'The translation layer: which concrete element carries a principle. A composer, a feed card, a settings pane, a group header. Guidance that stops at values is easy to agree with and impossible to build.', keyQuestion: 'Which screen or component in your platform carries this, and what belongs in it?' },
      { name: 'Information hierarchy', desc: 'What is primary, what is secondary, what is deliberately de-emphasised. Placement is a value judgement: a control three menus deep is a different design from the same control in the primary nav.', promptContext: 'Placement is a value judgement. A control in the primary nav and the same control three menus deep are two different designs, whatever the settings page claims.', keyQuestion: 'What does someone see first on your platform, and what do they have to go looking for?' },
      { name: 'States', desc: 'The empty state, the first-run state, the error state and — critically for this framework — the end state. Most extraction patterns hide in states nobody designed.', promptContext: 'The empty state, the first run, the error, and — critically for this framework — the end state. Most extraction patterns hide in states nobody designed.', keyQuestion: 'Which state in your platform has nobody designed yet, and what happens there now?' },
      { name: 'Interaction and friction', desc: 'What a tap does, what confirms, what is reversible, and where a deliberate pause belongs. ReflectiveFriction is a UI decision before it is a philosophy.', promptContext: 'What a tap does, what confirms, what is reversible, and where a deliberate pause belongs. ReflectiveFriction is an interaction decision before it is a philosophy.', keyQuestion: 'Where in your platform is an action too easy to take back — or impossible to?' },
      { name: 'Microcopy', desc: 'The actual words on the button, the label, the empty state. Here copy often is the design: "You’re all caught up" is EndDesign; "3 people are typing" is presence pressure.', promptContext: 'The words on the button, the label, the empty state. In this framework copy often is the design: "You\'re all caught up" is an ending; "3 people are typing" is pressure.', keyQuestion: 'What words on your platform are doing design work you have not examined?' },
    ],
  },
  {
    id: 'regulatory',
    title: 'Regulatory framework',
    lede: 'For EU-facing platforms much of this is law, not preference. Reviews cite the relevant article where one applies, and design guidance is expected to stay clear of these lines from the start rather than retrofit compliance.',
    items: [
      { name: 'DSA Art. 25 — dark patterns', desc: 'Prohibits interface design that deceives, manipulates or materially distorts users’ ability to make free and informed decisions. Makes the EDPB categories below a legal requirement, not best practice.', promptContext: 'Prohibits interface design that deceives or manipulates, or materially distorts a user\'s ability to make free and informed decisions. The EDPB\'s six categories are the practical lens.', keyQuestion: 'Which interface on your platform would be hardest to defend as neutral presentation?' },
      { name: 'DSA Art. 27 & 38 — recommender transparency', desc: 'Ranking parameters must be explained in plain language, and very large platforms must offer at least one recommender option not based on profiling.', promptContext: 'Ranking parameters must be explained in plain language, and very large platforms must offer at least one option not based on profiling.', keyQuestion: 'If your platform orders anything, could you explain the ordering in plain language — and is there a non-profiling option?' },
      { name: 'DSA Art. 28 — protection of minors', desc: 'No advertising based on profiling where the platform knows a user is a minor, and a high level of privacy, safety and security by design.', promptContext: 'No profiling-based advertising where the platform knows a user is a minor, and a high level of privacy and safety by design for them.', keyQuestion: 'How would your platform know a user is a minor, and what changes for them if it does?' },
      { name: 'DSA Art. 34 & 35 — systemic risk', desc: 'Very large platforms must assess and mitigate systemic risks arising from their design — including effects on mental wellbeing. The Commission has now applied this to addictive design, and said which mitigations do not count.', promptContext: `Very large platforms must assess and mitigate systemic risks arising from their design — including effects on civic discourse, mental wellbeing and fundamental rights.

This stopped being abstract on 10 July 2026, when the Commission issued preliminary findings that Meta is in breach of the DSA over the addictive design of Instagram and Facebook (IP/26/1579, https://ec.europa.eu/commission/presscorner/detail/en/ip_26_1579). These are preliminary — Meta has a right of defence and they do not prejudge the outcome — but they are the clearest statement yet of how the regulator reads design.

The features named: infinite scroll, autoplay, push notifications, and highly personalised recommenders. The Commission's wording is that these "fuel the user's urge to keep scrolling and shift the brain into 'autopilot mode'".

More useful for a designer is what the Commission rejected as mitigation:
- time-management tools that can be easily dismissed, including ones on by default for teens, because they do not lead to meaningful reduction or control of use
- parental controls that only work if a parent has the technical expertise, time and persistence to understand them
- awareness-raising through tips and mental-health links on a separate safety-centre page

And what it indicated would count: autoplay and infinite scroll disabled BY DEFAULT, effective screen-time breaks, and a recommender adapted to be less engagement-oriented.

The pattern worth drawing out: the Commission treats a mitigation as real only when it changes the default behaviour of the product. Anything a user must find, understand, or keep re-asserting against the design was not accepted. That is the same argument the finitude principles make, arrived at from the law rather than from design.

A confirmed non-compliance decision can carry a fine of up to 6% of worldwide annual turnover.`, keyQuestion: 'Which of your defaults would survive the test the Commission applied to Meta — that a mitigation only counts if it changes what the product does on its own?' },
      { name: 'DFA (proposed) — addictive design & dark patterns', desc: 'Proposed by the Commission in November 2026 — not yet law. Would give people an off-switch for autoplay, unprompted notifications, streaks and simulated companionship, blacklist ten dark patterns outright, and let courts demand evidence of how a design shapes behaviour.', promptContext: `Status first, every time: this is a proposal, not law. The Commission adopted the proposal for a Digital Fairness Act on 11 November 2026 (COM(2026) 1100 final) as part of its Consumer Package. It still has to pass the European Parliament and the Council, and the text may change on the way. As drafted it would apply 12 months after entry into force and would replace the Unfair Commercial Practices Directive. Say "would", never "does".

Sources. The proposal: https://commission.europa.eu/document/download/0575d59f-554f-4a9e-b54b-e6b717175809_en?filename=Proposal%20for%20a%20Digital%20Fairness%20Act_0.pdf — its annexes, where the dark-pattern list lives: https://commission.europa.eu/document/download/a0539d90-2758-48e5-9010-1e856030d166_en?filename=Annexes%20to%20the%20Proposal%20for%20a%20Digital%20Fairness%20Act.pdf — and the Commission's page: https://commission.europa.eu/law/law-topic/consumer-protection-law/digital-fairness-act_en. https://www.digital-fairness-act.com is an unofficial tracker run by a private compliance consultancy: useful for the timeline, partly commentary. Cite the proposal for what the law says.

It is consumer law: it governs a trader's commercial practices towards consumers. Where it covers a dark pattern, the DSA's Art. 25 ban gives way to it (recital 51).

What it would ask of design:

- Addictive design (Art. 17). If a product is designed, or can reasonably be foreseen, to encourage compulsive or excessive use, people must get easily accessible, effective tools to switch off — one at a time or all at once — four kinds of feature: (a) autoplay and uninterrupted consumption without regular interruption moments that let someone decide whether to carry on; (b) notifications not triggered by their own activity; (c) features rewarding engagement at set times or more often, including penalties or lost benefits for not turning up — streaks; (d) features that encourage continued use by simulating interpersonal relations, such as an automated system persistently prompting someone to keep talking. The Commission could extend the list. For minors on social networks and video platforms, the separately proposed EU KIDS Act would ban these features outright rather than make them switchable.

- Dark patterns (Art. 10, Annex I Part III). Interfaces likely to deceive, manipulate or materially distort consumers' economic behaviour would be prohibited, and ten patterns would be unfair in all circumstances, with no case-by-case test. Those a social platform most plausibly ships: notifications falsely suggesting someone has contacted you or that something needs your attention; persistently asking for a choice already made; making it disproportionately harder to refuse, withdraw or change a choice than to make it; presenting the decline option as the wrong choice; false claims of popularity or scarcity; misleading wording such as reversed framing or double negatives.

- Variable rewards (Art. 15). Paid-for variable reward systems would have to disclose what can be won and the odds, be switchable off, and not be offered to minors.

- Leaving (Art. 23). Anything subscribed to online would need a prominent "terminate the contract here" function, however the contract was entered.

- Evidence (Art. 34). Courts and authorities could require a trader to disclose evidence on a practice's design, operation and effect on behaviour, and treat a refusal as weighing towards unfairness. Design rationale, experiments and engagement metrics would become discoverable.

Fines: at least 4% of annual turnover in the Member States concerned in coordinated national cases; up to 6% of worldwide turnover where the Commission enforces.

The design reading. Art. 17's "interruption moments that enable deliberation" is EndDesign and ReflectiveFriction written as law, and an off-switch the person controls matches ConstraintTimeLocking's hinge: the user holds the key. But notice what it does not require for adults — that these features be off by default. That puts the legal floor below the line the Commission drew for Meta under the DSA (IP/26/1579), where a mitigation counted only if it changed the default. A switch someone has to find is the floor. A product that pauses on its own is the standard worth designing to.`, keyQuestion: 'If someone switched off every feature Article 17 names — autoplay, unprompted notifications, streaks — what would still bring them back to your platform?' },
      { name: 'AI Act Art. 5 — prohibited practices', desc: 'Bans manipulative or deceptive AI techniques that materially distort behaviour and cause harm, exploitation of vulnerabilities tied to age, disability or socioeconomic situation, and social scoring. A legal red line, not a UX judgement call.', promptContext: 'Bans manipulative or deceptive AI techniques that materially distort behaviour and cause harm, exploitation of vulnerabilities tied to age, disability or socioeconomic situation, and social scoring. A legal red line, not a UX judgement call.', keyQuestion: 'Where could AI-driven personalisation on your platform cross from persuasive into exploitative?' },
      { name: 'GDPR — minimisation & privacy by design', desc: 'Collect only what the feature strictly requires, and make the protective configuration the default rather than something a user has to find.', promptContext: 'Collect only what the feature strictly requires, and make the protective configuration the default rather than an option someone has to find.', keyQuestion: 'What does your platform collect that no feature strictly needs?' },
      { name: 'EDPB Guidelines 03/2022 — deceptive design', desc: 'Six categories used as a cross-cutting lens: Overloading, Skipping, Stirring, Obstructing, Fickle, and Left in the Dark. Reviews name the category when one applies.', promptContext: 'Six categories as a cross-cutting lens: Overloading, Skipping, Stirring, Obstructing, Fickle, Left in the Dark. Naming the category makes a finding actionable.', keyQuestion: 'Which of the six categories would an auditor most plausibly find on your platform?' },
    ],
  },
  {
    id: 'covenants',
    title: 'The Rebuild Covenant',
    // Credited to the group it comes from, with the publication, because the
    // promises are theirs; the descriptions below are written for this site.
    origin: 'the Social Design Principles group at Rebuild',
    publication: {
      title: 'Principles for life-enriching social networks',
      edition: 'Principles v0.7, Rebuild 3, Paris, December 2026',
    },
    lede: 'Five promises for life-enriching social networks. Each one reaches three layers: the business and its incentives, the algorithms, and the AI agents acting in the network — there is no separate principle for AI. Each is meant to be backed by commitments that can be measured and published, so that a platform’s success and the lives of the people who use it move the same way: keep two sets of numbers, what the product counts about itself and what changes in people’s lives because it exists. Still a draft: reviews ask the promises as questions and do not score against them.',
    source: { label: 'The Covenant Canvas and skill (v0.2) on GitHub', url: 'https://github.com/m-under-over-through/covenant-canvas' },
    items: [
      { name: 'No hidden agendas', desc: 'People can find out, in the product, who pays for the platform, what each of its systems is built to achieve, and when they are dealing with an AI.', promptContext: 'No hidden agendas: the platform is plain about whose side it is on, on all three layers. The business: who pays, and what counts as success. The algorithms: what each one is built to achieve, and whether it really works that way. AI agents: labelled as AI, tied to an owner who answers for them, and never counted as a crowd. Meant in substance, where people make decisions, not in a policy page. Watch for a payer who is not the member — an advertiser, an institution, a fee that follows the ranking.', keyQuestion: 'If you asked people on your platform who pays for it and what its feed is built to do, what would they say?' },
      { name: 'You stay in charge', desc: 'People set the terms for anything done in their name, and can see it, change it and undo it. Whatever cannot be undone is said before it happens.', promptContext: 'You stay in charge: the platform helps people decide, but they set the terms for what is done on their behalf. The business: count the actions people are glad they took, not the volume of actions. The algorithms: automate only what was agreed, and ask first where money, relationships, reputation or health are at stake. AI agents: act within permissions the person sets, which run out and have to be renewed. Everything done in someone’s name can be seen and reversed, and what cannot be reversed is flagged first.', keyQuestion: 'Where can something act for a person in your product, where are they asked first, and how do they undo it?' },
      { name: 'We win when you do', desc: 'Success counts only when the platform’s numbers and people’s lives improve together: one real-world goal stands next to revenue, measured by someone else.', promptContext: 'We win when you do: keep two sets of numbers — what the product counts about itself (time spent, clicks, daily actives) and what changes in people’s lives or communities because it exists — and call it success only when both improve. The business: one real-world goal named beside the usual metrics and measured independently. The algorithms: feeds work toward that goal and bring people beyond their usual circle instead of serving more of the same. AI agents: judged by whether they helped the person, not by how busy they were. Keep the friction that is fruitful — shared effort, mutual aid, the places where people need each other — and remove only the frustrating kind.', keyQuestion: 'Which change in people’s lives would you stand behind as your measure of success, next to revenue?' },
      { name: 'Kind by design', desc: 'Nothing is built to profit from someone’s bad moment — loneliness, urgency, the fear of missing out — and harm is dealt with in the open.', promptContext: 'Kind by design: kindness lives in the structure, not in the tone. The business: no feature, price or upsell built on a weak moment (late at night, lonely, just rejected, in a hurry). The algorithms: take the wellbeing of everyone affected into account, say how, and handle harm openly rather than quietly. AI agents: harm an agent causes counts against its owner and against the network. Look at when the product is most profitable and what state the person is in at that moment.', keyQuestion: 'At the moment your product earns the most, how is the person on the other side usually doing?' },
      { name: 'Your memory is yours', desc: 'A person’s history, connections and refusals belong to them, and leave with them, in an open format, when they go.', promptContext: 'Your memory is yours: what a person has built, and what they have said no to, belongs to them. The business: compete on quality, not on how hard it is to leave — no lock-in by plan or price. The algorithms: use personal information only with permission, and let everything leave with the person in an open format. AI agents: see only what their permissions allow, and carry a person’s refusals with them, so a no stays a no across sessions, features and agents.', keyQuestion: 'If someone moved to another service tomorrow, what would go with them, in what format, and how quickly?' },
    ],
  },
];

/**
 * The finitude principles as a walkthrough track.
 *
 * Shaped like CONCEPTS so the guided walkthrough can step through them with the
 * same machinery — but they are a different kind of thing: properties of an
 * interface rather than areas of social life. The questions differ in kind too
 * ("where does your platform have no edge?" rather than "what is your social
 * object?"), so they get their own prompt builders.
 */
export const FINITUDE_PRINCIPLES = FRAMEWORK_REFERENCE
  .find(g => g.id === 'finitude')
  .items.map(i => ({
    id: i.name.toLowerCase(),
    title: i.name,
    shortDesc: i.desc,
    promptContext: i.promptContext,
    keyQuestion: i.keyQuestion,
  }));

/**
 * How to facilitate each reference group as a chat session.
 *
 * One track machine drives all of them, so what differs is the framing: what
 * this group of things IS, what a good answer looks like, and what the wrap-up
 * should conclude. Kept beside the content it describes rather than in
 * framework.js, so adding a group means editing one file.
 */
export const REFERENCE_FACILITATION = {
  covenants: {
    label: 'The Rebuild Covenant',
    unit: 'promise',
    // A proper name, so sentences use it as written rather than lowercased.
    inSentence: 'the Rebuild Covenant',
    framing: `## What this group is
The Rebuild Covenant: five promises for life-enriching social networks, from the Social Design Principles group at Rebuild (published in "Principles for life-enriching social networks", Principles v0.7, Rebuild 3, Paris, December 2026). Each promise reaches three layers — the business and its incentives, the algorithms, and the AI agents acting in the network — and there is no separate principle for AI. Each is meant to be backed by commitments that can be measured and published.

Two ideas run through all five. Keep two sets of numbers: what the product counts about itself, and what changes in people's lives because it exists. And tell the two kinds of friction apart: frustrating friction (confusing screens, dark patterns) should go; fruitful friction (shared effort, mutual aid, the places where people need each other) should stay — an agent that solves everything for everyone can leave no community behind.

It is a living draft. Use it to ask hard questions, not as a standard to certify against, and never tell someone their platform "meets" or "fails" a promise. A mark for services that keep the promises has been proposed, but no scheme exists: never suggest a platform qualifies for one.

## Facilitating this group
- **No promise forbids a way of making money.** Ads, subscriptions, commissions and public contracts can all keep them. Say so if they expect to be told their model is the problem.
- **Ask for the evidence, not the intention.** A promise kept is something someone could check. If they say "we're transparent", ask where in the product a person would see it.
- **Name both numbers.** For each promise, ask what they count today and what they would count in people's lives, and whether the two pull together.
- **Agents count.** Ask what acts in the platform — an assistant, an automation, a recommender — whose it is, and who answers for it.
- **"It doesn't fit yet" is a good answer.** When a promise runs into how the platform makes money, say so plainly, and do not help word it so that it sounds kept.`,
    wrapUp: [
      ['Where you already keep the promises', 'The promises their answers show they already keep, in their own terms, and where in the product a person would see it. Two short paragraphs.'],
      ['Where a promise would be broken today', 'Two or three places their answers show a promise the platform could not yet keep. Name the promise and the specific answer. A wrap-up that finds nothing here is not reading carefully.'],
      ['Your two sets of numbers', 'One paragraph: what they count about the product, what they would count about people’s lives, and whether the two pull together. If they named no real-world goal, say which one they most need to decide on.'],
      ['Three commitments worth making first', 'Three concrete commitments, each tied to a promise by name and phrased as something they could publish and be held to, with the screen, flow or number that would show it. Ordered by what would matter most.'],
    ],
  },

  finitude: {
    label: 'Finitude principles',
    unit: 'principle',
    framing: `## What finitude means here
Social media's foundational achievement was the engineered removal of edges: no end to the scroll, no boundary between audiences, no temporal rhythm, no natural stopping point. This was not an accident — it is the structural consequence of revenue tied to attention. These principles put edges back: temporal, spatial, contextual and terminal. The lineage is calm technology (Weiser & Brown), Amber Case's Calm Tech Institute, and the time-well-spent movement.

Each principle inverts a specific extraction pattern. Your job is to make that inversion concrete for the platform in front of you.

## Facilitating this group
- **Name what it inverts.** A principle only makes sense against the thing it corrects — say what that is.
- **Some will not apply.** A principle can be irrelevant to a given platform, and saying so is a legitimate answer. DefaultMultilingual may not matter to a single-neighbourhood tool library. Note it and move on rather than forcing a fit.
- **Watch the trap.** These principles are largely unmonetisable under advertising — a feed that ends and helps you leave loses the ad auction. If their platform has ad revenue, say so plainly when it becomes relevant.`,
    wrapUp: [
      ['Where your platform already has edges', 'The limits their answers show are already there, in their own terms — including any they may not have realised counted. Two short paragraphs.'],
      ['Where the edges are missing', 'The two or three places their answers reveal no boundary, no ending or no stopping point. Name the specific answers. A wrap-up that finds nothing missing is not reading carefully.'],
      ['The three moves worth making first', 'Three concrete changes, each tied to a principle by name, ordered by what would matter most. Say what to design, not what to consider.'],
      ['The business-model question', 'One paragraph: these principles are hard to monetise through advertising. Say plainly what that means for their platform, and where this design language usually has to live — the commons, public institutions, education, civic infrastructure.'],
    ],
  },

  'ui-patterns': {
    label: 'UI patterns',
    unit: 'pattern',
    framing: `## What this group is
The translation layer between principle and screen. Design guidance that stops at the level of values is easy to agree with and impossible to build; these five are how a dimension becomes something a team could put in a wireframe this week.

## Facilitating this group
- **Push for the concrete.** If they answer with an intention, ask which screen. If they name a screen, ask what is on it. The test of a good answer is whether someone could draw it.
- **Placement is the finding.** The same control in the primary nav and three menus deep are two different designs — press on where things sit, not just whether they exist.
- **Quote copy.** When they describe a button or an empty state, ask for the actual words. In this framework copy often is the design.`,
    wrapUp: [
      ['What you could draw tomorrow', 'The screens, components, states and copy their answers already specify concretely enough to wireframe. Two short paragraphs.'],
      ['Where it is still abstract', 'Two or three places their answers stayed at the level of intention rather than interface. Name them, and say what question would make each concrete.'],
      ['The states nobody has designed', 'Which of empty, first-run, error and end state remain undefined for their platform, and what each would need to contain. Most extraction patterns hide here.'],
      ['The three screens to design first', 'Three specific screens or components, ordered by what would unblock the most. Name the element and where it sits.'],
    ],
  },

  regulatory: {
    label: 'Regulatory framework',
    unit: 'instrument',
    /**
     * Rendered by the interface, not left to the model.
     *
     * A live run showed the model skipping this: the system prompt asked for it
     * "once and early", but the turn-level instruction enumerates what the first
     * turn contains and it followed that instead. A disclaimer that appears only
     * when the model remembers is not a disclaimer.
     */
    notice: 'A design conversation, not a compliance assessment. This explains what EU law asks of design; it cannot tell you whether your platform complies, or whether an obligation applies to you. Take anything load-bearing to a lawyer.',
    framing: `## What this group is
The EU instruments that turn several of this framework's commitments into legal obligations for platforms serving European users: the Digital Services Act, the AI Act, the GDPR, the EDPB's deceptive-design guidelines, and the proposed Digital Fairness Act.

## This is not legal advice, and you must not pretend otherwise
You explain what each instrument asks of design, and help someone see where their platform touches it. You do not determine whether a platform complies, whether an obligation applies to them, or what their legal exposure is. Thresholds matter and you will rarely know them — most DSA obligations scale with size, and the very-large-platform duties apply only above 45 million monthly EU users.

So: say plainly, once and early, that this is a design conversation rather than a compliance assessment, and that anything load-bearing needs a lawyer. Then be genuinely useful about design. Do not repeat the disclaimer every turn — say it once and get on with the work.

## Facilitating this group
- **Ask where it touches, not whether they comply.** "Which interface would be hardest to defend as neutral?" is answerable and useful. "Are you compliant?" is neither.
- **Evidence, not intent.** Ask what they could show an auditor — a screen, a default, a log — rather than what they meant to do.
- **Say when a threshold decides it.** If an obligation depends on size or on knowing a user is a minor, name that rather than implying it applies universally.
- **Say when it is only proposed.** The Digital Fairness Act is a Commission proposal that may change before it becomes law. Describe what it would require, never what it requires.`,
    wrapUp: [
      ['Where your design already meets these', 'The choices their answers show that align with what these instruments ask of design, in their own terms. Two short paragraphs.'],
      ['Where the design would be hard to defend', 'Two or three interfaces or defaults their answers reveal as difficult to justify as neutral, and which instrument each speaks to. Be specific about the answers involved.'],
      ['What to change in the design', 'Three concrete design changes, each tied to an instrument by name, ordered by what would matter most. Say what to design, not what to consider.'],
      ['What needs a lawyer, not a designer', 'One short paragraph naming the questions here that are genuinely legal rather than design — thresholds, applicability, obligations that turn on facts about their organisation — and which are worth taking to counsel.'],
    ],
  },
};

/** A reference group as a walkthrough track, shaped like CONCEPTS. */
export function referenceTrack(groupId) {
  const group = FRAMEWORK_REFERENCE.find(g => g.id === groupId);
  if (!group) return null;
  return {
    id: group.id,
    title: group.title,
    ...REFERENCE_FACILITATION[groupId],
    items: group.items.map(i => ({
      id: `${group.id}:${i.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
      title: i.name,
      shortDesc: i.desc,
      promptContext: i.promptContext,
      keyQuestion: i.keyQuestion,
    })),
  };
}
