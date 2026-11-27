import { Activity, Info, ListTree, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PROFILE_BY_ID } from '../data/profiles'
import { SCENARIOS, SCENARIO_BY_ID } from '../data/scenarios'
import { useApp, type MobileTab } from '../state/store'
import { usePlayback } from '../state/usePlayback'
import { loadAssets, type BrainAssets } from '../three/assets'
import { EventLog } from './EventLog'
import { AboutModal, RegionSheet } from './Overlays'
import { PersonPanel, RegionsPanel } from './Panels'
import { Playback } from './Playback'
import { Stage } from './Stage'

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const h = () => setM(mq.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [q])
  return m
}

function applyUrlState() {
  const q = new URLSearchParams(location.search)
  const st: Partial<ReturnType<typeof useApp.getState>> = {}
  const s = q.get('s')
  if (s && SCENARIO_BY_ID[s]) st.scenarioId = s
  const p = q.get('p')
  if (p && PROFILE_BY_ID[p]) st.profileId = p
  const c = q.get('c')
  if (c && PROFILE_BY_ID[c]) st.compareId = c
  if (q.get('t')) st.t = Number(q.get('t'))
  const h = q.get('hemi')
  if (h === 'L' || h === 'R' || h === 'both') st.hemi = h
  if (q.get('glass')) st.glass = true
  if (q.get('mode') === 'process') st.colorMode = 'process'
  const play = q.get('play')
  if (play !== null) st.playing = play !== '0' && play !== 'false'
  const tab = q.get('tab')
  if (tab === 'events' || tab === 'regions' || tab === 'person') st.mobileTab = tab
  useApp.setState(st)
}

function ScenarioPicker() {
  const scenarioId = useApp((s) => s.scenarioId)
  const setScenario = useApp((s) => s.setScenario)
  return (
    <div className="scenario-picker">
      <label className="field">
        <span>Scenario</span>
        <select value={scenarioId} onChange={(e) => setScenario(e.target.value)}>
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <p className="scenario-blurb">{SCENARIO_BY_ID[scenarioId].blurb}</p>
    </div>
  )
}

const TABS: { id: MobileTab; label: string; icon: typeof ListTree }[] = [
  { id: 'events', label: 'Events', icon: ListTree },
  { id: 'regions', label: 'Regions', icon: Activity },
  { id: 'person', label: 'Person', icon: UserRound },
]

export function App() {
  const [assets, setAssets] = useState<BrainAssets | null>(null)
  const [error, setError] = useState<string | null>(null)
  const wide = useMedia('(min-width: 1180px)')
  const tab = useApp((s) => s.mobileTab)
  const setTab = useApp((s) => s.setMobileTab)
  const profileId = useApp((s) => s.profileId)
  const setAbout = useApp((s) => s.setAbout)
  usePlayback()

  useEffect(() => {
    applyUrlState()
    loadAssets()
      .then(setAssets)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  // Keyboard: space = play/pause, ←/→ = previous/next moment.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (e.code === 'Space') {
        e.preventDefault()
        const s = useApp.getState()
        s.setPlaying(!s.playing)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const leftTabs = wide ? TABS.filter((t) => t.id === 'events') : TABS

  return (
    <div className={`app${wide ? ' is-wide' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" aria-hidden />
          <span className="brand-name">NeuroTrace</span>
          <span className="brand-sub">experience, mapped onto the brain</span>
        </div>
        <div className="topbar-right">
          <span className="who-pill" title="Whose brain is shown">
            <UserRound size={14} aria-hidden /> {PROFILE_BY_ID[profileId].short}
          </span>
          <button className="link-btn" onClick={() => setAbout(true)}>
            <Info size={15} aria-hidden /> <span>Method &amp; limits</span>
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="col-stage">
          <Stage assets={assets} error={error} />
          <Playback />
        </section>

        <section className="col-log">
          {!wide && (
            <nav className="tabs" role="tablist">
              {leftTabs.map((t) => {
                const I = t.icon
                return (
                  <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'is-on' : ''} onClick={() => setTab(t.id)}>
                    <I size={15} aria-hidden /> {t.label}
                  </button>
                )
              })}
            </nav>
          )}
          {(wide || tab === 'events') && (
            <div className="pane pane-events">
              <ScenarioPicker />
              <EventLog />
            </div>
          )}
          {!wide && tab === 'regions' && (
            <div className="pane pane-scroll">
              <RegionsPanel />
            </div>
          )}
          {!wide && tab === 'person' && (
            <div className="pane pane-scroll">
              <PersonPanel />
            </div>
          )}
        </section>

        {wide && (
          <aside className="col-side">
            <div className="side-block">
              <h2 className="side-title">Active regions</h2>
              <RegionsPanel />
            </div>
            <div className="side-block">
              <h2 className="side-title">Person</h2>
              <PersonPanel />
            </div>
          </aside>
        )}
      </main>
      <RegionSheet />
      <AboutModal />
    </div>
  )
}
