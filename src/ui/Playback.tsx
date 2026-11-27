import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { useMemo } from 'react'
import { PROFILE_BY_ID } from '../data/profiles'
import { SCENARIO_BY_ID } from '../data/scenarios'
import { buildTimeline } from '../engine/simulate'
import { useApp } from '../state/store'
import { eventColor, fmtTime } from './common'

const SPEEDS = [0.5, 1, 1.5, 2]

export function Playback() {
  const scenarioId = useApp((s) => s.scenarioId)
  const profileId = useApp((s) => s.profileId)
  const playing = useApp((s) => s.playing)
  const speed = useApp((s) => s.speed)
  const t = useApp((s) => s.t)
  const { setT, setPlaying, setSpeed } = useApp.getState()
  const sc = SCENARIO_BY_ID[scenarioId]
  const tl = useMemo(() => buildTimeline(sc, PROFILE_BY_ID[profileId]), [sc, profileId])
  const dur = sc.duration

  const step = (dir: 1 | -1) => {
    const times = tl.events.map((e) => e.t)
    if (dir > 0) {
      const next = times.find((x) => x > t + 0.05)
      if (next !== undefined) setT(next + 0.02)
    } else {
      const prev = [...times].reverse().find((x) => x < t - 0.6)
      setT(prev !== undefined ? prev + 0.02 : 0)
    }
  }

  const toggle = () => {
    if (!playing && t >= dur - 0.01) setT(0)
    setPlaying(!playing)
  }

  return (
    <div className="playback">
      <button className="pb-main" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? <Pause size={20} fill="currentColor" strokeWidth={0} /> : <Play size={20} fill="currentColor" strokeWidth={0} />}
      </button>
      <div className="pb-steps">
        <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous moment" title="Previous moment">
          <SkipBack size={16} />
        </button>
        <button className="icon-btn" onClick={() => step(1)} aria-label="Next moment" title="Next moment">
          <SkipForward size={16} />
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            setT(0)
            setPlaying(true)
          }}
          aria-label="Restart"
          title="Restart"
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <div className="pb-track">
        <div className="pb-ticks" aria-hidden>
          {tl.events.map((e) => (
            <span
              key={e.id}
              className={`pb-tick${e.t <= t ? ' is-past' : ''}`}
              style={{ left: `${(e.t / dur) * 100}%`, background: eventColor(e) }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={dur}
          step={0.01}
          value={t}
          aria-label="Scenario time"
          onChange={(ev) => setT(Number(ev.target.value))}
          style={{ ['--p' as string]: `${(t / dur) * 100}%` }}
        />
      </div>
      <span className="pb-time">
        {fmtTime(t)}
        <span className="muted"> / {fmtTime(dur)}</span>
      </span>
      <button className="pb-speed" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} title="Playback speed">
        {speed}×
      </button>
    </div>
  )
}
