import type { Activation, EmotionLabel, EventKind, EventTag } from './types'

/**
 * Activation templates.
 *
 * Each event kind recruits a characteristic set of regions. Delays (`d`)
 * preserve the *order* of the processing cascade reported in the literature
 * (sensory → association → limbic/prefrontal), stretched to be visible:
 * real cortical latencies are tens to hundreds of milliseconds.
 *
 * Negative amplitudes suppress ongoing activity (e.g. the default-mode
 * network quietening during demanding external tasks, or reappraisal
 * dampening the amygdala).
 */

export type Category =
  | 'visual' | 'auditory' | 'language' | 'thought' | 'social' | 'memory'
  | 'emotionNeg' | 'emotionPos' | 'body' | 'control' | 'motor'

export const CATEGORY: Record<Category, { label: string; color: string }> = {
  visual: { label: 'Vision', color: '#7c9cff' },
  auditory: { label: 'Hearing', color: '#36c5b0' },
  language: { label: 'Language', color: '#a585ff' },
  thought: { label: 'Thought', color: '#c9b3ff' },
  social: { label: 'Social', color: '#f08bbd' },
  memory: { label: 'Memory', color: '#e8b04a' },
  emotionNeg: { label: 'Emotion (−)', color: '#f06a5a' },
  emotionPos: { label: 'Emotion (+)', color: '#5ccf8f' },
  body: { label: 'Body', color: '#f2994a' },
  control: { label: 'Control', color: '#6cc4f5' },
  motor: { label: 'Action', color: '#b9cf5e' },
}

export interface KindInfo {
  label: string
  /** Verb-ish label for the log ("Heard", "Said", ...). */
  verb: string
  category: Category
  template: Activation[]
  /** Generic explanation shown when an event has no specific `why`. */
  about: string
  refs: string[]
}

const DMN_QUIET: Activation[] = [
  { r: 'pcc', p: 'dmnQuiet', a: -0.45, d: 0.2, hold: 1.2 },
  { r: 'precuneus', p: 'dmnQuiet', a: -0.35, d: 0.2, hold: 1.2 },
  { r: 'vmpfc', p: 'dmnQuiet', a: -0.25, d: 0.3, hold: 1.2 },
]

export const KINDS: Record<EventKind, KindInfo> = {
  hear: {
    label: 'Speech heard',
    verb: 'Heard',
    category: 'auditory',
    about: 'Sound reaches primary auditory cortex via the thalamus, voice-selective areas along the superior temporal sulcus pick out the speaker and tone, and the left-lateralised language network maps sounds onto words and meaning.',
    refs: ['hickok2007', 'belin2000', 'price2012'],
    template: [
      { r: 'thalamus', p: 'relay', a: 0.35, d: 0, hold: 0.5 },
      { r: 'a1', p: 'soundFeatures', a: 0.9, d: 0.05 },
      { r: 'belt', p: 'soundPatterns', a: 0.8, d: 0.15 },
      { r: 'voice', p: 'voice', a: 0.7, d: 0.2 },
      { r: 'wernicke', p: 'speechToWords', a: 0.75, d: 0.35 },
      { r: 'atl', p: 'meaning', a: 0.45, d: 0.5 },
      { r: 'broca', p: 'syntax', a: 0.35, d: 0.55 },
      { r: 'angular', p: 'integration', a: 0.3, d: 0.65 },
    ],
  },
  speak: {
    label: 'Speaking',
    verb: 'Said',
    category: 'language',
    about: "Speaking runs from message planning (prefrontal) through word and sentence assembly (Broca's area) to articulation (SMA, ventral motor cortex, basal ganglia, cerebellum). Auditory cortex monitors your own voice, though its response is partly suppressed.",
    refs: ['price2012', 'nachev2008', 'hickok2007'],
    template: [
      { r: 'dlpfc', p: 'messagePlanning', a: 0.3, d: 0 },
      { r: 'broca', p: 'sentenceBuilding', a: 0.8, d: 0.1 },
      { r: 'sma', p: 'sequencing', a: 0.65, d: 0.15 },
      { r: 'm1face', p: 'articulation', a: 0.85, d: 0.3 },
      { r: 'striatum', p: 'actionSelection', a: 0.4, d: 0.3 },
      { r: 'cerebellum', p: 'fineTuning', a: 0.55, d: 0.35 },
      { r: 'thalamus', p: 'motorRelay', a: 0.3, d: 0.3 },
      { r: 'a1', p: 'selfMonitoring', a: 0.45, d: 0.5 },
      { r: 'belt', p: 'selfMonitoring', a: 0.45, d: 0.5 },
      { r: 'wernicke', p: 'selfMonitoring', a: 0.35, d: 0.5 },
    ],
  },
  read: {
    label: 'Reading',
    verb: 'Read',
    category: 'language',
    about: 'Each fixation sends the text through V1 to the visual word form area (~170 ms), then on to left temporal and parietal language areas for meaning. The frontal eye fields drive ~4 saccades per second. The default-mode network quietens while attention is on the page.',
    refs: ['dehaene2011', 'cohen2000', 'price2012', 'corbetta2002'],
    template: [
      { r: 'v1', p: 'edges', a: 0.8, d: 0 },
      { r: 'v2', p: 'contours', a: 0.7, d: 0.05 },
      { r: 'fef', p: 'eyeMovements', a: 0.5, d: 0, hold: 2 },
      { r: 'ips', p: 'spatialAttention', a: 0.3, d: 0.1 },
      { r: 'vwfa', p: 'lettersToWords', a: 0.85, d: 0.2 },
      { r: 'wernicke', p: 'phonology', a: 0.5, d: 0.4 },
      { r: 'broca', p: 'innerArticulation', a: 0.45, d: 0.45 },
      { r: 'angular', p: 'integration', a: 0.5, d: 0.5 },
      { r: 'atl', p: 'meaning', a: 0.4, d: 0.55 },
      ...DMN_QUIET.map((x) => ({ ...x, a: x.a * 0.7 })),
    ],
  },
  see: {
    label: 'Visual scene',
    verb: 'Saw',
    category: 'visual',
    about: 'Light information passes through the thalamus (LGN) to V1, then up the ventral stream for objects (LOC) and scenes (PPA), and the dorsal stream for location and motion.',
    refs: ['grillspector2004', 'epstein1998', 'vann2009'],
    template: [
      { r: 'thalamus', p: 'relay', a: 0.3, d: 0, hold: 0.5 },
      { r: 'v1', p: 'edges', a: 0.85, d: 0.03 },
      { r: 'v2', p: 'contours', a: 0.75, d: 0.08 },
      { r: 'mt', p: 'motion', a: 0.3, d: 0.1 },
      { r: 'loc', p: 'objects', a: 0.6, d: 0.18 },
      { r: 'ppa', p: 'sceneLayout', a: 0.6, d: 0.22 },
      { r: 'rsc', p: 'spatialFrame', a: 0.35, d: 0.3 },
      { r: 'ips', p: 'spatialAttention', a: 0.35, d: 0.2 },
      { r: 'fef', p: 'eyeMovements', a: 0.3, d: 0.2 },
    ],
  },
  face: {
    label: 'Face / expression',
    verb: 'Saw',
    category: 'social',
    about: "Faces engage the fusiform face area (identity), the posterior STS (expression, gaze) and the amygdala (emotional significance). Person knowledge is retrieved from the anterior temporal lobe.",
    refs: ['kanwisher1997', 'allison2000', 'whalen1998'],
    template: [
      { r: 'v1', p: 'edges', a: 0.7, d: 0 },
      { r: 'v2', p: 'contours', a: 0.6, d: 0.05 },
      { r: 'loc', p: 'objects', a: 0.35, d: 0.1 },
      { r: 'ffa', p: 'faceIdentity', a: 0.9, d: 0.17 },
      { r: 'psts', p: 'expression', a: 0.6, d: 0.22 },
      { r: 'amygdala', p: 'relevance', a: 0.35, d: 0.15 },
      { r: 'atl', p: 'personKnowledge', a: 0.3, d: 0.4 },
    ],
  },
  sound: {
    label: 'Sound',
    verb: 'Heard',
    category: 'auditory',
    about: 'Non-speech sounds are analysed by primary and surrounding auditory cortex. Sudden or unexpected sounds additionally recruit the salience network and arousal systems.',
    refs: ['zatorre2002', 'naatanen2007'],
    template: [
      { r: 'thalamus', p: 'relay', a: 0.3, d: 0, hold: 0.4 },
      { r: 'a1', p: 'soundFeatures', a: 0.9, d: 0.03 },
      { r: 'belt', p: 'soundPatterns', a: 0.65, d: 0.12 },
    ],
  },
  music: {
    label: 'Music',
    verb: 'Heard',
    category: 'auditory',
    about: 'Music engages right-weighted auditory cortex, motor timing circuits (SMA, basal ganglia, cerebellum) for rhythm, and — when it moves you — dopamine-linked reward regions.',
    refs: ['zatorre2002', 'grahn2007', 'blood2001', 'salimpoor2011'],
    template: [
      { r: 'a1', p: 'soundFeatures', a: 0.75, d: 0 },
      { r: 'belt', p: 'soundPatterns', a: 0.85, d: 0.1 },
      { r: 'sma', p: 'rhythm', a: 0.4, d: 0.3 },
      { r: 'striatum', p: 'rhythm', a: 0.35, d: 0.3 },
      { r: 'cerebellum', p: 'rhythm', a: 0.2, d: 0.3 },
      { r: 'vta', p: 'dopamine', a: 0.3, d: 0.8 },
      { r: 'nacc', p: 'savouring', a: 0.5, d: 1.0 },
      { r: 'ofc', p: 'pleasantness', a: 0.3, d: 1.0 },
      { r: 'hippocampus', p: 'association', a: 0.25, d: 1.2 },
    ],
  },
  smell: {
    label: 'Smell',
    verb: 'Smelled',
    category: 'body',
    about: 'Smell is the only sense that reaches cortex without first passing through the thalamus: the olfactory bulb projects straight to piriform cortex, the amygdala and entorhinal cortex — one reason odours trigger vivid, emotional memories.',
    refs: ['gottfried2010', 'herz2004'],
    template: [
      { r: 'olfactory', p: 'odour', a: 0.9, d: 0 },
      { r: 'amygdala', p: 'relevance', a: 0.5, d: 0.15 },
      { r: 'ofc', p: 'pleasantness', a: 0.6, d: 0.3 },
      { r: 'ains', p: 'feeling', a: 0.35, d: 0.3 },
      { r: 'mtl', p: 'context', a: 0.4, d: 0.4 },
      { r: 'hippocampus', p: 'association', a: 0.35, d: 0.6 },
    ],
  },
  taste: {
    label: 'Taste',
    verb: 'Tasted',
    category: 'body',
    about: 'Taste is processed in the insula and frontal operculum (primary gustatory cortex); the orbitofrontal cortex represents how pleasant it is.',
    refs: ['kringelbach2005'],
    template: [
      { r: 'thalamus', p: 'relay', a: 0.3, d: 0 },
      { r: 'ains', p: 'taste', a: 0.75, d: 0.1 },
      { r: 's1', p: 'mouthFeel', a: 0.3, d: 0.05 },
      { r: 'ofc', p: 'pleasantness', a: 0.6, d: 0.3 },
      { r: 'amygdala', p: 'relevance', a: 0.25, d: 0.3 },
      { r: 'nacc', p: 'wanting', a: 0.3, d: 0.5 },
    ],
  },
  touch: {
    label: 'Touch',
    verb: 'Felt',
    category: 'body',
    about: 'Touch signals relay through the thalamus to primary somatosensory cortex, which is laid out as a map of the body. Slow, gentle stroking also reaches the posterior insula through a separate set of nerve fibres (C-tactile afferents) linked to the pleasant, emotional side of touch.',
    refs: ['penfield1937', 'olausson2002'],
    template: [
      { r: 'thalamus', p: 'relay', a: 0.35, d: 0 },
      { r: 's1', p: 'touch', a: 0.85, d: 0.05 },
      { r: 'ips', p: 'spatialAttention', a: 0.3, d: 0.25 },
    ],
  },
  pain: {
    label: 'Pain',
    verb: 'Felt',
    category: 'body',
    about: 'Pain engages a distributed set of regions: thalamus, S1 and posterior insula (where and how intense), anterior insula and mid-cingulate (how unpleasant), and the PAG (which can turn pain down).',
    refs: ['wager2013', 'vogt2005'],
    template: [
      { r: 'thalamus', p: 'relay', a: 0.55, d: 0 },
      { r: 's1', p: 'painIntensity', a: 0.7, d: 0.05 },
      { r: 'pins', p: 'painIntensity', a: 0.75, d: 0.1 },
      { r: 'ains', p: 'feeling', a: 0.65, d: 0.2 },
      { r: 'dacc', p: 'unpleasantness', a: 0.7, d: 0.25 },
      { r: 'pag', p: 'defence', a: 0.45, d: 0.2 },
      { r: 'amygdala', p: 'relevance', a: 0.35, d: 0.2 },
    ],
  },
  body: {
    label: 'Body sensation',
    verb: 'Felt',
    category: 'body',
    about: 'Signals from the heart, lungs and gut (interoception) reach the posterior insula and are re-represented in the anterior insula, where they contribute to how an emotion feels. The hypothalamus and brainstem drive the bodily changes themselves.',
    refs: ['craig2009', 'ulrichlai2009'],
    template: [
      { r: 'hypothalamus', p: 'autonomic', a: 0.4, d: 0 },
      { r: 'lc', p: 'alerting', a: 0.3, d: 0 },
      { r: 'pins', p: 'bodySignals', a: 0.7, d: 0.1 },
      { r: 'ains', p: 'feeling', a: 0.65, d: 0.25 },
      { r: 'dacc', p: 'alarm', a: 0.35, d: 0.3 },
    ],
  },
  thought: {
    label: 'Thought',
    verb: 'Thought',
    category: 'thought',
    about: 'Verbal thinking ("inner speech") re-uses the language production network, while self-related and spontaneous thought recruits the default-mode network.',
    refs: ['aldersonday2015', 'christoff2009', 'buckner2008'],
    template: [
      { r: 'dlpfc', p: 'goalMaintenance', a: 0.25, d: 0 },
      { r: 'broca', p: 'innerSpeech', a: 0.5, d: 0.1 },
      { r: 'sma', p: 'innerSpeech', a: 0.25, d: 0.1 },
      { r: 'wernicke', p: 'innerHearing', a: 0.35, d: 0.25 },
      { r: 'a1', p: 'innerHearing', a: 0.1, d: 0.3 },
      { r: 'dmpfc', p: 'selfReflection', a: 0.45, d: 0.2 },
      { r: 'pcc', p: 'spontaneousThought', a: 0.45, d: 0.2 },
      { r: 'angular', p: 'integration', a: 0.3, d: 0.3 },
      { r: 'vmpfc', p: 'selfRelevance', a: 0.3, d: 0.3 },
    ],
  },
  mentalize: {
    label: 'Reading intentions',
    verb: 'Inferred',
    category: 'social',
    about: "Working out what someone else thinks, wants or feels (theory of mind) consistently recruits the temporoparietal junction and dorsomedial prefrontal cortex, together with the precuneus and anterior temporal lobe.",
    refs: ['saxe2003', 'frith2006'],
    template: [
      { r: 'tpj', p: 'othersBeliefs', a: 0.8, d: 0 },
      { r: 'dmpfc', p: 'othersMinds', a: 0.75, d: 0.1 },
      { r: 'psts', p: 'expression', a: 0.3, d: 0.05 },
      { r: 'pcc', p: 'perspective', a: 0.35, d: 0.2 },
      { r: 'precuneus', p: 'perspective', a: 0.3, d: 0.2 },
      { r: 'atl', p: 'personKnowledge', a: 0.35, d: 0.25 },
    ],
  },
  memory: {
    label: 'Memory recall',
    verb: 'Remembered',
    category: 'memory',
    about: 'Recalling a personal memory engages the hippocampus, which reinstates the original pattern across cortex, together with the default network (PCC, precuneus, vmPFC, angular gyrus) and higher-order sensory areas that re-create its details.',
    refs: ['svoboda2006', 'squire1991', 'ranganath2012', 'cavanna2006', 'wheeler2000'],
    template: [
      { r: 'hippocampus', p: 'patternCompletion', a: 0.85, d: 0.1 },
      { r: 'mtl', p: 'context', a: 0.6, d: 0 },
      { r: 'pcc', p: 'memoryHub', a: 0.65, d: 0.2 },
      { r: 'rsc', p: 'whereItHappened', a: 0.5, d: 0.25 },
      { r: 'precuneus', p: 'imagery', a: 0.6, d: 0.35 },
      { r: 'vmpfc', p: 'selfRelevance', a: 0.5, d: 0.3 },
      { r: 'angular', p: 'detailBinding', a: 0.45, d: 0.3 },
      { r: 'dlpfc', p: 'memoryMonitoring', a: 0.25, d: 0.4 },
      { r: 'ppa', p: 'reinstatement', a: 0.2, d: 0.6 },
      { r: 'loc', p: 'reinstatement', a: 0.2, d: 0.6 },
    ],
  },
  emotion: {
    label: 'Emotion',
    verb: 'Felt',
    category: 'emotionNeg',
    about: 'Emotions arise from interacting networks — salience (amygdala, insula, cingulate), body regulation (hypothalamus, brainstem) and meaning-making (medial prefrontal cortex) — rather than from a single "emotion centre".',
    refs: ['lindquist2012', 'kober2008', 'barrett2017'],
    template: [],
  },
  reward: {
    label: 'Reward / better than expected',
    verb: 'Sensed',
    category: 'emotionPos',
    about: 'When something is better than expected, midbrain dopamine neurons fire (a reward prediction error), signalling to the ventral striatum and vmPFC/OFC, which represent its value.',
    refs: ['schultz1997', 'knutson2001', 'bartra2013'],
    template: [
      { r: 'vta', p: 'dopamine', a: 0.8, d: 0 },
      { r: 'nacc', p: 'wanting', a: 0.8, d: 0.15 },
      { r: 'striatum', p: 'actionSelection', a: 0.3, d: 0.2 },
      { r: 'vmpfc', p: 'value', a: 0.55, d: 0.3 },
      { r: 'ofc', p: 'pleasantness', a: 0.45, d: 0.3 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.25, d: 0.35 },
    ],
  },
  attention: {
    label: 'Attention shift',
    verb: 'Noticed',
    category: 'control',
    about: 'Unexpected, relevant events are flagged by the salience network (anterior insula, dACC) and the right TPJ/ventral frontal cortex, which switch attention away from internal thought (default network) towards the outside world.',
    refs: ['corbetta2002', 'menon2011', 'seeley2007'],
    template: [
      { r: 'lc', p: 'alerting', a: 0.5, d: 0 },
      { r: 'ains', p: 'salience', a: 0.45, d: 0.05 },
      { r: 'tpj', p: 'reorienting', a: 0.5, d: 0.05 },
      { r: 'vlpfc', p: 'interrupting', a: 0.4, d: 0.1 },
      { r: 'dacc', p: 'salience', a: 0.35, d: 0.1 },
      { r: 'thalamus', p: 'relay', a: 0.25, d: 0.05 },
      { r: 'fef', p: 'eyeMovements', a: 0.5, d: 0.15 },
      { r: 'ips', p: 'spatialAttention', a: 0.45, d: 0.2 },
      ...DMN_QUIET,
    ],
  },
  decide: {
    label: 'Decision',
    verb: 'Decided',
    category: 'control',
    about: 'Choosing between options combines value signals (vmPFC, OFC, striatum) with goals held in working memory (dlPFC) and conflict monitoring (dACC).',
    refs: ['miller2001', 'bartra2013', 'shenhav2013'],
    template: [
      { r: 'dlpfc', p: 'options', a: 0.8, d: 0 },
      { r: 'dacc', p: 'conflict', a: 0.5, d: 0.05 },
      { r: 'ips', p: 'options', a: 0.4, d: 0.1 },
      { r: 'vmpfc', p: 'value', a: 0.5, d: 0.2 },
      { r: 'ofc', p: 'value', a: 0.4, d: 0.2 },
      { r: 'striatum', p: 'actionSelection', a: 0.35, d: 0.3 },
      { r: 'fef', p: 'eyeMovements', a: 0.2, d: 0.1 },
      ...DMN_QUIET.map((x) => ({ ...x, a: x.a * 0.6 })),
    ],
  },
  regulate: {
    label: 'Emotion regulation',
    verb: 'Reframed',
    category: 'control',
    about: 'Reappraisal — deliberately reinterpreting a situation — recruits dorsolateral and ventrolateral prefrontal cortex, dmPFC, SMA and parietal cortex, and changes how lateral temporal cortex represents what the situation means. Across studies, the one region it reliably dampens is the amygdala (some studies also report a quieter insula). Putting a feeling into words has a similar dampening effect.',
    refs: ['buhle2014', 'ochsner2002', 'goldin2008', 'lieberman2007'],
    template: [
      { r: 'dlpfc', p: 'reappraisal', a: 0.7, d: 0 },
      { r: 'vlpfc', p: 'reappraisal', a: 0.8, d: 0.1 },
      { r: 'dmpfc', p: 'selfReflection', a: 0.45, d: 0.2 },
      { r: 'sma', p: 'goalMaintenance', a: 0.2, d: 0.1 },
      { r: 'ips', p: 'goalMaintenance', a: 0.25, d: 0.15 },
      { r: 'wernicke', p: 'rerepresent', a: 0.3, d: 0.3 },
      { r: 'amygdala', p: 'dampened', a: -0.55, d: 0.6, hold: 2 },
      { r: 'ains', p: 'dampened', a: -0.15, d: 0.6, hold: 2 },
    ],
  },
  move: {
    label: 'Action',
    verb: 'Did',
    category: 'motor',
    about: 'Voluntary movement is prepared in the SMA and premotor cortex, selected via the basal ganglia, executed by primary motor cortex and continuously corrected by the cerebellum using sensory feedback.',
    refs: ['nachev2008', 'graybiel2008', 'buckner2013'],
    template: [
      { r: 'sma', p: 'motorPrep', a: 0.6, d: 0 },
      { r: 'striatum', p: 'actionSelection', a: 0.5, d: 0.1 },
      { r: 'm1', p: 'movementCommand', a: 0.8, d: 0.15 },
      { r: 'thalamus', p: 'motorRelay', a: 0.4, d: 0.15 },
      { r: 'cerebellum', p: 'fineTuning', a: 0.7, d: 0.2 },
      { r: 's1', p: 'movementFeedback', a: 0.45, d: 0.3 },
      { r: 'ips', p: 'visuomotor', a: 0.35, d: 0.1 },
    ],
  },
}

/** Emotion-specific patterns (scaled by arousal). */
export const EMOTIONS: Record<EmotionLabel, { label: string; template: Activation[]; refs: string[] }> = {
  fear: {
    label: 'Fear',
    refs: ['ledoux2000', 'phelps2005', 'ulrichlai2009'],
    template: [
      { r: 'amygdala', p: 'threat', a: 0.95, d: 0 },
      { r: 'lc', p: 'alerting', a: 0.65, d: 0.05 },
      { r: 'thalamus', p: 'relay', a: 0.3, d: 0 },
      { r: 'pag', p: 'defence', a: 0.5, d: 0.15 },
      { r: 'hypothalamus', p: 'autonomic', a: 0.65, d: 0.25 },
      { r: 'ains', p: 'feeling', a: 0.6, d: 0.2 },
      { r: 'dacc', p: 'alarm', a: 0.55, d: 0.3 },
    ],
  },
  anxiety: {
    label: 'Anxiety',
    refs: ['etkin2007', 'bishop2007'],
    template: [
      { r: 'amygdala', p: 'threat', a: 0.65, d: 0 },
      { r: 'ains', p: 'feeling', a: 0.7, d: 0.1 },
      { r: 'dacc', p: 'alarm', a: 0.55, d: 0.2 },
      { r: 'hypothalamus', p: 'autonomic', a: 0.4, d: 0.3 },
      { r: 'lc', p: 'alerting', a: 0.4, d: 0.1 },
      { r: 'dmpfc', p: 'worry', a: 0.3, d: 0.4 },
    ],
  },
  sadness: {
    label: 'Sadness',
    refs: ['phan2002', 'mayberg1999', 'kreibig2010'],
    template: [
      { r: 'sgacc', p: 'lowMood', a: 0.65, d: 0.1 },
      { r: 'ains', p: 'feeling', a: 0.45, d: 0.1 },
      { r: 'amygdala', p: 'relevance', a: 0.4, d: 0 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.35, d: 0.2 },
      { r: 'dmpfc', p: 'selfReflection', a: 0.25, d: 0.3 },
      { r: 'hypothalamus', p: 'bodyChange', a: 0.2, d: 0.3 },
    ],
  },
  shame: {
    label: 'Shame',
    refs: ['bastin2016', 'northoff2006'],
    template: [
      { r: 'ains', p: 'feeling', a: 0.55, d: 0.05 },
      { r: 'amygdala', p: 'relevance', a: 0.45, d: 0 },
      { r: 'dmpfc', p: 'selfEvaluation', a: 0.55, d: 0.25 },
      { r: 'pcc', p: 'selfReflection', a: 0.45, d: 0.3 },
      { r: 'hypothalamus', p: 'autonomic', a: 0.25, d: 0.3 },
    ],
  },
  guilt: {
    label: 'Guilt',
    // Guilt: subgenual / ventral ACC (Zahn 2009; Bastin 2016), mPFC and posterior STS/TPJ (Takahashi 2004), precuneus (Bastin 2016).
    refs: ['bastin2016', 'zahn2009', 'takahashi2004'],
    template: [
      { r: 'ains', p: 'feeling', a: 0.5, d: 0.05 },
      { r: 'amygdala', p: 'relevance', a: 0.35, d: 0 },
      { r: 'sgacc', p: 'selfBlame', a: 0.5, d: 0.15 },
      { r: 'dmpfc', p: 'selfEvaluation', a: 0.5, d: 0.25 },
      { r: 'tpj', p: 'othersMinds', a: 0.4, d: 0.2 },
      { r: 'precuneus', p: 'selfReflection', a: 0.3, d: 0.3 },
      { r: 'hypothalamus', p: 'autonomic', a: 0.2, d: 0.3 },
    ],
  },
  hurt: {
    label: 'Hurt (social pain)',
    refs: ['eisenberger2003', 'kross2011', 'woo2014'],
    template: [
      { r: 'ains', p: 'feeling', a: 0.7, d: 0.05 },
      { r: 'dacc', p: 'unpleasantness', a: 0.6, d: 0.1 },
      { r: 'amygdala', p: 'relevance', a: 0.45, d: 0 },
      { r: 'sgacc', p: 'lowMood', a: 0.4, d: 0.2 },
      { r: 'pins', p: 'painOverlap', a: 0.2, d: 0.2 },
    ],
  },
  anger: {
    label: 'Anger',
    refs: ['murphy2003', 'zahn2009', 'blair1999', 'lindquist2012'],
    template: [
      { r: 'amygdala', p: 'relevance', a: 0.5, d: 0 },
      { r: 'ains', p: 'feeling', a: 0.55, d: 0.1 },
      { r: 'dacc', p: 'alarm', a: 0.5, d: 0.15 },
      { r: 'ofc', p: 'violation', a: 0.6, d: 0.2 },
      { r: 'hypothalamus', p: 'autonomic', a: 0.45, d: 0.2 },
      { r: 'lc', p: 'alerting', a: 0.35, d: 0.05 },
    ],
  },
  joy: {
    label: 'Joy',
    refs: ['bartra2013', 'knutson2001'],
    template: [
      { r: 'vta', p: 'dopamine', a: 0.5, d: 0 },
      { r: 'nacc', p: 'savouring', a: 0.7, d: 0.1 },
      { r: 'vmpfc', p: 'value', a: 0.65, d: 0.2 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.35, d: 0.25 },
      { r: 'ofc', p: 'pleasantness', a: 0.35, d: 0.25 },
      { r: 'amygdala', p: 'relevance', a: 0.25, d: 0.05 },
    ],
  },
  warmth: {
    label: 'Warmth / connection',
    refs: ['inagaki2013', 'bartra2013'],
    template: [
      { r: 'vmpfc', p: 'value', a: 0.55, d: 0.1 },
      { r: 'nacc', p: 'savouring', a: 0.55, d: 0.1 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.4, d: 0.2 },
      { r: 'vta', p: 'dopamine', a: 0.3, d: 0 },
      { r: 'ains', p: 'feeling', a: 0.3, d: 0.2 },
    ],
  },
  relief: {
    label: 'Relief',
    refs: ['leknes2011', 'etkin2011'],
    template: [
      { r: 'vmpfc', p: 'safety', a: 0.6, d: 0.1 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.45, d: 0.2 },
      { r: 'nacc', p: 'savouring', a: 0.35, d: 0.2 },
      { r: 'amygdala', p: 'standDown', a: -0.5, d: 0.2, hold: 2 },
      { r: 'lc', p: 'standDown', a: -0.4, d: 0.2, hold: 2 },
      { r: 'hypothalamus', p: 'standDown', a: -0.3, d: 0.4, hold: 2 },
    ],
  },
  surprise: {
    label: 'Surprise / startle',
    refs: ['astonjones2005', 'naatanen2007'],
    template: [
      { r: 'lc', p: 'alerting', a: 0.7, d: 0 },
      { r: 'amygdala', p: 'relevance', a: 0.5, d: 0.03 },
      { r: 'ains', p: 'salience', a: 0.45, d: 0.1 },
      { r: 'dacc', p: 'salience', a: 0.35, d: 0.12 },
      { r: 'tpj', p: 'reorienting', a: 0.35, d: 0.1 },
      { r: 'hippocampus', p: 'novelty', a: 0.3, d: 0.3 },
    ],
  },
  disgust: {
    label: 'Disgust',
    refs: ['wicker2003', 'murphy2003', 'lindquist2012'],
    template: [
      { r: 'ains', p: 'feeling', a: 0.85, d: 0.05 },
      { r: 'ofc', p: 'pleasantness', a: 0.4, d: 0.15 },
      { r: 'amygdala', p: 'relevance', a: 0.4, d: 0 },
      { r: 'dacc', p: 'unpleasantness', a: 0.25, d: 0.2 },
    ],
  },
  nostalgia: {
    label: 'Nostalgia',
    refs: ['oba2016', 'svoboda2006'],
    template: [
      { r: 'hippocampus', p: 'patternCompletion', a: 0.5, d: 0 },
      { r: 'vmpfc', p: 'selfRelevance', a: 0.55, d: 0.1 },
      { r: 'pcc', p: 'memoryHub', a: 0.4, d: 0.1 },
      { r: 'nacc', p: 'savouring', a: 0.4, d: 0.2 },
      { r: 'vta', p: 'dopamine', a: 0.25, d: 0.15 },
      { r: 'sgacc', p: 'lowMood', a: 0.2, d: 0.3 },
    ],
  },
  empathy: {
    label: 'Empathy',
    refs: ['singer2004', 'lamm2011', 'zaki2012'],
    template: [
      { r: 'ains', p: 'sharedFeeling', a: 0.65, d: 0.05 },
      { r: 'dacc', p: 'sharedFeeling', a: 0.55, d: 0.1 },
      { r: 'tpj', p: 'othersBeliefs', a: 0.4, d: 0.15 },
      { r: 'dmpfc', p: 'othersMinds', a: 0.4, d: 0.2 },
      { r: 'amygdala', p: 'relevance', a: 0.25, d: 0 },
    ],
  },
  pride: {
    label: 'Pride',
    refs: ['zahn2009', 'bartra2013'],
    template: [
      { r: 'vta', p: 'dopamine', a: 0.4, d: 0 },
      { r: 'nacc', p: 'savouring', a: 0.55, d: 0.1 },
      { r: 'vmpfc', p: 'value', a: 0.6, d: 0.15 },
      { r: 'dmpfc', p: 'selfEvaluation', a: 0.35, d: 0.25 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.3, d: 0.25 },
    ],
  },
  calm: {
    label: 'Calm',
    refs: ['etkin2011'],
    template: [
      { r: 'vmpfc', p: 'safety', a: 0.4, d: 0.1 },
      { r: 'pgacc', p: 'emotionalAppraisal', a: 0.35, d: 0.2 },
      { r: 'amygdala', p: 'standDown', a: -0.4, d: 0.1, hold: 2 },
      { r: 'lc', p: 'standDown', a: -0.4, d: 0.1, hold: 2 },
      { r: 'hypothalamus', p: 'standDown', a: -0.3, d: 0.2, hold: 2 },
      { r: 'ains', p: 'standDown', a: -0.2, d: 0.2, hold: 2 },
    ],
  },
}

/** Event tags that add activity regardless of profile. */
export const TAG_RULES: Partial<Record<EventTag, { kinds?: EventKind[]; add: Activation[] }>> = {
  social: {
    kinds: ['hear', 'face', 'see', 'read'],
    add: [
      { r: 'tpj', p: 'othersBeliefs', a: 0.3, d: 0.5 },
      { r: 'dmpfc', p: 'othersMinds', a: 0.3, d: 0.6 },
    ],
  },
  threat: {
    add: [
      { r: 'amygdala', p: 'threat', a: 0.5, d: 0.05 },
      { r: 'lc', p: 'alerting', a: 0.45, d: 0.05 },
      { r: 'hypothalamus', p: 'autonomic', a: 0.3, d: 0.3 },
      { r: 'ains', p: 'salience', a: 0.25, d: 0.2 },
    ],
  },
  novel: {
    add: [
      { r: 'lc', p: 'alerting', a: 0.35, d: 0 },
      { r: 'hippocampus', p: 'novelty', a: 0.25, d: 0.3 },
      { r: 'ains', p: 'salience', a: 0.2, d: 0.1 },
    ],
  },
  self: {
    add: [
      { r: 'dmpfc', p: 'selfReflection', a: 0.35, d: 0.3 },
      { r: 'vmpfc', p: 'selfRelevance', a: 0.3, d: 0.3 },
      { r: 'pcc', p: 'selfReflection', a: 0.2, d: 0.3 },
    ],
  },
}

export function emotionCategory(valence: number): Category {
  return valence >= 0 ? 'emotionPos' : 'emotionNeg'
}
