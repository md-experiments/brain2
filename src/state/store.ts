import { create } from 'zustand'
import { SCENARIOS } from '../data/scenarios'

export type HemiView = 'both' | 'L' | 'R'
export type ColorMode = 'heat' | 'process'
export type MobileTab = 'events' | 'regions' | 'person'

interface AppState {
  scenarioId: string
  profileId: string
  /** Second profile shown side by side, or null. */
  compareId: string | null
  t: number
  playing: boolean
  speed: number
  hemi: HemiView
  glass: boolean
  labels: boolean
  colorMode: ColorMode
  selectedRegion: string | null
  focusEvent: string | null
  mobileTab: MobileTab
  aboutOpen: boolean

  setScenario: (id: string) => void
  setProfile: (id: string) => void
  setCompare: (id: string | null) => void
  setT: (t: number) => void
  setPlaying: (p: boolean) => void
  setSpeed: (s: number) => void
  setHemi: (h: HemiView) => void
  toggleGlass: () => void
  toggleLabels: () => void
  setColorMode: (m: ColorMode) => void
  selectRegion: (id: string | null) => void
  setFocusEvent: (id: string | null) => void
  setMobileTab: (t: MobileTab) => void
  setAbout: (o: boolean) => void
}

export const useApp = create<AppState>((set) => ({
  scenarioId: SCENARIOS[0].id,
  profileId: 'typical',
  compareId: null,
  t: 0,
  playing: false,
  speed: 1,
  hemi: 'both',
  glass: false,
  labels: true,
  colorMode: 'heat',
  selectedRegion: null,
  focusEvent: null,
  mobileTab: 'events',
  aboutOpen: false,

  setScenario: (id) => set({ scenarioId: id, t: 0, playing: true, focusEvent: null }),
  setProfile: (id) => set((s) => ({ profileId: id, compareId: s.compareId === id ? null : s.compareId })),
  setCompare: (id) => set({ compareId: id }),
  setT: (t) => set({ t }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setHemi: (hemi) => set({ hemi }),
  toggleGlass: () => set((s) => ({ glass: !s.glass })),
  toggleLabels: () => set((s) => ({ labels: !s.labels })),
  setColorMode: (colorMode) => set({ colorMode }),
  selectRegion: (selectedRegion) => set({ selectedRegion }),
  setFocusEvent: (focusEvent) => set({ focusEvent }),
  setMobileTab: (mobileTab) => set({ mobileTab }),
  setAbout: (aboutOpen) => set({ aboutOpen }),
}))
