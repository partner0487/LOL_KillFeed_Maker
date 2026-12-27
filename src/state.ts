import { defaultAnnounce, migrateAnnounce } from './announce/model'
import {
  RESOLUTIONS,
  SOUND_CHOICES,
  type AnimSettings,
  type AppState,
  type FeedEntry,
  type KillIcon,
  type SoundSettings,
  type StyleSettings,
} from './types'

const KEY = 'lkf-state-v1'

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

export const defaultStyle: StyleSettings = {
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

export const defaultSound: SoundSettings = {
  enabled: true,
  volume: 0.35,
}

function migrateSound(s: Partial<SoundSettings> = {}): SoundSettings {
  const volume = typeof s.volume === 'number' ? Math.min(1, Math.max(0, s.volume)) : defaultSound.volume
  return { enabled: typeof s.enabled === 'boolean' ? s.enabled : defaultSound.enabled, volume }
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
    sound: 'auto',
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
function migrate(e: Omit<Partial<FeedEntry>, 'killerKind'> & { highlight?: string; killerKind?: string }): Partial<FeedEntry> {
  const { highlight, killerKind, ...raw } = e
  // "executed" was removed: such rows become champion kills to fill in again
  const rest: Partial<FeedEntry> = { ...raw }
  if (killerKind && killerKind !== 'executed') rest.killerKind = killerKind as FeedEntry['killerKind']
  // Atakhan was removed from the monsters
  if (rest.killerUnit?.startsWith('atakhan')) rest.killerUnit = 'baron'
  if (rest.sound && !SOUND_CHOICES.includes(rest.sound)) delete rest.sound
  if (rest.killIcon) return rest
  const killIcon: KillIcon =
    highlight === 'shutdown'
      ? 'shutdown'
      : highlight && ['double', 'triple', 'quadra', 'penta'].includes(highlight)
        ? 'streak'
        : 'normal'
  return { ...rest, killIcon }
}

function migrateStyle(saved: Partial<StyleSettings> & { barOpacity?: number; align?: string } = {}): StyleSettings {
  // 0.1 had barOpacity, left/right alignment and free 1×–3× scales.
  const { barOpacity: _old, align: _align, ...rest } = saved
  void _old
  void _align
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
        tab: s.tab === 'announce' ? 'announce' : 'feed',
        entries: Array.isArray(s.entries) ? s.entries.map((e) => newEntry(migrate(e))) : sampleEntries(),
        style: migrateStyle(s.style),
        anim: { ...defaultAnim, ...s.anim },
        sound: migrateSound(s.sound),
        announce: migrateAnnounce(s.announce),
      }
    }
  } catch {
    // corrupted storage: fall back to defaults
  }
  return {
    tab: 'feed',
    entries: sampleEntries(),
    style: defaultStyle,
    anim: defaultAnim,
    sound: defaultSound,
    announce: defaultAnnounce,
  }
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // storage full or disabled: nothing to do
  }
}
