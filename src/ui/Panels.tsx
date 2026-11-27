import { useEffect, useMemo, useState } from 'react'
import { processLabel } from '../data/processes'
import { PROFILES, PROFILE_BY_ID } from '../data/profiles'
import { REGIONS } from '../data/regions'
import { SCENARIO_BY_ID } from '../data/scenarios'
import { buildTimeline, evaluate } from '../engine/simulate'
import { useApp } from '../state/store'
import { Cite, RefList } from './common'

/** Live per-region levels, sampled at ~8 Hz to keep React work small. */
export function useLiveLevels() {
  const scenarioId = useApp((s) => s.scenarioId)
  const profileId = useApp((s) => s.profileId)
  const compareId = useApp((s) => s.compareId)
  const sc = SCENARIO_BY_ID[scenarioId]
  const a = useMemo(() => buildTimeline(sc, PROFILE_BY_ID[profileId]), [sc, profileId])
  const b = useMemo(() => (compareId ? buildTimeline(sc, PROFILE_BY_ID[compareId]) : null), [sc, compareId])
  const [snap, setSnap] = useState(() => ({ a: evaluate(a, useApp.getState().t), b: b ? evaluate(b, useApp.getState().t) : null }))
  useEffect(() => {
    const tick = () => {
      const t = useApp.getState().t
      setSnap({ a: evaluate(a, t), b: b ? evaluate(b, t) : null })
    }
    tick()
    const id = setInterval(tick, 125)
    return () => clearInterval(id)
  }, [a, b])
  return snap
}

export function RegionsPanel() {
  const { a, b } = useLiveLevels()
  const compareId = useApp((s) => s.compareId)
  const profileId = useApp((s) => s.profileId)
  const selectRegion = useApp((s) => s.selectRegion)
  const rows = REGIONS.map((r, i) => ({ r, i, la: a.level[i], lb: b ? b.level[i] : 0 }))
    .filter((x) => Math.max(x.la, x.lb) > 0.12)
    .sort((x, y) => Math.max(y.la, y.lb) - Math.max(x.la, x.lb))
    .slice(0, 14)

  return (
    <div className="regions-panel">
      <p className="panel-hint">
        Regions engaged right now, with what each is contributing. Tap one for its function, evidence and sources.
      </p>
      {compareId && (
        <div className="cmp-key">
          <span><i className="ka" /> {PROFILE_BY_ID[profileId].short}</span>
          <span><i className="kb" /> {PROFILE_BY_ID[compareId].short}</span>
        </div>
      )}
      {rows.length === 0 && <p className="muted small">Quiet moment — only resting (default-mode) activity.</p>}
      <ul className="region-rows">
        {rows.map(({ r, i, la, lb }) => (
          <li key={r.id}>
            <button className="region-row" onClick={() => selectRegion(r.id)}>
              <span className="rr-top">
                <span className="rr-name">{r.name}</span>
                <span className="rr-val">{Math.round(la * 100)}</span>
              </span>
              <span className="rr-bar">
                <span className="rr-fill" style={{ width: `${la * 100}%` }} />
              </span>
              {b && (
                <span className="rr-bar is-b">
                  <span className="rr-fill" style={{ width: `${lb * 100}%` }} />
                </span>
              )}
              <span className="rr-proc">{processLabel(a.process[i] ?? b?.process[i] ?? undefined, r.id)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PersonPanel() {
  const profileId = useApp((s) => s.profileId)
  const compareId = useApp((s) => s.compareId)
  const { setProfile, setCompare } = useApp.getState()
  const p = PROFILE_BY_ID[profileId]
  const q = compareId ? PROFILE_BY_ID[compareId] : null

  return (
    <div className="person-panel">
      <label className="field">
        <span>Whose brain</span>
        <select value={profileId} onChange={(e) => setProfile(e.target.value)}>
          {PROFILES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Compare with</span>
        <select value={compareId ?? ''} onChange={(e) => setCompare(e.target.value || null)}>
          <option value="">No comparison</option>
          {PROFILES.filter((x) => x.id !== profileId).map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <ProfileCard id={p.id} />
      {q && <ProfileCard id={q.id} secondary />}
    </div>
  )
}

function ProfileCard({ id, secondary }: { id: string; secondary?: boolean }) {
  const p = PROFILE_BY_ID[id]
  return (
    <section className={`profile-card${secondary ? ' is-b' : ''}`}>
      <h3>{p.name}</h3>
      <p>{p.description}</p>
      {p.rules.length > 0 && (
        <>
          <h4>What changes in the model</h4>
          <ul className="rules">
            {p.rules.map((r, i) => (
              <li key={i}>
                {r.note} <Cite ids={r.refs} />
              </li>
            ))}
          </ul>
        </>
      )}
      {p.caveat && <p className="caveat">{p.caveat}</p>}
      <details>
        <summary>Sources</summary>
        <RefList ids={p.refs} compact />
      </details>
    </section>
  )
}
