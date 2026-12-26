import { RESOLUTIONS, type AnimSettings, type AppState, type FeedEntry, type KillIcon, type StyleSettings } from './types'

const KEY = 'lkf-state-v1'

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

export const defaultStyle: StyleSettings = {
  align: 'right',
  bg: 'transparent',
  bgCustom: '#00ff00',
  bgAlpha: 1,
  exportScale: 0.9,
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
    killerUnit: '',
    killerTeam: 'blue',
    assists: [],
    victim: '',
    killIcon: 'normal',
    ...partial,
  }
}

export function sampleEntries(): FeedEntry[] {
  return [
    newEntry({ killer: 'Ahri', assists: ['LeeSin'], victim: 'Zed' }),
    newEntry({ killer: 'Jinx', assists: ['Thresh'], victim: 'Yasuo' }),
    newEntry({ killer: 'Jinx', assists: ['Thresh', 'Ahri'], victim: 'Lux', killIcon: 'streak' }),
    newEntry({ killerTeam: 'red', killer: 'Yasuo', victim: 'Jinx', killIcon: 'shutdown' }),
    newEntry({ killerKind: 'turret', killerTeam: 'red', victim: 'LeeSin' }),
  ]
}

/** Version 0.1 stored a text tag ("highlight"); map it to the kill icon it implied. */
function migrate(e: Partial<FeedEntry> & { highlight?: string }): Partial<FeedEntry> {
  const { highlight, ...rest } = e
  if (rest.killIcon) return rest
  const killIcon: KillIcon =
    highlight === 'shutdown'
      ? 'shutdown'
      : highlight && ['double', 'triple', 'quadra', 'penta'].includes(highlight)
        ? 'streak'
        : 'normal'
  return { ...rest, killIcon }
}

function migrateStyle(saved: Partial<StyleSettings> & { barOpacity?: number } = {}): StyleSettings {
  // 0.1 had barOpacity and free 1×–3× scales; the game look starts fresh.
  const { barOpacity: _old, ...rest } = saved
  void _old
  const style = { ...defaultStyle, ...rest }
  if (!RESOLUTIONS.some((r) => r.scale === style.exportScale)) style.exportScale = defaultStyle.exportScale
  return style
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as Partial<AppState>
      return {
        entries: Array.isArray(s.entries) ? s.entries.map((e) => newEntry(migrate(e))) : sampleEntries(),
        style: migrateStyle(s.style),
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
