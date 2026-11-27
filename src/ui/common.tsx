import { ExternalLink } from 'lucide-react'
import { CATEGORY, EMOTIONS, KINDS } from '../data/eventKinds'
import { REFERENCES } from '../data/references'
import { EVIDENCE_LABEL } from '../data/regions'
import type { Evidence, ScenarioEvent } from '../data/types'

export function fmtTime(t: number) {
  const m = Math.floor(t / 60)
  const s = Math.floor(t % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function eventColor(e: ScenarioEvent): string {
  if (e.kind === 'emotion' && e.emotion) return CATEGORY[e.emotion.valence >= 0 ? 'emotionPos' : 'emotionNeg'].color
  return CATEGORY[KINDS[e.kind].category].color
}

export function arousalWord(a: number) {
  return a >= 0.7 ? 'high arousal' : a >= 0.4 ? 'moderate arousal' : 'low arousal'
}

export function emotionName(e: ScenarioEvent) {
  return e.emotion ? EMOTIONS[e.emotion.label].label : ''
}

export function RefList({ ids, compact }: { ids: string[]; compact?: boolean }) {
  const uniq = [...new Set(ids)].filter((id) => REFERENCES[id])
  if (!uniq.length) return null
  return (
    <ol className={`refs${compact ? ' refs-compact' : ''}`}>
      {uniq.map((id) => {
        const r = REFERENCES[id]
        return (
          <li key={id}>
            <span className="ref-authors">{r.authors}</span> ({r.year}). {r.title}. <em>{r.journal}</em>
            {r.volume ? ` ${r.volume}` : ''}
            {r.pages ? `:${r.pages}` : ''}.{' '}
            {r.doi && (
              <a href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer">
                doi <ExternalLink size={11} aria-hidden />
              </a>
            )}
            {r.note && <span className="ref-note"> {r.note}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function Cite({ ids }: { ids: string[] }) {
  const uniq = [...new Set(ids)].filter((id) => REFERENCES[id])
  if (!uniq.length) return null
  return (
    <span className="cite">
      {uniq.map((id, i) => {
        const r = REFERENCES[id]
        const first = r.authors.split(',')[0].split(' ')[0]
        const more = r.authors.includes(',') ? (r.authors.split(',').length > 2 || r.authors.includes('et al') ? ' et al.' : ` & ${r.authors.split(',')[1].trim().split(' ')[0]}`) : ''
        return (
          <a key={id} href={r.doi ? `https://doi.org/${r.doi}` : undefined} target="_blank" rel="noreferrer" title={`${r.title} — ${r.journal} (${r.year})`}>
            {first}
            {more} {r.year}
            {i < uniq.length - 1 ? '; ' : ''}
          </a>
        )
      })}
    </span>
  )
}

export function EvidenceBadge({ level }: { level: Evidence }) {
  const e = EVIDENCE_LABEL[level]
  return (
    <span className={`evidence evidence-${level}`} title={e.hint}>
      <span className="evidence-dots" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      {e.label}
    </span>
  )
}
