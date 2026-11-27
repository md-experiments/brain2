/**
 * Activation engine.
 *
 * Pure functions: (scenario, profile, time) → per-region levels. Because
 * nothing is stateful, scrubbing, comparing two people and testing are all
 * trivial.
 *
 * For every event, the kind's template, emotion pattern, tag rules and any
 * event-specific additions are expanded into "contributions" (one region,
 * one process, one envelope). Profile rules then scale gains / durations or
 * add contributions. At time t each contribution follows an
 * attack–hold–decay envelope; positive contributions combine as a soft
 * union, negative ones multiplicatively suppress ongoing activity.
 */
import { CATEGORY, EMOTIONS, KINDS, TAG_RULES, emotionCategory, type Category } from '../data/eventKinds'
import { DEFAULT_PROCESS, type ProcessId } from '../data/processes'
import { REGIONS, REGION_INDEX } from '../data/regions'
import type { Activation, EventKind, Profile, ProfileRule, RuleCondition, Scenario, ScenarioEvent } from '../data/types'

export const N_REGIONS = REGIONS.length

const ATTACK = 0.3
const DEFAULT_HOLD = 1.0
const DEFAULT_TAU = 1.8

/**
 * Felt states outlast the percepts that trigger them: emotional and bodily
 * responses, memories and deliberate thought are sustained for longer than a
 * single sound or glance.
 */
const TIMING: Partial<Record<EventKind, { hold: number; tau: number }>> = {
  emotion: { hold: 2.4, tau: 2.8 },
  body: { hold: 2.2, tau: 2.6 },
  memory: { hold: 2.0, tau: 2.4 },
  thought: { hold: 1.6, tau: 2.2 },
  mentalize: { hold: 1.6, tau: 2.2 },
  regulate: { hold: 1.8, tau: 2.2 },
  decide: { hold: 1.4, tau: 2.0 },
}
const EMOTION_TIMING = TIMING.emotion!

export interface Contribution {
  region: number
  regionId: string
  process: ProcessId
  /** Peak amplitude after profile gains (negative = suppression). */
  a: number
  /** Absolute onset time (s). */
  t0: number
  hold: number
  tau: number
  category: Category
  eventId: string
}

export interface ResolvedEvent extends ScenarioEvent {
  /** Profile rules that changed how this event is processed. */
  ruleNotes: { note: string; refs: string[] }[]
  /** True if the text/emotion was rewritten for this profile. */
  isVariant: boolean
}

/** Apply profile variant / visibility. Returns null if hidden for this profile. */
export function resolveEvent(e: ScenarioEvent, profile: Profile): ResolvedEvent | null {
  if (e.only && !e.only.includes(profile.id)) return null
  if (e.except && e.except.includes(profile.id)) return null
  const v = e.variants?.[profile.id]
  const merged: ScenarioEvent = v ? { ...e, ...v, add: [...(e.add ?? []), ...(v.add ?? [])] } : e
  const ruleNotes = profile.rules.filter((r) => ruleMatches(r, merged)).map((r) => ({ note: r.note, refs: r.refs }))
  return { ...merged, ruleNotes, isVariant: !!v || !!e.only }
}

function conditionMatches(c: RuleCondition, e: ScenarioEvent): boolean {
  if (c.kinds && !c.kinds.includes(e.kind)) return false
  if (c.tags && !c.tags.some((t) => e.tags?.includes(t))) return false
  if (c.emotions && !(e.emotion && c.emotions.includes(e.emotion.label))) return false
  if (c.valence) {
    const val = e.emotion?.valence ?? (e.tags?.includes('negative') ? -1 : e.tags?.includes('positive') ? 1 : 0)
    if (c.valence === 'negative' && !(val < 0)) return false
    if (c.valence === 'positive' && !(val > 0)) return false
  }
  return true
}

export function ruleMatches(rule: ProfileRule, e: ScenarioEvent): boolean {
  if (!rule.when) return true
  const conds = Array.isArray(rule.when) ? rule.when : [rule.when]
  return conds.some((c) => conditionMatches(c, e))
}

function eventCategory(e: ScenarioEvent): Category {
  if (e.kind === 'emotion' && e.emotion) return emotionCategory(e.emotion.valence)
  return KINDS[e.kind].category
}

/** Expand one (resolved) event into region contributions for a profile. */
export function expandEvent(e: ScenarioEvent, profile: Profile): Contribution[] {
  const intensity = e.intensity ?? 1
  const baseCat = eventCategory(e)
  const raw: { act: Activation; cat: Category; emo?: boolean }[] = []

  if (!e.replaceTemplate) {
    for (const act of KINDS[e.kind].template) raw.push({ act, cat: baseCat })
  }
  if (e.emotion) {
    const em = EMOTIONS[e.emotion.label]
    const scale = (0.5 + 0.5 * e.emotion.arousal) * (e.kind === 'emotion' ? 1 : 0.55)
    const cat = emotionCategory(e.emotion.valence)
    for (const act of em.template) raw.push({ act: { ...act, a: act.a * scale }, cat, emo: true })
  }
  for (const tag of e.tags ?? []) {
    const rule = TAG_RULES[tag]
    if (!rule || (rule.kinds && !rule.kinds.includes(e.kind))) continue
    const cat: Category = tag === 'social' ? 'social' : tag === 'threat' ? 'emotionNeg' : tag === 'self' ? 'thought' : 'control'
    for (const act of rule.add) raw.push({ act, cat })
  }
  for (const act of e.add ?? []) raw.push({ act, cat: baseCat })

  const rules = profile.rules.filter((r) => ruleMatches(r, e))
  for (const r of rules) for (const act of r.add ?? []) raw.push({ act, cat: baseCat })

  const kt = TIMING[e.kind]
  const out: Contribution[] = []
  for (const { act, cat, emo } of raw) {
    const tm = emo ? EMOTION_TIMING : kt
    const idx = REGION_INDEX[act.r]
    if (idx === undefined) throw new Error(`Unknown region "${act.r}" in event ${e.id}`)
    let gain = 1
    let tauScale = 1
    for (const r of rules) {
      if (r.gain?.[act.r] !== undefined) gain *= r.gain[act.r]
      if (r.tauScale?.[act.r] !== undefined) tauScale *= r.tauScale[act.r]
    }
    // Suppressions are scaled by intensity but not by gain (gain describes reactivity).
    const a = act.a >= 0 ? act.a * intensity * gain : act.a * Math.min(1, intensity)
    out.push({
      region: idx,
      regionId: act.r,
      process: act.p ?? DEFAULT_PROCESS[act.r],
      a,
      t0: e.t + (act.d ?? 0),
      hold: act.hold ?? tm?.hold ?? DEFAULT_HOLD,
      tau: (act.tau ?? tm?.tau ?? DEFAULT_TAU) * tauScale,
      category: cat,
      eventId: e.id,
    })
  }
  return out
}

export function envelope(dt: number, hold: number, tau: number): number {
  if (dt <= 0) return 0
  if (dt < ATTACK) {
    const x = dt / ATTACK
    return x * x * (3 - 2 * x)
  }
  if (dt < ATTACK + hold) return 1
  return Math.exp(-(dt - ATTACK - hold) / tau)
}

export interface Timeline {
  scenario: Scenario
  profile: Profile
  events: ResolvedEvent[]
  contributions: Contribution[]
  /** Contributions per event id. */
  byEvent: Map<string, Contribution[]>
}

const timelineCache = new Map<string, Timeline>()

export function buildTimeline(scenario: Scenario, profile: Profile): Timeline {
  const key = `${scenario.id}|${profile.id}`
  const hit = timelineCache.get(key)
  if (hit) return hit
  const events: ResolvedEvent[] = []
  for (const e of scenario.events) {
    const r = resolveEvent(e, profile)
    if (r) events.push(r)
  }
  events.sort((a, b) => a.t - b.t)
  const byEvent = new Map<string, Contribution[]>()
  const contributions: Contribution[] = []
  for (const e of events) {
    const c = expandEvent(e, profile)
    byEvent.set(e.id, c)
    contributions.push(...c)
  }
  contributions.sort((a, b) => a.t0 - b.t0)
  const tl = { scenario, profile, events, contributions, byEvent }
  timelineCache.set(key, tl)
  return tl
}

export interface Frame {
  /** Level per region, 0–1. */
  level: Float32Array
  /** Mixed category colour per region (rgb triplets, 0–1). */
  color: Float32Array
  /** Strongest current process per region. */
  process: (ProcessId | null)[]
  /** Event that drives the strongest current process per region. */
  source: (string | null)[]
}

const BASELINE = new Float32Array(REGIONS.map((r) => r.baseline ?? 0))
const CAT_RGB: Record<string, [number, number, number]> = Object.fromEntries(
  Object.entries(CATEGORY).map(([k, v]) => [k, hexToRgb(v.color)]),
)
const NEUTRAL: [number, number, number] = [0.85, 0.82, 0.8]

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function createFrame(): Frame {
  return {
    level: new Float32Array(N_REGIONS),
    color: new Float32Array(N_REGIONS * 3),
    process: new Array(N_REGIONS).fill(null),
    source: new Array(N_REGIONS).fill(null),
  }
}

/** Evaluate all regions at time t (writes into `out`). */
export function evaluate(tl: Timeline, t: number, out: Frame = createFrame()): Frame {
  const pos = new Float32Array(N_REGIONS)
  const sup = new Float32Array(N_REGIONS).fill(1)
  const best = new Float32Array(N_REGIONS)
  const wsum = new Float32Array(N_REGIONS)
  out.color.fill(0)
  out.process.fill(null)
  out.source.fill(null)

  for (const c of tl.contributions) {
    if (c.t0 >= t) break
    const dt = t - c.t0
    if (dt > ATTACK + c.hold + 7 * c.tau) continue
    const x = c.a * envelope(dt, c.hold, c.tau)
    if (x > 0) {
      const xi = Math.min(x, 1)
      pos[c.region] = 1 - (1 - pos[c.region]) * (1 - xi)
      const rgb = CAT_RGB[c.category]
      out.color[c.region * 3] += rgb[0] * xi
      out.color[c.region * 3 + 1] += rgb[1] * xi
      out.color[c.region * 3 + 2] += rgb[2] * xi
      wsum[c.region] += xi
      if (xi > best[c.region]) {
        best[c.region] = xi
        out.process[c.region] = c.process
        out.source[c.region] = c.eventId
      }
    } else if (x < 0) {
      sup[c.region] *= 1 + Math.max(x, -0.95)
      if (-x > best[c.region] && -x > 0.15) {
        best[c.region] = -x
        out.process[c.region] = c.process
        out.source[c.region] = c.eventId
      }
    }
  }
  for (let i = 0; i < N_REGIONS; i++) {
    const b = BASELINE[i]
    out.level[i] = Math.min(1, (b + (1 - b) * pos[i]) * sup[i])
    const w = wsum[i]
    if (w > 1e-4) {
      out.color[i * 3] /= w
      out.color[i * 3 + 1] /= w
      out.color[i * 3 + 2] /= w
    } else {
      out.color[i * 3] = NEUTRAL[0]
      out.color[i * 3 + 1] = NEUTRAL[1]
      out.color[i * 3 + 2] = NEUTRAL[2]
    }
  }
  return out
}

export interface ProcessGroup {
  process: ProcessId
  regions: string[]
  /** Strongest amplitude in the group (negative for suppression). */
  a: number
  /** Earliest onset relative to the event (s). */
  delay: number
  category: Category
}

/**
 * The processes an event sets in motion, grouped and ordered by onset.
 * This is what the log shows instead of a single umbrella label.
 */
export function processGroups(tl: Timeline, eventId: string, minAmp = 0.18): ProcessGroup[] {
  const e = tl.events.find((x) => x.id === eventId)
  const cs = tl.byEvent.get(eventId) ?? []
  if (!e) return []
  // Merge duplicates (same region & process) first.
  const merged = new Map<string, Contribution>()
  for (const c of cs) {
    const k = `${c.regionId}|${c.process}`
    const prev = merged.get(k)
    if (!prev) merged.set(k, { ...c })
    else {
      prev.a = prev.a >= 0 && c.a >= 0 ? 1 - (1 - prev.a) * (1 - Math.min(c.a, 1)) : Math.min(prev.a, c.a)
      prev.t0 = Math.min(prev.t0, c.t0)
    }
  }
  const groups = new Map<string, ProcessGroup>()
  for (const c of merged.values()) {
    if (Math.abs(c.a) < minAmp) continue
    const key = `${c.process}|${c.a < 0 ? '-' : '+'}`
    const g = groups.get(key)
    if (!g) {
      groups.set(key, { process: c.process, regions: [c.regionId], a: c.a, delay: c.t0 - e.t, category: c.category })
    } else {
      if (!g.regions.includes(c.regionId)) g.regions.push(c.regionId)
      if (Math.abs(c.a) > Math.abs(g.a)) g.a = c.a
      g.delay = Math.min(g.delay, c.t0 - e.t)
    }
  }
  return [...groups.values()].sort((a, b) => a.delay - b.delay || Math.abs(b.a) - Math.abs(a.a))
}

/** Index of the latest event at or before t (-1 if none). */
export function currentEventIndex(tl: Timeline, t: number): number {
  let idx = -1
  for (let i = 0; i < tl.events.length; i++) {
    if (tl.events[i].t <= t + 1e-6) idx = i
    else break
  }
  return idx
}
