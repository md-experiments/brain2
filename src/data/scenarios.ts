import type { Scenario } from './types'

/**
 * Scripted experiences. Times are in seconds of presentation time.
 * `why` explains each moment; `variants` / `only` show how different
 * profiles experience the same situation.
 */
export const SCENARIOS: Scenario[] = [
  // ─────────────────────────────────────────────────────────────────────
  {
    id: 'conversation',
    title: 'A difficult conversation',
    blurb: 'Meeting a close friend, Sam, who has something hard to say.',
    duration: 74,
    events: [
      {
        id: 'c1', t: 1, kind: 'see',
        text: 'A busy café. Sam is already at a table by the window.',
        why: 'Scene areas (PPA, retrosplenial cortex) recognise the place while the ventral stream picks out objects and people.',
      },
      {
        id: 'c2', t: 4.5, kind: 'face', tags: ['social', 'sensory-detail'],
        text: 'Sam looks up — a small smile, but their eyes look tired.',
        why: 'The fusiform face area recognises Sam; the posterior STS reads the mixed expression; the amygdala responds to its ambiguity.',
        variants: {
          sensitive: { text: 'Sam looks up and smiles — but you notice the smile doesn\'t reach their eyes, and their shoulders are tight.' },
        },
      },
      {
        id: 'c3', t: 8, kind: 'hear', speaker: 'Sam', tags: ['social', 'uncertainty'],
        text: '“Hey. Thanks for coming — there\'s something I wanted to talk about.”',
        why: 'Speech flows from auditory cortex to voice areas (who, what tone) and the left-hemisphere language network (what it means).',
      },
      {
        id: 'c4', t: 11.5, kind: 'mentalize', tags: ['social', 'uncertainty'],
        text: 'What is this about? They sound serious.',
        why: 'Inferring the intention behind ambiguous words recruits the theory-of-mind network: temporoparietal junction and dorsomedial PFC.',
        variants: {
          anxious: { text: 'Something\'s wrong. Did I do something?' },
          regulator: { text: 'Sounds serious. Let\'s hear what it is.' },
        },
      },
      {
        id: 'c5', t: 14.5, kind: 'emotion', tags: ['uncertainty'],
        emotion: { label: 'anxiety', valence: -0.4, arousal: 0.45 },
        text: 'A flicker of unease.',
        why: 'Uncertainty about a social outcome engages the salience network (anterior insula, dACC) and amygdala.',
        variants: {
          anxious: { text: 'Unease rising quickly — your mind runs ahead to what might be coming.', emotion: { label: 'anxiety', valence: -0.6, arousal: 0.75 } },
          regulator: { text: 'Mild tension, mostly curiosity.', emotion: { label: 'anxiety', valence: -0.2, arousal: 0.25 } },
        },
      },
      {
        id: 'c6', t: 18, kind: 'hear', speaker: 'Sam', tags: ['social', 'self', 'criticism', 'negative'],
        text: '“When my dad was in hospital last month… I didn\'t hear from you for weeks.”',
        why: 'Beyond decoding the words, voice areas along the superior temporal sulcus (more so on the right) pick up the hurt in Sam\'s tone; the meaning ("you weren\'t there") is self-relevant, engaging medial prefrontal cortex.',
        refs: ['belin2000', 'northoff2006'],
        add: [{ r: 'voice', p: 'voice', a: 0.2, d: 0.3 }],
      },
      {
        id: 'c7', t: 22, kind: 'emotion', tags: ['self', 'negative'],
        emotion: { label: 'guilt', valence: -0.7, arousal: 0.7 },
        text: 'A hot rush of guilt.',
        why: 'Guilt combines several processes at once: the insula registers the bodily rush, the subgenual cingulate tracks self-blame, dorsomedial PFC evaluates how you look to Sam, and the temporoparietal junction represents what Sam went through.',
        refs: ['bastin2016', 'zahn2009', 'takahashi2004'],
        variants: {
          sensitive: { text: 'A hot rush of guilt — and you can feel how hurt Sam was.' },
          regulator: { emotion: { label: 'guilt', valence: -0.5, arousal: 0.45 } },
        },
      },
      {
        id: 'c8', t: 25.5, kind: 'body',
        text: 'Face feels warm; stomach tightens.',
        why: 'The hypothalamus and brainstem change blood flow and gut activity; the posterior insula registers these signals and the anterior insula turns them into a felt state.',
      },
      {
        id: 'c9', t: 29, kind: 'memory', tags: ['self', 'negative'],
        emotion: { label: 'guilt', valence: -0.4, arousal: 0.4 },
        text: 'Remembering that week: the deadline, the unread messages from Sam piling up.',
        why: 'The hippocampus reconstructs the episode; precuneus and visual cortex re-create details; vmPFC weighs what it means for you.',
      },
      {
        id: 'c10', t: 33, kind: 'thought', tags: ['self', 'negative'],
        text: '“I knew something was going on. I should have called.”',
        why: 'Verbal thought re-uses speech-production areas (inner speech) together with the self-referential default network.',
        variants: {
          anxious: { text: '“They must think I\'m a terrible friend. Maybe everyone does.”' },
          ruminative: { text: '“This always happens. I always let people down.”' },
          regulator: { text: '“I did drop the ball. I can own that and still make it right.”', tags: ['self'] },
          sensitive: { text: '“I can hear how alone they felt. I hate that I added to it.”' },
        },
      },
      {
        id: 'c11r', t: 36, kind: 'thought', tags: ['self', 'negative'], only: ['ruminative'],
        text: '“Why do I always do this? What is wrong with me?”',
        why: 'Repetitive, self-focused "why" questions are linked to the subgenual cingulate working closely with the default network.',
        refs: ['hamilton2015'],
        add: [{ r: 'sgacc', p: 'lowMood', a: 0.45, d: 0.3 }],
      },
      {
        id: 'c11a', t: 36, kind: 'body', tags: ['threat'], only: ['anxious'],
        text: 'Heart pounding; an urge to defend yourself or leave.',
        why: 'A strong threat response: amygdala and hypothalamus drive sympathetic arousal and defensive action tendencies.',
        emotion: { label: 'fear', valence: -0.6, arousal: 0.8 },
      },
      {
        id: 'c12', t: 39, kind: 'regulate',
        text: 'Breathe. Sam isn\'t attacking — they\'re telling you they were hurt.',
        why: 'Reappraisal recruits dorsolateral and ventrolateral PFC; across studies, the most reliable downstream effect is a smaller amygdala response.',
        variants: {
          anxious: { text: 'Trying to calm down — it\'s hard to think straight.' },
          ruminative: { text: 'Trying to focus on Sam, but the thought keeps looping back.' },
          regulator: { intensity: 1.2 },
        },
      },
      {
        id: 'c13', t: 42.5, kind: 'mentalize', tags: ['social'],
        emotion: { label: 'empathy', valence: -0.2, arousal: 0.45 },
        text: 'They\'re not angry — they felt alone when it mattered.',
        why: 'Taking Sam\'s perspective (TPJ, dmPFC) plus sharing their feeling (anterior insula, mid-cingulate) — empathy has both a cognitive and an affective side.',
      },
      {
        id: 'c14', t: 46, kind: 'decide',
        text: 'Don\'t make excuses. Apologise first.',
        why: 'dlPFC holds the goal; vmPFC weighs the social value of the options.',
      },
      {
        id: 'c15', t: 49, kind: 'speak', speaker: 'You', tags: ['social'],
        text: '“You\'re right. I wasn\'t there, and I\'m really sorry. How is your dad now?”',
        why: "Broca's area builds the sentence, SMA and ventral motor cortex drive articulation, the cerebellum keeps it fluent; auditory cortex monitors your own voice.",
        variants: {
          anxious: { text: '“I\'m sorry — I\'ve just been so overwhelmed, I… I\'m sorry.”' },
        },
      },
      {
        id: 'c16', t: 54, kind: 'hear', speaker: 'Sam', tags: ['social', 'positive'],
        text: '“He\'s okay now. Thank you for saying that — it means a lot.”',
      },
      {
        id: 'c17', t: 57.5, kind: 'face', tags: ['social'],
        text: 'Sam\'s shoulders drop; their smile is real this time.',
      },
      {
        id: 'c18', t: 60.5, kind: 'emotion',
        emotion: { label: 'relief', valence: 0.6, arousal: 0.35 },
        text: 'Relief. The tension drains away.',
        why: 'vmPFC signals safety and the pregenual cingulate helps damp the alarm, while amygdala, locus coeruleus and hypothalamus activity subside. Relief also engages the nucleus accumbens, like other rewards.',
        refs: ['leknes2011', 'etkin2011'],
        variants: {
          anxious: { text: 'Relief — though part of you is still replaying what you said.', add: [{ r: 'amygdala', p: 'threat', a: 0.3, hold: 3 }] },
        },
      },
      {
        id: 'c19', t: 64, kind: 'emotion', tags: ['social'],
        emotion: { label: 'warmth', valence: 0.8, arousal: 0.4 },
        text: 'Warmth — the friendship feels closer, not further apart.',
        why: 'Social warmth engages the ventral striatum, as other rewards do, and the middle insula, which also responds to physical warmth; vmPFC adds its general valuation signal.',
        refs: ['inagaki2013', 'bartra2013'],
      },
      {
        id: 'c20', t: 68, kind: 'memory', replaceTemplate: true,
        text: 'This conversation is being stored — and its emotional charge will make it easier to remember.',
        why: 'Emotional arousal lets the amygdala strengthen hippocampal memory consolidation.',
        refs: ['mcgaugh2004'],
        add: [
          { r: 'hippocampus', p: 'encoding', a: 0.75 },
          { r: 'mtl', p: 'contextEncoding', a: 0.5, d: 0.1 },
          { r: 'amygdala', p: 'memoryBoost', a: 0.45, d: 0.2 },
        ],
      },
      {
        id: 'c21r', t: 71, kind: 'memory', tags: ['self', 'negative'], only: ['ruminative'],
        emotion: { label: 'guilt', valence: -0.5, arousal: 0.45 },
        text: 'Later, on the way home: replaying the moment of guilt, not the reconciliation.',
        why: 'Rumination biases recall toward the negative parts of an experience.',
        refs: ['disner2011'],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────
  {
    id: 'commute',
    title: 'Reading the news on the train',
    blurb: 'A morning commute: an article, a wandering mind, and your name across the platform.',
    duration: 62,
    events: [
      {
        id: 'n1', t: 1, kind: 'sound', intensity: 0.6,
        text: 'Train doors close; the carriage hums.',
        why: 'Familiar, predictable sounds still reach auditory cortex, but responses shrink as the brain habituates.',
      },
      {
        id: 'n2', t: 3.5, kind: 'see',
        text: 'Phone screen: a news app, headlines and photos.',
      },
      {
        id: 'n3', t: 6, kind: 'read',
        text: 'Heatwave breaks records across southern Europe',
        why: 'V1 → visual word form area (~170 ms) → left temporal and parietal areas for meaning. Default-mode regions quieten while you focus.',
      },
      {
        id: 'n4', t: 10, kind: 'read',
        text: 'Temperatures reached 46 °C in Seville on Tuesday, forcing schools to close early…',
        add: [{ r: 'ips', p: 'spatialAttention', a: 0.2, d: 0.6 }],
      },
      {
        id: 'n5', t: 14, kind: 'memory',
        emotion: { label: 'nostalgia', valence: 0.5, arousal: 0.3 },
        text: 'Seville, three summers ago: orange trees, the white heat at midday.',
        why: 'A word ("Seville") cues an autobiographical memory: hippocampal reconstruction plus vivid imagery from precuneus and visual cortex.',
      },
      {
        id: 'n6', t: 18, kind: 'thought', tags: ['self'],
        text: 'The mind wanders: could we go back next spring?',
        why: 'Mind-wandering engages the default network, often with executive regions; imagining the future re-uses the hippocampal memory system.',
        refs: ['christoff2009', 'schacter2007'],
        add: [{ r: 'hippocampus', p: 'simulation', a: 0.4, d: 0.3 }, { r: 'precuneus', p: 'imagery', a: 0.3, d: 0.4 }],
      },
      {
        id: 'n7', t: 22, kind: 'attention', intensity: 0.7,
        text: 'Back to the page — you lost your place.',
        why: 'The salience network switches the brain from internal thought (default network) back to external attention.',
      },
      {
        id: 'n8', t: 24.5, kind: 'face', tags: ['social', 'negative'],
        text: 'A photo: a firefighter, exhausted, soot on their face.',
        why: 'Face and expression areas, plus the amygdala responding to visible distress.',
      },
      {
        id: 'n9', t: 28, kind: 'emotion', tags: ['social'],
        emotion: { label: 'empathy', valence: -0.4, arousal: 0.45 },
        text: 'A pang of concern for the people affected.',
        why: 'Empathy for others\' distress engages the anterior insula and mid-cingulate — overlapping with regions active in your own discomfort.',
        variants: {
          sensitive: { text: 'A strong pang of concern — the image stays with you.', intensity: 1.2 },
        },
      },
      {
        id: 'n10', t: 32, kind: 'smell', emotion: { label: 'joy', valence: 0.5, arousal: 0.25 },
        text: 'Someone nearby opens a coffee.',
      },
      {
        id: 'n11', t: 35, kind: 'reward',
        text: 'Craving: you want one too.',
        why: 'Anticipating a reward activates the ventral striatum — "wanting" before any "liking".',
      },
      {
        id: 'n12', t: 38.5, kind: 'hear', speaker: 'Announcement',
        text: '“The next station is Central.”',
      },
      {
        id: 'n13', t: 41.5, kind: 'attention', tags: ['self'],
        text: 'Your stop. Look up, find the door.',
        why: 'Goal-relevant information captures attention via the salience network.',
      },
      {
        id: 'n14', t: 44, kind: 'move',
        text: 'Stand, grab the rail, step onto the platform.',
        why: 'SMA prepares the action, basal ganglia initiate it, motor cortex executes it, and the cerebellum keeps your balance on a moving train.',
      },
      {
        id: 'n15', t: 48, kind: 'see', tags: ['sensory-detail'],
        text: 'A crowded platform; signs to the exit.',
        add: [{ r: 'hippocampus', p: 'navigation', a: 0.3, d: 0.4 }],
        why: 'Navigating a familiar station draws on scene areas and the hippocampal spatial map.',
      },
      {
        id: 'n16', t: 52, kind: 'hear', speaker: 'Someone', tags: ['self', 'novel', 'social'],
        text: '“Alex!” — your name, from across the platform.',
        why: 'Your own name is unusually salient: in classic experiments about a third of people noticed it in a conversation they were told to ignore (the "cocktail-party" effect). Being called by name engages medial prefrontal (paracingulate) and temporal-pole regions involved in thinking about other people\'s intentions.',
        refs: ['moray1959', 'conway2001', 'kampe2003'],
        add: [{ r: 'dmpfc', p: 'selfRelevance', a: 0.25, d: 0.2 }],
      },
      {
        id: 'n17', t: 55.5, kind: 'face', tags: ['social'],
        emotion: { label: 'joy', valence: 0.6, arousal: 0.45 },
        text: 'It\'s Priya, a colleague, waving.',
        why: 'Recognition (fusiform face area) retrieves who she is (anterior temporal lobe); seeing a friendly face is mildly rewarding.',
      },
      {
        id: 'n18', t: 58.5, kind: 'speak', speaker: 'You', tags: ['social'],
        text: '“Morning! Same train again.”',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────
  {
    id: 'walk',
    title: 'A smell that brings back a memory',
    blurb: 'An evening walk in the park — and a scent from childhood.',
    duration: 58,
    events: [
      {
        id: 'w1', t: 1, kind: 'see', tags: ['sensory-detail'],
        text: 'Late-afternoon light in the park; long shadows across the grass.',
      },
      {
        id: 'w2', t: 4, kind: 'sound',
        text: 'Birdsong, and distant traffic.',
      },
      {
        id: 'w3', t: 7, kind: 'move', intensity: 0.55,
        text: 'Walking at an easy pace.',
        why: 'Steady walking is largely automatic: much of the rhythm is thought to come from spinal and brainstem circuits, while cortex and cerebellum make adjustments.',
      },
      {
        id: 'w4', t: 10, kind: 'smell',
        emotion: { label: 'joy', valence: 0.4, arousal: 0.3 },
        text: 'The smell of freshly cut grass.',
        why: 'Smell is the only sense that reaches cortex without a thalamic relay — it projects straight to piriform cortex, the amygdala and entorhinal cortex.',
      },
      {
        id: 'w5', t: 13.5, kind: 'memory',
        emotion: { label: 'nostalgia', valence: 0.6, arousal: 0.5 },
        text: 'Suddenly: summer at your grandmother\'s house, aged nine — the lawnmower, lemonade on the steps.',
        why: 'Odour-evoked memories tend to feel more emotional than memories cued by pictures, and recalling them engages the amygdala more (in a small imaging study).',
        refs: ['herz2004'],
        add: [{ r: 'amygdala', p: 'relevance', a: 0.35, d: 0.2 }],
      },
      {
        id: 'w6', t: 17.5, kind: 'memory',
        text: 'Her voice, calling you in for dinner.',
        why: 'Vividly recalling a sound partly reactivates the auditory association areas that processed it originally.',
        refs: ['wheeler2000'],
        add: [{ r: 'voice', p: 'reinstatement', a: 0.35, d: 0.4 }, { r: 'belt', p: 'reinstatement', a: 0.3, d: 0.4 }],
      },
      {
        id: 'w7', t: 21.5, kind: 'emotion',
        emotion: { label: 'nostalgia', valence: 0.2, arousal: 0.5 },
        text: 'Warmth, with an ache — she died some years ago.',
        why: 'Nostalgia blends reward-related valuation with a note of loss; it is one experience made of several processes, not a single "nostalgia region".',
        add: [{ r: 'sgacc', p: 'lowMood', a: 0.3, d: 0.3 }],
        variants: {
          ruminative: { text: 'The warmth turns to an ache that lingers — you keep thinking of everything you didn\'t say to her.', emotion: { label: 'sadness', valence: -0.5, arousal: 0.45 }, tags: ['negative'] },
          sensitive: { text: 'Warmth, with a deep ache — the memory feels almost physical.', intensity: 1.2 },
        },
      },
      {
        id: 'w8', t: 25.5, kind: 'thought', tags: ['self'],
        text: 'I should call Mum this weekend.',
        why: 'Imagining a future event re-uses much of the network that supports remembering.',
        refs: ['schacter2007'],
        add: [{ r: 'hippocampus', p: 'simulation', a: 0.3, d: 0.3 }],
      },
      {
        id: 'w9', t: 29, kind: 'sound', tags: ['novel', 'threat'],
        text: 'A dog barks sharply right behind you.',
        why: 'A sudden loud sound triggers a brainstem startle reflex before you know what it is; the locus coeruleus and amygdala raise arousal and attention.',
      },
      {
        id: 'w10', t: 29.6, kind: 'emotion', tags: ['threat'],
        emotion: { label: 'surprise', valence: -0.2, arousal: 0.85 },
        text: 'Startle — heart jumps.',
        variants: {
          anxious: { emotion: { label: 'fear', valence: -0.6, arousal: 0.9 }, text: 'Startle — a jolt of fear.' },
        },
      },
      {
        id: 'w11', t: 30.5, kind: 'attention',
        text: 'You turn toward the sound.',
      },
      {
        id: 'w12', t: 33, kind: 'see',
        text: 'Just a small dog on a lead; its owner waves an apology.',
        add: [{ r: 'mt', p: 'motion', a: 0.4, d: 0.1 }],
        why: 'Once the source is identified as harmless, prefrontal signals help settle the alarm.',
      },
      {
        id: 'w13', t: 36, kind: 'emotion',
        emotion: { label: 'relief', valence: 0.5, arousal: 0.3 },
        text: 'Heart rate settles.',
        variants: {
          anxious: { text: 'Heart rate is slow to settle.', add: [{ r: 'amygdala', p: 'threat', a: 0.3, hold: 3 }, { r: 'hypothalamus', p: 'autonomic', a: 0.3, hold: 3 }] },
        },
      },
      {
        id: 'w14', t: 40, kind: 'face', tags: ['social'],
        text: 'The owner smiles apologetically.',
      },
      {
        id: 'w15', t: 42.5, kind: 'hear', speaker: 'Dog owner', tags: ['social'],
        text: '“Sorry! She\'s friendly — just excited.”',
      },
      {
        id: 'w16', t: 46, kind: 'speak', speaker: 'You', tags: ['social'],
        text: '“No problem — she\'s lovely.”',
      },
      {
        id: 'w17', t: 50, kind: 'touch',
        text: 'The dog brushes past your bare forearm; soft fur.',
        emotion: { label: 'warmth', valence: 0.7, arousal: 0.3 },
        why: 'Gentle stroking of hairy skin reaches somatosensory cortex and, via slow C-tactile nerve fibres, the posterior insula, which is linked to its pleasant, emotional quality.',
        refs: ['olausson2002'],
        add: [{ r: 'pins', p: 'affectiveTouch', a: 0.4, d: 0.15 }],
      },
      {
        id: 'w18', t: 53.5, kind: 'emotion',
        emotion: { label: 'calm', valence: 0.5, arousal: 0.15 },
        text: 'Calm again. The walk continues.',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────
  {
    id: 'nearmiss',
    title: 'A near miss on the bike',
    blurb: 'Cycling home when a car door swings open.',
    duration: 48,
    events: [
      {
        id: 'b1', t: 1, kind: 'move', intensity: 0.65,
        text: 'Cycling home along a busy road.',
      },
      {
        id: 'b2', t: 3.5, kind: 'see',
        text: 'Traffic ahead; a row of parked cars on the right.',
        add: [{ r: 'mt', p: 'motion', a: 0.35, d: 0.1 }],
      },
      {
        id: 'b3', t: 7, kind: 'see', tags: ['threat', 'novel'],
        text: 'A car door swings open right in front of you.',
        why: 'Motion area MT detects the sudden movement and the amygdala flags the threat. Intracranial recordings show amygdala responses to fearful faces from ~74 ms; how fast it responds to other threats, and whether a subcortical shortcut is involved, is less clear.',
        refs: ['mendezbertolo2016', 'pessoa2010'],
        add: [{ r: 'mt', p: 'motion', a: 0.6, d: 0 }],
      },
      {
        id: 'b4', t: 7.5, kind: 'emotion', tags: ['threat'],
        emotion: { label: 'fear', valence: -0.8, arousal: 1 },
        text: 'Fear — before you\'ve consciously thought anything.',
        why: 'Several processes fire together: the amygdala detects threat, the locus coeruleus floods cortex with noradrenaline, the hypothalamus and PAG launch the body\'s defence response, and the insula registers the bodily changes that are felt as fear.',
      },
      {
        id: 'b5', t: 8, kind: 'move',
        text: 'Swerve and brake hard.',
        why: 'An emergency action: basal ganglia release the movement, motor cortex executes, and the cerebellum corrects balance in real time.',
        intensity: 1.15,
      },
      {
        id: 'b6', t: 10, kind: 'hear', speaker: 'Driver', tags: ['social'],
        text: '“Sorry! I didn\'t see you!”',
      },
      {
        id: 'b7', t: 12.5, kind: 'body', tags: ['threat'],
        text: 'Heart pounding, hands shaking, breathing fast.',
        why: 'The sympathetic nervous system releases adrenaline and noradrenaline; the hypothalamus starts the slower cortisol response. The insula registers the racing body.',
      },
      {
        id: 'b8', t: 15.5, kind: 'emotion',
        emotion: { label: 'anger', valence: -0.6, arousal: 0.75 },
        text: 'A flash of anger at the driver.',
        why: 'Anger is a pattern, not a place: amygdala (relevance), lateral OFC (the violated expectation), insula (the felt heat), cingulate (alarm) and hypothalamus (arousal) all contribute different parts.',
        refs: ['murphy2003', 'zahn2009', 'lindquist2012'],
        variants: {
          regulator: { emotion: { label: 'anger', valence: -0.4, arousal: 0.45 }, text: 'A brief flash of anger.' },
        },
      },
      {
        id: 'b9', t: 19, kind: 'regulate',
        text: '“I\'m okay. It was a mistake, not an attack.”',
        variants: {
          anxious: { text: 'Trying to calm down, but you keep imagining what could have happened.' },
          regulator: { intensity: 1.25 },
        },
      },
      {
        id: 'b10', t: 22.5, kind: 'thought', tags: ['negative'],
        emotion: { label: 'anxiety', valence: -0.5, arousal: 0.55 },
        text: '“If I\'d been half a second faster…”',
        why: 'Imagining what could have happened (counterfactual thinking) re-uses memory and simulation systems: hippocampus and the default network.',
        refs: ['schacter2007'],
        add: [{ r: 'hippocampus', p: 'simulation', a: 0.45, d: 0.3 }, { r: 'precuneus', p: 'imagery', a: 0.35, d: 0.4 }],
        variants: {
          regulator: { intensity: 0.6, text: '“That was close. Glad I was paying attention.”', emotion: { label: 'relief', valence: 0.3, arousal: 0.3 } },
        },
      },
      {
        id: 'b10r', t: 25, kind: 'thought', tags: ['negative'], only: ['ruminative', 'anxious'],
        emotion: { label: 'anxiety', valence: -0.6, arousal: 0.6 },
        text: 'The image of the door replays again… and again.',
        add: [{ r: 'precuneus', p: 'imagery', a: 0.45 }, { r: 'loc', p: 'reinstatement', a: 0.25, d: 0.2 }],
      },
      {
        id: 'b11', t: 27.5, kind: 'emotion',
        emotion: { label: 'relief', valence: 0.6, arousal: 0.4 },
        text: 'Relief — unhurt.',
      },
      {
        id: 'b12', t: 31, kind: 'decide',
        text: 'Take the quieter side street from now on.',
        why: 'Updating future choices after a bad outcome: vmPFC/OFC re-value the route, dlPFC holds the new plan.',
      },
      {
        id: 'b13', t: 34.5, kind: 'memory', replaceTemplate: true,
        text: 'This spot will be remembered for a long time.',
        why: 'Arousal hormones and amygdala activity strengthen hippocampal consolidation — one reason frightening moments are remembered so well.',
        refs: ['mcgaugh2004'],
        add: [
          { r: 'hippocampus', p: 'encoding', a: 0.8 },
          { r: 'amygdala', p: 'memoryBoost', a: 0.5, d: 0.1 },
          { r: 'mtl', p: 'contextEncoding', a: 0.45, d: 0.1 },
          { r: 'rsc', p: 'whereItHappened', a: 0.35, d: 0.2 },
        ],
      },
      {
        id: 'b14a', t: 38, kind: 'body', only: ['anxious'],
        text: 'Twenty minutes later, still jittery.',
        why: 'Worry keeps stress-related physiology elevated after the event itself; this is modelled as slower settling in high trait anxiety.',
        refs: ['brosschot2006'],
      },
      {
        id: 'b15', t: 41, kind: 'move', replaceTemplate: true, tags: ['social'],
        text: 'Texting a friend: “Nearly got doored. I\'m fine!”',
        why: 'Typing combines language production (Broca\'s area) with fine hand control (motor cortex, cerebellum) and reading back what you wrote.',
        add: [
          { r: 'broca', p: 'sentenceBuilding', a: 0.6 },
          { r: 'm1', p: 'movementCommand', a: 0.55, d: 0.2 },
          { r: 'sma', p: 'sequencing', a: 0.45, d: 0.1 },
          { r: 'cerebellum', p: 'fineTuning', a: 0.45, d: 0.25 },
          { r: 'vwfa', p: 'lettersToWords', a: 0.35, d: 0.4 },
        ],
      },
      {
        id: 'b16', t: 44.5, kind: 'emotion', tags: ['social'],
        emotion: { label: 'warmth', valence: 0.7, arousal: 0.35 },
        text: 'A reply: “Glad you\'re OK!!” — a small lift.',
        add: [{ r: 'vwfa', p: 'lettersToWords', a: 0.4 }],
      },
    ],
  },
]

export const SCENARIO_BY_ID: Record<string, Scenario> = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]))
