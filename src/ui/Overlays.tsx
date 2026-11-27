import { X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { PROCESSES, processLabel } from '../data/processes'
import { PROFILE_BY_ID } from '../data/profiles'
import { REFERENCES } from '../data/references'
import { NETWORK_LABEL, REGION_BY_ID, REGION_INDEX } from '../data/regions'
import { SCENARIO_BY_ID } from '../data/scenarios'
import { buildTimeline } from '../engine/simulate'
import { useApp } from '../state/store'
import { EvidenceBadge, fmtTime, RefList } from './common'
import { useLiveLevels } from './Panels'

function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
}

export function RegionSheet() {
  const id = useApp((s) => s.selectedRegion)
  const selectRegion = useApp((s) => s.selectRegion)
  const close = () => selectRegion(null)
  useEscape(close)
  if (!id) return null
  return <RegionSheetBody id={id} onClose={close} />
}

function RegionSheetBody({ id, onClose }: { id: string; onClose: () => void }) {
  const r = REGION_BY_ID[id]
  const scenarioId = useApp((s) => s.scenarioId)
  const profileId = useApp((s) => s.profileId)
  const setT = useApp((s) => s.setT)
  const live = useLiveLevels()
  const tl = useMemo(() => buildTimeline(SCENARIO_BY_ID[scenarioId], PROFILE_BY_ID[profileId]), [scenarioId, profileId])
  const idx = REGION_INDEX[id]

  // Moments in this scenario that engage the region, and what it does in each.
  const moments = useMemo(() => {
    const out: { t: number; text: string; process: string }[] = []
    for (const e of tl.events) {
      const cs = (tl.byEvent.get(e.id) ?? []).filter((c) => c.regionId === id && c.a > 0.25)
      if (!cs.length) continue
      const top = cs.sort((x, y) => y.a - x.a)[0]
      out.push({ t: e.t, text: e.text, process: PROCESSES[top.process] })
    }
    return out
  }, [tl, id])

  const lv = live.a.level[idx]
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={r.name} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <div>
            <div className="sheet-kicker">{r.where}</div>
            <h2>{r.name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <div className="sheet-body">
          <div className="chips">
            <EvidenceBadge level={r.evidence} />
            {r.networks.map((n) => (
              <span key={n} className="chip">
                {NETWORK_LABEL[n]}
              </span>
            ))}
          </div>
          <p className="lead">{r.role}</p>
          {r.detail && <p className="muted">{r.detail}</p>}
          {r.caveat && <p className="caveat">{r.caveat}</p>}
          <div className="now-box">
            <div className="now-label">Right now</div>
            {lv > 0.1 ? (
              <p>
                <strong>{Math.round(lv * 100)}%</strong> modelled engagement — {processLabel(live.a.process[idx] ?? undefined, id)}.
              </p>
            ) : (
              <p className="muted">Not notably engaged at this moment.</p>
            )}
          </div>
          {moments.length > 0 && (
            <>
              <h3>In this scenario</h3>
              <ul className="moments">
                {moments.map((m, i) => (
                  <li key={i}>
                    <button className="event-time" onClick={() => setT(m.t + 0.02)}>
                      {fmtTime(m.t)}
                    </button>
                    <span>
                      <span className="m-proc">{m.process}</span> — {m.text}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3>Sources</h3>
          <RefList ids={r.refs} />
        </div>
      </aside>
    </div>
  )
}

export function AboutModal() {
  const open = useApp((s) => s.aboutOpen)
  const setAbout = useApp((s) => s.setAbout)
  const close = () => setAbout(false)
  useEscape(close)
  if (!open) return null
  const allRefs = Object.values(REFERENCES)
    .sort((a, b) => a.authors.localeCompare(b.authors))
    .map((r) => r.id)
  return (
    <div className="sheet-backdrop" onClick={close}>
      <aside className="sheet sheet-wide" role="dialog" aria-modal="true" aria-label="Method and limits" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <div>
            <div className="sheet-kicker">How this works</div>
            <h2>Method &amp; limits</h2>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <div className="sheet-body prose">
          <p className="lead">
            This is an <strong>evidence-informed model</strong>, not a recording. Nobody's brain is being measured: each moment in the story recruits regions according to what neuroimaging, lesion and
            electrophysiology studies report, on average, for that kind of experience.
          </p>

          <h3>Processes, not labels</h3>
          <p>
            Experiences like <em>anger</em> or <em>remembering</em> are not located in one place. Meta-analyses find no brain region that is specific to a single emotion; emotions and memories are
            patterns of distinct processes running in parallel. So every region is labelled with <em>what it is doing</em> in that moment — the amygdala "flags relevance", the hypothalamus "raises
            heart rate &amp; stress hormones", the insula "turns body signals into a feeling" — never with the umbrella name of the event.
          </p>

          <h3>Anatomy</h3>
          <p>
            The cortex is FreeSurfer's <em>fsaverage</em> template — an average of 40 brains — at ~41,000 vertices per hemisphere, with sulcal-depth shading. Regions are defined with the
            Desikan-Killiany atlas and FreeSurfer's cytoarchitectonic (Brodmann) labels, sharpened around peak coordinates reported in the literature. Every coordinate is automatically checked to land
            within 12&nbsp;mm of its intended location. Deep structures (amygdala, hippocampus, thalamus, striatum, cerebellum, brainstem) come from fsaverage's automated segmentation; a few small
            brainstem nuclei are drawn at approximate positions.
          </p>

          <h3>Timing</h3>
          <p>
            The order of activations follows the processing cascade (sensory → association → limbic/prefrontal), but time is stretched so it can be seen. Real cortical responses unfold over tens to
            hundreds of milliseconds; the fMRI signal behind most of these findings peaks 4–6 seconds later.
          </p>

          <h3>Different people</h3>
          <p>
            Profiles adjust how strongly and how long specific processes respond, based on group-level differences (for example, larger amygdala and insula responses in high trait anxiety). Where a difference is a modelling assumption rather than a direct finding — such as how long a response lasts — the profile note says so. Profiles
            describe tendencies across study samples, not individuals, and are not diagnostic.
          </p>

          <h3>Reading the colours</h3>
          <p>
            "Strength" uses an fMRI-style heat scale of <em>modelled, relative</em> engagement. "Process" colours each region by the kind of process driving it. Seeing a region light up does not
            license the reverse inference that a particular mental state is present — most regions take part in many processes.
          </p>

          <h3>Evidence ratings</h3>
          <p>
            Each region carries a rating — <strong>strong</strong>, <strong>moderate</strong> or <strong>debated</strong> — for how well established its functional role is, plus caveats where the
            literature disagrees (e.g. whether "social pain" really shares circuitry with physical pain).
          </p>

          <h3>Data</h3>
          <p className="muted">
            Template brain, atlases and segmentation: FreeSurfer fsaverage (Fischl et al. 1999, 2002; Desikan et al. 2006), retrieved via MNE-Python and converted by <code>scripts/build_brain_data.py</code>.
            Every reference below was checked against Crossref and PubMed.
          </p>

          <h3>References</h3>
          <RefList ids={allRefs} />
        </div>
      </aside>
    </div>
  )
}
