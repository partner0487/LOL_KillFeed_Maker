import type { AnimSettings, AppState, FeedEntry, StyleSettings } from './types'

const KEY = 'lkf-state-v1'

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

export const defaultStyle: StyleSettings = {
  align: 'right',
  bg: 'transparent',
  bgCustom: '#00ff00',
  barOpacity: 0.82,
  showHighlight: true,
  exportScale: 2,
}

export const defaultAnim: AnimSettings = {
  interval: 800,
  hold: 3000,
  keep: false,
  fps: 60,
}

export function newEntry(partial: Partial<FeedEntry> = {}): FeedEntry {
  return {
    id: newId(),
    killerKind: 'champion',
    killer: '',
    killerTeam: 'blue',
    assists: [],
    victim: '',
    highlight: 'none',
    ...partial,
  }
}

export function sampleEntries(): FeedEntry[] {
  return [
    newEntry({ killer: 'Ahri', assists: ['LeeSin'], victim: 'Zed', highlight: 'firstBlood' }),
    newEntry({ killer: 'Jinx', assists: ['Thresh'], victim: 'Yasuo' }),
    newEntry({ killer: 'Jinx', assists: ['Thresh', 'Ahri'], victim: 'Lux', highlight: 'double' }),
    newEntry({ killerKind: 'turret', killerTeam: 'red', victim: 'LeeSin' }),
  ]
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as Partial<AppState>
      return {
        entries: Array.isArray(s.entries) ? s.entries.map((e) => newEntry({ ...e })) : sampleEntries(),
        style: { ...defaultStyle, ...s.style },
        anim: { ...defaultAnim, ...s.anim },
      }
    }
  } catch {
    // corrupted storage: fall back to defaults
  }
  return { entries: sampleEntries(), style: defaultStyle, anim: defaultAnim }
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // storage full or disabled: nothing to do
  }
}
