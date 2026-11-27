import { Columns2, Layers, Tags } from 'lucide-react'
import { CATEGORY } from '../data/eventKinds'
import { PROFILE_BY_ID } from '../data/profiles'
import { useApp, type HemiView } from '../state/store'
import type { BrainAssets } from '../three/assets'
import { BrainCanvas } from '../three/BrainCanvas'

const HEMIS: { id: HemiView; label: string; title: string }[] = [
  { id: 'both', label: 'Both', title: 'Both hemispheres (outer surface)' },
  { id: 'L', label: 'Left', title: 'Left hemisphere, inner (medial) surface' },
  { id: 'R', label: 'Right', title: 'Right hemisphere, inner (medial) surface' },
]

export function Stage({ assets, error }: { assets: BrainAssets | null; error: string | null }) {
  const hemi = useApp((s) => s.hemi)
  const glass = useApp((s) => s.glass)
  const labels = useApp((s) => s.labels)
  const colorMode = useApp((s) => s.colorMode)
  const profileId = useApp((s) => s.profileId)
  const compareId = useApp((s) => s.compareId)
  const { setHemi, toggleGlass, toggleLabels, setColorMode, setCompare, setMobileTab } = useApp.getState()

  return (
    <section className="stage" aria-label="3D brain">
      <div className="stage-toolbar">
        <div className="seg" role="group" aria-label="Hemisphere">
          {HEMIS.map((h) => (
            <button key={h.id} className={hemi === h.id ? 'is-on' : ''} onClick={() => setHemi(h.id)} title={h.title}>
              {h.label}
            </button>
          ))}
        </div>
        <button className={`tog${glass ? ' is-on' : ''}`} onClick={toggleGlass} aria-label="See-through" title="Make the cortex translucent to see deep structures">
          <Layers size={14} aria-hidden /> <span className="tog-text">See-through</span>
        </button>
        <button className={`tog${labels ? ' is-on' : ''}`} onClick={toggleLabels} aria-label="Labels" title="Label active regions with what they are doing">
          <Tags size={14} aria-hidden /> <span className="tog-text">Labels</span>
        </button>
        <div className="seg seg-color" role="group" aria-label="Colour by">
          <button className={colorMode === 'heat' ? 'is-on' : ''} onClick={() => setColorMode('heat')} title="Colour by strength of engagement">
            Strength
          </button>
          <button className={colorMode === 'process' ? 'is-on' : ''} onClick={() => setColorMode('process')} title="Colour by the kind of process driving each region">
            Process
          </button>
        </div>
        <button
          className={`tog${compareId ? ' is-on' : ''}`}
          onClick={() => {
            if (compareId) setCompare(null)
            else {
              setCompare(profileId === 'sensitive' ? 'typical' : 'sensitive')
              setMobileTab('person')
            }
          }}
          title="Show two different people side by side"
          aria-label="Compare two people"
        >
          <Columns2 size={14} aria-hidden /> <span className="tog-text">Compare</span>
        </button>
      </div>

      <div className={`stage-views${compareId ? ' is-compare' : ''}`}>
        {error ? (
          <div className="stage-msg">
            <p>Could not load the 3D brain.</p>
            <p className="muted">{error}</p>
          </div>
        ) : !assets ? (
          <div className="stage-msg">
            <div className="spinner" aria-hidden />
            <p className="muted">Loading brain model…</p>
          </div>
        ) : (
          <>
            <BrainCanvas assets={assets} profileId={profileId} id="A" caption={compareId ? PROFILE_BY_ID[profileId].short : undefined} />
            {compareId && <BrainCanvas assets={assets} profileId={compareId} id="B" caption={PROFILE_BY_ID[compareId].short} />}
          </>
        )}
      </div>

      <button
        className="legend"
        onClick={() => setColorMode(colorMode === 'heat' ? 'process' : 'heat')}
        title="Switch colouring between strength and process type"
        aria-label={`Colour legend. Currently colouring by ${colorMode === 'heat' ? 'strength' : 'process'}; tap to switch.`}
      >
        {colorMode === 'heat' ? (
          <>
            <span className="legend-title">Modelled engagement</span>
            <span className="legend-bar" aria-hidden />
            <span className="legend-scale">
              <span>low</span>
              <span>high</span>
            </span>
          </>
        ) : (
          <div className="legend-cats">
            {Object.entries(CATEGORY).map(([k, c]) => (
              <span key={k}>
                <i style={{ background: c.color }} />
                {c.label}
              </span>
            ))}
          </div>
        )}
        <span className="legend-switch">Tap to colour by {colorMode === 'heat' ? 'process' : 'strength'}</span>
      </button>
    </section>
  )
}
