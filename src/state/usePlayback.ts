import { useEffect } from 'react'
import { SCENARIO_BY_ID } from '../data/scenarios'
import { useApp } from './store'

/** Advances scenario time while playing. */
export function usePlayback() {
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const s = useApp.getState()
      if (s.playing) {
        const dur = SCENARIO_BY_ID[s.scenarioId].duration
        const t = s.t + dt * s.speed
        if (t >= dur) s.setPlaying(false)
        s.setT(Math.min(t, dur))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
}
