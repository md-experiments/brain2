/**
 * Component processes.
 *
 * Experiences like "anger" or "remembering" are not single things that live
 * in one place: they are names we give to *patterns* of distinct processes
 * running in parallel across the brain (Lindquist et al. 2012; Barrett 2017).
 *
 * Every activation in the model therefore says what that region is doing in
 * that moment — e.g. during anger the amygdala "flags relevance", the
 * hypothalamus "raises heart rate & stress hormones", the insula "turns body
 * signals into a feeling". The UI labels regions with these processes, never
 * with the umbrella name of the event.
 */
export const PROCESSES = {
  // Relay & early sensory
  relay: 'relays sensory input to cortex',
  motorRelay: 'relays motor-loop signals to cortex',
  soundFeatures: 'analyses pitch & timing',
  soundPatterns: 'groups sounds into patterns',
  voice: 'recognises the voice & its tone',
  edges: 'encodes edges, contrast & position',
  contours: 'builds contours & textures',
  motion: 'detects motion',
  objects: 'recognises object shapes',
  sceneLayout: 'recognises the place & its layout',
  spatialFrame: 'anchors the scene in space',
  eyeMovements: 'steers eye movements',
  spatialAttention: 'tracks where things are',
  faceIdentity: 'recognises who it is',
  expression: 'reads expression & gaze',
  odour: 'identifies the odour',
  taste: 'senses the taste',
  mouthFeel: 'senses texture in the mouth',
  touch: 'maps the touch onto the body',
  bodySignals: 'registers heartbeat, breath & gut signals',
  affectiveTouch: 'registers gentle, pleasant touch',
  painIntensity: 'codes where & how strong the pain is',

  // Language
  speechToWords: 'maps speech sounds onto words',
  lettersToWords: 'recognises written words',
  phonology: 'links letters to speech sounds',
  meaning: 'retrieves concepts & meaning',
  integration: 'integrates meaning across words',
  syntax: 'parses sentence structure',
  innerArticulation: 'silently articulates',
  messagePlanning: 'plans what to say',
  sentenceBuilding: 'assembles words into sentences',
  articulation: 'moves lips, tongue & larynx',
  selfMonitoring: 'monitors your own voice',
  innerSpeech: 'produces inner speech',
  innerHearing: 'hears the inner voice',

  // Motor
  sequencing: 'sequences & times the movement',
  motorPrep: 'prepares the movement',
  actionSelection: 'selects & initiates the action',
  movementCommand: 'sends movement commands',
  fineTuning: 'predicts & corrects the movement',
  movementFeedback: 'feels the movement',
  visuomotor: 'guides movement with vision',
  rhythm: 'tracks the beat',

  // Salience, arousal, body
  relevance: 'flags emotional relevance',
  threat: 'detects potential threat',
  alerting: 'releases noradrenaline, raising alertness',
  salience: 'marks this as important',
  feeling: 'turns body signals into a feeling',
  autonomic: 'raises heart rate & stress hormones',
  bodyChange: 'shifts heart rate, breathing & hormones',
  defence: 'prepares freeze / flight, modulates pain',
  alarm: 'signals alarm & need for control',
  unpleasantness: 'codes how unpleasant it is',
  painOverlap: 'activates areas also active in physical pain',
  worry: 'anticipates what could go wrong',
  lowMood: 'signals low mood & withdrawal',
  implicitRegulation: 'damps the alarm automatically',
  violation: 'registers the violated expectation',
  selfEvaluation: "judges yourself through others' eyes",
  selfBlame: 'registers self-blame',
  sharedFeeling: 'resonates with their feeling',
  novelty: 'registers novelty',
  reorienting: 'reorients attention to the unexpected',
  interrupting: 'interrupts the current focus',
  standDown: 'stands down the alarm',
  dampened: 'is dampened by reappraisal',
  dmnQuiet: 'quiets: attention is on the outside world',

  // Value & reward
  dopamine: 'sends a dopamine reward signal',
  wanting: 'anticipates reward ("wanting")',
  savouring: 'registers the pleasure of it',
  pleasantness: 'judges how pleasant or unpleasant it is',
  value: 'computes personal value',
  safety: 'signals safety',

  // Thought, self & others
  selfReflection: 'reflects on yourself',
  selfRelevance: 'weighs what it means for you',
  spontaneousThought: 'sustains internally-focused thought',
  othersBeliefs: "models others' beliefs & intentions",
  othersMinds: "infers others' thoughts & feelings",
  perspective: 'takes a perspective',
  personKnowledge: 'retrieves what you know about them',
  goalMaintenance: 'keeps the goal in mind',
  options: 'holds the options in mind',
  conflict: 'weighs conflicting options',
  reappraisal: 'reinterprets the situation',
  rerepresent: 're-represents what the situation means',
  labelling: 'puts the feeling into words',

  // Memory
  patternCompletion: 'reconstructs the episode',
  context: 'retrieves context: where & when',
  contextEncoding: 'encodes the context: where & when',
  odourInput: 'receives smell input directly',
  memoryHub: 'assembles the remembered scene',
  imagery: 're-creates images in the mind’s eye',
  whereItHappened: 'places the memory in space',
  memoryMonitoring: 'checks the memory is accurate',
  reinstatement: 'reactivates sensory details',
  detailBinding: 'binds recalled details into a vivid whole',
  association: 'links to past experience',
  encoding: 'stores a new memory',
  memoryBoost: 'strengthens storage of arousing events',
  simulation: 'simulates possible futures',
  navigation: 'maps the route',
} as const

export type ProcessId = keyof typeof PROCESSES

/** Fallback process per region when an activation does not specify one. */
export const DEFAULT_PROCESS: Record<string, ProcessId> = {
  v1: 'edges',
  v2: 'contours',
  loc: 'objects',
  mt: 'motion',
  ffa: 'faceIdentity',
  vwfa: 'lettersToWords',
  ppa: 'sceneLayout',
  a1: 'soundFeatures',
  belt: 'soundPatterns',
  voice: 'voice',
  wernicke: 'speechToWords',
  broca: 'sentenceBuilding',
  atl: 'meaning',
  angular: 'integration',
  tpj: 'othersBeliefs',
  psts: 'expression',
  dmpfc: 'othersMinds',
  amygdala: 'relevance',
  ains: 'feeling',
  pins: 'bodySignals',
  dacc: 'alarm',
  pgacc: 'implicitRegulation',
  sgacc: 'lowMood',
  vmpfc: 'value',
  ofc: 'pleasantness',
  hypothalamus: 'autonomic',
  pag: 'defence',
  lc: 'alerting',
  vta: 'dopamine',
  nacc: 'wanting',
  hippocampus: 'patternCompletion',
  mtl: 'context',
  pcc: 'spontaneousThought',
  precuneus: 'imagery',
  rsc: 'spatialFrame',
  dlpfc: 'goalMaintenance',
  vlpfc: 'reappraisal',
  fef: 'eyeMovements',
  ips: 'spatialAttention',
  m1: 'movementCommand',
  m1face: 'articulation',
  sma: 'sequencing',
  s1: 'touch',
  cerebellum: 'fineTuning',
  striatum: 'actionSelection',
  thalamus: 'relay',
  olfactory: 'odour',
}

export function processLabel(p: ProcessId | undefined, regionId: string): string {
  const id = p ?? DEFAULT_PROCESS[regionId]
  return id ? PROCESSES[id] : ''
}
