import { ChevronDown } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORY, EMOTIONS, KINDS } from '../data/eventKinds'
import { PROCESSES } from '../data/processes'
import { PROFILE_BY_ID } from '../data/profiles'
import { REGION_BY_ID } from '../data/regions'
import { SCENARIO_BY_ID } from '../data/scenarios'
import { buildTimeline, currentEventIndex, processGroups, type ResolvedEvent, type Timeline } from '../engine/simulate'
import { useApp } from '../state/store'
import { arousalWord, Cite, emotionName, eventColor, fmtTime } from './common'
import { HeartPulse, History, KIND_ICON, TAG_FLAG } from './icons'

interface Row {
  e: ResolvedEvent
  /** The compare profile's version of the same moment (if different). */
  other?: ResolvedEvent | null
  /** Only happens for the compare profile. */
  onlyOther?: boolean
}

function useTimelines() {
  const scenarioId = useApp((s) => s.scenarioId)
  const profileId = useApp((s) => s.profileId)
  const compareId = useApp((s) => s.compareId)
  const sc = SCENARIO_BY_ID[scenarioId]
  const a = useMemo(() => buildTimeline(sc, PROFILE_BY_ID[profileId]), [sc, profileId])
  const b = useMemo(() => (compareId ? buildTimeline(sc, PROFILE_BY_ID[compareId]) : null), [sc, compareId])
  return { a, b }
}

export function EventLog() {
  const { a, b } = useTimelines()
  const idxA = useApp((s) => currentEventIndex(a, s.t))
  const idxB = useApp((s) => (b ? currentEventIndex(b, s.t) : -1))
  const listRef = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const [open, setOpen] = useState<Record<string, boolean>>({})

  const rows: Row[] = useMemo(() => {
    const out: Row[] = []
    const shownA = a.events.slice(0, idxA + 1)
    const byIdB = new Map((b?.events ?? []).map((e) => [e.id, e]))
    for (const e of shownA) {
      if (!b) {
        out.push({ e })
        continue
      }
      const o = byIdB.get(e.id)
      const differs = !o || o.text !== e.text || o.emotion?.label !== e.emotion?.label || o.ruleNotes.length > 0
      out.push({ e, other: differs ? o ?? null : undefined })
    }
    if (b) {
      const idsA = new Set(a.events.map((e) => e.id))
      for (const e of b.events.slice(0, idxB + 1)) if (!idsA.has(e.id)) out.push({ e, onlyOther: true })
      out.sort((x, y) => x.e.t - y.e.t)
    }
    return out
  }, [a, b, idxA, idxB])

  const currentId = rows.length ? rows[rows.length - 1].e.id : null

  // Bring the newest moment's top into view (not the bottom of its expanded details).
  useEffect(() => {
    const el = listRef.current
    if (!el || !stick.current) return
    const cur = el.querySelector<HTMLElement>('.event.is-current')
    if (cur) el.scrollTo({ top: Math.max(0, cur.offsetTop - el.offsetTop - 8), behavior: 'smooth' })
  }, [rows.length])

  const onScroll = () => {
    const el = listRef.current
    if (!el) return
    const cur = el.querySelector<HTMLElement>('.event.is-current')
    // Keep following unless the user scrolled well above the current moment.
    stick.current = !cur || el.scrollTop + el.clientHeight > cur.offsetTop - el.offsetTop + 40
  }

  return (
    <div className="event-log" ref={listRef} onScroll={onScroll}>
      {rows.length === 0 && (
        <div className="log-empty">
          <p>Press play to start the scenario.</p>
          <p className="muted">Each moment appears here as it happens: what is heard, seen, read, thought, remembered and felt, with the brain processes it sets in motion.</p>
        </div>
      )}
      {rows.map((row) => (
        <EventCard
          key={row.e.id + (row.onlyOther ? '-b' : '')}
          row={row}
          tl={row.onlyOther ? b! : a}
          otherTl={b}
          current={row.e.id === currentId}
          expanded={open[row.e.id] ?? row.e.id === currentId}
          onToggle={() => setOpen((o) => ({ ...o, [row.e.id]: !(o[row.e.id] ?? row.e.id === currentId) }))}
        />
      ))}
    </div>
  )
}

function EventCard({
  row,
  tl,
  otherTl,
  current,
  expanded,
  onToggle,
}: {
  row: Row
  tl: Timeline
  otherTl: Timeline | null
  current: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const { e } = row
  const setT = useApp((s) => s.setT)
  const selectRegion = useApp((s) => s.selectRegion)
  const profileId = useApp((s) => s.profileId)
  const compareId = useApp((s) => s.compareId)
  const kind = KINDS[e.kind]
  const Icon = KIND_ICON[e.kind]
  const color = eventColor(e)
  const groups = useMemo(() => processGroups(tl, e.id), [tl, e.id])
  const isMemory = e.kind === 'memory'
  const encoding = isMemory && (tl.byEvent.get(e.id) ?? []).some((c) => c.process === 'encoding')
  const isSpeech = e.kind === 'hear' || e.kind === 'speak'
  const isQuote = isSpeech || e.kind === 'read'
  const thisProfile = PROFILE_BY_ID[row.onlyOther ? compareId! : profileId]
  const otherProfile = compareId ? PROFILE_BY_ID[row.onlyOther ? profileId : compareId] : null

  const intro =
    e.kind === 'emotion' && e.emotion
      ? `“${emotionName(e)}” names the whole pattern. No single region is the ${emotionName(e).toLowerCase()} — each contributes something different:`
      : isMemory
        ? encoding
          ? 'Storing a memory involves several processes at once:'
          : 'Remembering is several processes running together:'
        : 'Happening in parallel, in order of onset:'

  const why = e.why ?? kind.about
  const cites = [...(e.refs ?? []), ...kind.refs, ...(e.emotion ? EMOTIONS[e.emotion.label].refs : [])]

  return (
    <article className={`event${current ? ' is-current' : ''}${row.onlyOther ? ' is-other' : ''}`} style={{ ['--ev' as string]: color }}>
      <div className="event-icon" aria-hidden>
        <Icon size={17} strokeWidth={1.7} />
      </div>
      <div className="event-body">
        <header className="event-head">
          <span className="event-kind">
            {kind.verb}
            {e.speaker && e.speaker !== 'You' && <span className="event-speaker"> · {e.speaker}</span>}
            {e.speaker === 'You' && <span className="event-speaker"> · You</span>}
          </span>
          <button className="event-time" onClick={() => setT(e.t + 0.02)} title="Jump to this moment">
            {fmtTime(e.t)}
          </button>
        </header>
        {row.onlyOther && (
          <div className="only-badge">Only for {thisProfile.short.toLowerCase()}</div>
        )}
        <p className={`event-text${isQuote ? ' is-quote' : ''}${e.kind === 'thought' ? ' is-thought' : ''}${e.kind === 'read' ? ' is-read' : ''}`}>{e.text}</p>
        {e.detail && <p className="event-detail">{e.detail}</p>}

        <div className="flags">
          {e.emotion && (
            <span className="flag flag-emotion" style={{ ['--fl' as string]: CATEGORY[e.emotion.valence >= 0 ? 'emotionPos' : 'emotionNeg'].color }}>
              <HeartPulse size={12} strokeWidth={2} aria-hidden /> {emotionName(e)} · {arousalWord(e.emotion.arousal)}
            </span>
          )}
          {isMemory && (
            <span className="flag flag-memory">
              <History size={12} strokeWidth={2} aria-hidden /> {encoding ? 'Memory · storing' : 'Memory · recall'}
            </span>
          )}
          {(e.tags ?? []).map((t) => {
            const f = TAG_FLAG[t]
            if (!f || (t === 'threat' && e.emotion?.label === 'fear')) return null
            const I = f.icon
            return (
              <span key={t} className="flag">
                <I size={12} strokeWidth={2} aria-hidden /> {f.label}
              </span>
            )
          })}
          {e.isVariant && profileId !== 'typical' && !row.onlyOther && <span className="flag flag-variant">{thisProfile.short}</span>}
        </div>

        {row.other !== undefined && otherProfile && (
          <div className="compare-diff">
            <span className="compare-who">{otherProfile.short}:</span>{' '}
            {row.other === null ? <em>this moment does not happen.</em> : row.other.text !== e.text ? <span>{row.other.text}</span> : <em>same moment, different response strength.</em>}
          </div>
        )}

        <button className={`event-more${expanded ? ' is-open' : ''}`} onClick={onToggle} aria-expanded={expanded}>
          {expanded ? 'Hide brain processes' : `${groups.length} brain processes`}
          <ChevronDown size={14} aria-hidden />
        </button>

        {expanded && (
          <div className="event-detail-panel">
            <p className="proc-intro">{intro}</p>
            <ul className="procs">
              {groups.slice(0, 8).map((g) => (
                <li key={g.process + (g.a < 0 ? '-' : '')} className={g.a < 0 ? 'is-suppressed' : ''}>
                  <span className="proc-dot" style={{ background: CATEGORY[g.category].color }} aria-hidden />
                  <span className="proc-label">{PROCESSES[g.process]}</span>
                  <span className="proc-regions">
                    {g.regions.map((r) => (
                      <button key={r} className="region-chip" onClick={() => selectRegion(r)}>
                        {REGION_BY_ID[r].short}
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <p className="why">
              {why} <Cite ids={cites} />
            </p>
            {e.ruleNotes.length > 0 && (
              <div className="rule-notes">
                <div className="rule-head">Why it differs for {thisProfile.short.toLowerCase()}</div>
                {e.ruleNotes.map((n, i) => (
                  <p key={i}>
                    {n.note} <Cite ids={n.refs} />
                  </p>
                ))}
              </div>
            )}
            {row.other && row.other.ruleNotes.length > 0 && otherProfile && otherTl && (
              <div className="rule-notes is-other">
                <div className="rule-head">For {otherProfile.short.toLowerCase()}</div>
                {row.other.ruleNotes.map((n, i) => (
                  <p key={i}>
                    {n.note} <Cite ids={n.refs} />
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
