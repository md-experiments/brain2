/**
 * Core content model.
 *
 * The app is driven by three kinds of data:
 *  - Regions   : where things happen (anatomy + function + evidence)
 *  - Events    : what the person experiences (a timeline per scenario)
 *  - Profiles  : how different people respond to the same events
 *
 * All anatomical coordinates are in fsaverage surface-RAS millimetres,
 * which is approximately MNI305 space: x = left(-)/right(+),
 * y = posterior(-)/anterior(+), z = inferior(-)/superior(+).
 */

import type { ProcessId } from './processes'

export type Hemi = 'L' | 'R'
export type Vec3 = [number, number, number]

/** How well-established a structure → function mapping is. */
export type Evidence = 'strong' | 'moderate' | 'debated'

export type NetworkId =
  | 'visual'
  | 'auditory'
  | 'somatomotor'
  | 'language'
  | 'dorsalAttention'
  | 'salience'
  | 'control'
  | 'default'
  | 'limbic'
  | 'memory'
  | 'reward'
  | 'subcortical'

/** Desikan-Killiany (FreeSurfer aparc) parcel names. */
export type Aparc =
  | 'bankssts' | 'caudalanteriorcingulate' | 'caudalmiddlefrontal' | 'cuneus'
  | 'entorhinal' | 'fusiform' | 'inferiorparietal' | 'inferiortemporal'
  | 'isthmuscingulate' | 'lateraloccipital' | 'lateralorbitofrontal' | 'lingual'
  | 'medialorbitofrontal' | 'middletemporal' | 'parahippocampal' | 'paracentral'
  | 'parsopercularis' | 'parsorbitalis' | 'parstriangularis' | 'pericalcarine'
  | 'postcentral' | 'posteriorcingulate' | 'precentral' | 'precuneus'
  | 'rostralanteriorcingulate' | 'rostralmiddlefrontal' | 'superiorfrontal'
  | 'superiorparietal' | 'superiortemporal' | 'supramarginal' | 'frontalpole'
  | 'temporalpole' | 'transversetemporal' | 'insula'

/** FreeSurfer cytoarchitectonic (Brodmann-area) labels shipped with fsaverage. */
export type BaLabel = 'V1' | 'V2' | 'MT' | 'BA44' | 'BA45' | 'BA4a' | 'BA4p' | 'BA6' | 'BA3a' | 'BA3b' | 'BA1' | 'BA2'

/** Structures segmented from fsaverage aseg. */
export type SubStructure =
  | 'amygdala' | 'hippocampus' | 'thalamus' | 'caudate' | 'putamen' | 'pallidum'
  | 'accumbens' | 'ventraldc' | 'cerebellum' | 'brainstem'

/**
 * How a region is located on the model.
 *  - cortex: union of atlas parcels / BA labels, optionally weighted by a
 *    Gaussian blob around a literature peak coordinate (fMRI-cluster look).
 *  - sub: one of the segmented deep structures.
 *  - nucleus: small nuclei not in the segmentation (drawn as small ellipsoids
 *    at their approximate coordinates).
 */
export type RegionLocation =
  | {
      kind: 'cortex'
      aparc?: Aparc[]
      ba?: BaLabel[]
      /** Peak coordinate(s). If omitted the whole parcel is used. */
      focus?: Partial<Record<Hemi, Vec3>>
      /** Blob width (mm, Gaussian sigma). */
      sigma?: number
      /** Relative weight per hemisphere (lateralisation). Default 1/1. */
      lat?: Partial<Record<Hemi, number>>
    }
  | { kind: 'sub'; structures: SubStructure[]; lat?: Partial<Record<Hemi, number>> }
  | { kind: 'nucleus'; centers: Vec3[]; radius: Vec3 }

export interface Region {
  id: string
  name: string
  short: string
  /** Lobe / gross location, human readable. */
  where: string
  networks: NetworkId[]
  /** What this region is best known for (1–3 sentences). */
  role: string
  /** Typical response latency or other quantitative detail, if useful. */
  detail?: string
  evidence: Evidence
  /** Important nuance: reverse-inference limits, debates, etc. */
  caveat?: string
  refs: string[]
  loc: RegionLocation
  /** Tonic "resting" level (default-mode regions idle above zero). */
  baseline?: number
}

/** A single contribution of an event to one region. */
export interface Activation {
  /** Region id. */
  r: string
  /**
   * What this region is doing in this moment (component process).
   * Falls back to the region's default process. Never the umbrella name of
   * the event: "anger" is a pattern across regions, not a region's job.
   */
  p?: ProcessId
  /** Peak amplitude 0–1 (negative = suppression of ongoing activity). */
  a: number
  /** Onset delay after the event (s, presentation time). */
  d?: number
  /** Sustain duration (s). */
  hold?: number
  /** Exponential decay time constant (s). */
  tau?: number
}

export type EventKind =
  | 'hear' | 'speak' | 'read' | 'see' | 'face' | 'sound' | 'music' | 'smell' | 'taste'
  | 'touch' | 'pain' | 'body' | 'thought' | 'mentalize' | 'memory' | 'emotion'
  | 'reward' | 'attention' | 'decide' | 'regulate' | 'move'

export type EmotionLabel =
  | 'fear' | 'anxiety' | 'sadness' | 'shame' | 'guilt' | 'hurt' | 'anger' | 'joy' | 'warmth'
  | 'relief' | 'surprise' | 'disgust' | 'nostalgia' | 'empathy' | 'pride' | 'calm'

export interface EmotionInfo {
  label: EmotionLabel
  /** -1 (unpleasant) .. 1 (pleasant) */
  valence: number
  /** 0 (calm) .. 1 (highly aroused) */
  arousal: number
}

export type EventTag = 'social' | 'threat' | 'self' | 'novel' | 'negative' | 'positive' | 'sensory-detail' | 'criticism' | 'uncertainty'

export interface ScenarioEvent {
  id: string
  /** Seconds from scenario start. */
  t: number
  kind: EventKind
  /** For heard/spoken speech. */
  speaker?: string
  /** The content: quote, text read, thought, description. */
  text: string
  /** Optional secondary line (e.g. what is seen around the text). */
  detail?: string
  emotion?: EmotionInfo
  tags?: EventTag[]
  /** 0–1 overall strength multiplier (default 1). */
  intensity?: number
  /** Extra / overriding region contributions on top of the kind template. */
  add?: Activation[]
  /** Skip the default template for this kind and only use `add`. */
  replaceTemplate?: boolean
  /** Short explanation of the neuroscience of this moment. */
  why?: string
  /** Sources for `why` (shown before the kind's and emotion's general sources). */
  refs?: string[]
  /** Show this event only for these profiles. */
  only?: string[]
  /** Hide this event for these profiles. */
  except?: string[]
  /** Profile-specific rewrites of this moment. */
  variants?: Record<string, Partial<Pick<ScenarioEvent, 'text' | 'detail' | 'emotion' | 'intensity' | 'add' | 'why' | 'tags'>>>
}

export interface Scenario {
  id: string
  title: string
  blurb: string
  /** Total duration (s). */
  duration: number
  events: ScenarioEvent[]
}

export interface RuleCondition {
  kinds?: EventKind[]
  /** Matches if the event has any of these tags. */
  tags?: EventTag[]
  /** Applies when the event's emotion valence (or valence tag) is below/above zero. */
  valence?: 'negative' | 'positive'
  emotions?: EmotionLabel[]
}

export interface ProfileRule {
  /**
   * Which events this rule applies to. Within one condition all fields must
   * hold; an array of conditions matches if any of them holds.
   */
  when?: RuleCondition | RuleCondition[]
  /** Multiplicative gain per region. */
  gain?: Record<string, number>
  /** Multiplier on decay time constants (prolonged/shortened responses). */
  tauScale?: Record<string, number>
  /** Extra activations triggered by matching events. */
  add?: Activation[]
  /** Plain-language reason with citation keys. */
  note: string
  refs: string[]
}

export interface Profile {
  id: string
  name: string
  short: string
  description: string
  rules: ProfileRule[]
  caveat?: string
  refs: string[]
}

export interface Reference {
  id: string
  authors: string
  year: number
  title: string
  journal: string
  volume?: string
  pages?: string
  doi?: string
}
