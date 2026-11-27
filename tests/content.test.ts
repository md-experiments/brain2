import { describe, expect, it } from 'vitest'
import { EMOTIONS, KINDS, TAG_RULES } from '../src/data/eventKinds'
import { DEFAULT_PROCESS, PROCESSES } from '../src/data/processes'
import { PROFILES, PROFILE_BY_ID } from '../src/data/profiles'
import { REFERENCES } from '../src/data/references'
import { REGIONS, REGION_BY_ID } from '../src/data/regions'
import { SCENARIOS } from '../src/data/scenarios'
import type { Activation } from '../src/data/types'
import { buildTimeline, evaluate, processGroups } from '../src/engine/simulate'

function allActivations(): { where: string; act: Activation }[] {
  const out: { where: string; act: Activation }[] = []
  for (const [k, v] of Object.entries(KINDS)) v.template.forEach((act) => out.push({ where: `kind:${k}`, act }))
  for (const [k, v] of Object.entries(EMOTIONS)) v.template.forEach((act) => out.push({ where: `emotion:${k}`, act }))
  for (const [k, v] of Object.entries(TAG_RULES)) v!.add.forEach((act) => out.push({ where: `tag:${k}`, act }))
  for (const p of PROFILES) for (const r of p.rules) (r.add ?? []).forEach((act) => out.push({ where: `profile:${p.id}`, act }))
  for (const s of SCENARIOS)
    for (const e of s.events) {
      ;(e.add ?? []).forEach((act) => out.push({ where: `${s.id}/${e.id}`, act }))
      for (const [pid, v] of Object.entries(e.variants ?? {})) (v.add ?? []).forEach((act) => out.push({ where: `${s.id}/${e.id}/${pid}`, act }))
    }
  return out
}

describe('content integrity', () => {
  it('region ids are unique and fit the shader slot budget', () => {
    const ids = REGIONS.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeLessThan(63)
  })

  it('every activation targets a known region and a known process', () => {
    for (const { where, act } of allActivations()) {
      expect(REGION_BY_ID[act.r], `${where} → ${act.r}`).toBeDefined()
      if (act.p) expect(PROCESSES[act.p], `${where} → process ${act.p}`).toBeDefined()
    }
  })

  it('every template activation names what the region is doing', () => {
    for (const { where, act } of allActivations()) {
      if (where.startsWith('kind:') || where.startsWith('emotion:') || where.startsWith('tag:')) {
        expect(act.p, `${where} → ${act.r} has no process`).toBeDefined()
      }
    }
  })

  it('every region has a default process', () => {
    for (const r of REGIONS) expect(DEFAULT_PROCESS[r.id], r.id).toBeDefined()
  })

  it('every cited reference exists in the bibliography', () => {
    const cited = new Set<string>()
    REGIONS.forEach((r) => r.refs.forEach((x) => cited.add(x)))
    Object.values(KINDS).forEach((k) => k.refs.forEach((x) => cited.add(x)))
    Object.values(EMOTIONS).forEach((k) => k.refs.forEach((x) => cited.add(x)))
    PROFILES.forEach((p) => {
      p.refs.forEach((x) => cited.add(x))
      p.rules.forEach((r) => r.refs.forEach((x) => cited.add(x)))
    })
    SCENARIOS.forEach((sc) => sc.events.forEach((e) => (e.refs ?? []).forEach((x) => cited.add(x))))
    for (const id of cited) expect(REFERENCES[id], id).toBeDefined()
  })

  it('every reference has a DOI', () => {
    for (const r of Object.values(REFERENCES)) expect(r.doi, r.id).toMatch(/^10\./)
  })

  it('scenario events are ordered, in range, and reference real profiles', () => {
    for (const s of SCENARIOS) {
      let last = -Infinity
      for (const e of s.events) {
        expect(e.t, `${s.id}/${e.id}`).toBeGreaterThanOrEqual(last)
        expect(e.t).toBeLessThan(s.duration)
        last = e.t
        expect(KINDS[e.kind]).toBeDefined()
        for (const pid of [...Object.keys(e.variants ?? {}), ...(e.only ?? []), ...(e.except ?? [])])
          expect(PROFILE_BY_ID[pid], `${s.id}/${e.id} → ${pid}`).toBeDefined()
        if (e.kind === 'emotion') expect(e.emotion, `${s.id}/${e.id} emotion needs details`).toBeDefined()
      }
      expect(new Set(s.events.map((e) => e.id)).size).toBe(s.events.length)
    }
  })
})

describe('engine', () => {
  const conv = SCENARIOS.find((s) => s.id === 'conversation')!
  const peak = (profileId: string, region: string, t0: number, t1: number) => {
    const tl = buildTimeline(conv, PROFILE_BY_ID[profileId])
    const idx = REGIONS.findIndex((r) => r.id === region)
    let m = 0
    for (let t = t0; t <= t1; t += 0.1) m = Math.max(m, evaluate(tl, t).level[idx])
    return m
  }

  it('levels stay within [0, 1] for every scenario and profile', () => {
    for (const s of SCENARIOS)
      for (const p of PROFILES) {
        const tl = buildTimeline(s, p)
        for (let t = 0; t < s.duration; t += 0.5) {
          const f = evaluate(tl, t)
          for (const x of f.level) {
            expect(x).toBeGreaterThanOrEqual(0)
            expect(x).toBeLessThanOrEqual(1)
          }
        }
      }
  })

  it('high trait anxiety amplifies the amygdala response to criticism', () => {
    expect(peak('anxious', 'amygdala', 18, 30)).toBeGreaterThan(peak('typical', 'amygdala', 18, 30) * 1.1)
  })

  it('a skilled reappraiser shows a smaller amygdala response', () => {
    expect(peak('regulator', 'amygdala', 18, 30)).toBeLessThan(peak('typical', 'amygdala', 18, 30))
  })

  it('reappraisal lowers amygdala activity relative to just before it', () => {
    const tl = buildTimeline(conv, PROFILE_BY_ID.typical)
    const idx = REGIONS.findIndex((r) => r.id === 'amygdala')
    const before = evaluate(tl, 38.9).level[idx]
    const after = evaluate(tl, 41.5).level[idx]
    expect(after).toBeLessThan(before)
  })

  it('an emotion is decomposed into several distinct processes, not one label', () => {
    const tl = buildTimeline(conv, PROFILE_BY_ID.typical)
    const groups = processGroups(tl, 'c7')
    expect(groups.length).toBeGreaterThanOrEqual(4)
    expect(new Set(groups.map((g) => g.process)).size).toBe(groups.length)
  })

  it('profile-only events appear only for that profile', () => {
    const r = buildTimeline(conv, PROFILE_BY_ID.ruminative).events.map((e) => e.id)
    const t = buildTimeline(conv, PROFILE_BY_ID.typical).events.map((e) => e.id)
    expect(r).toContain('c11r')
    expect(t).not.toContain('c11r')
  })
})
