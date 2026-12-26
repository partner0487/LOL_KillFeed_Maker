import type { AnnounceState } from './announce/model'

export type Team = 'blue' | 'red'

/** What scored the kill. Only 'champion' uses a champion portrait. */
export type KillerKind = 'champion' | 'turret' | 'minion' | 'monster'

/** The three kill icons the game uses: normal, kill streak, shutdown (bounty). */
export type KillIcon = 'normal' | 'streak' | 'shutdown'

export interface FeedEntry {
  id: string
  killerKind: KillerKind
  /** Data Dragon champion id (e.g. "LeeSin"); used when killerKind is 'champion'. */
  killer: string
  /** Minion type or monster id (see units.ts) for those killer kinds. */
  killerUnit: string
  /** Team of the killer. The victim is always on the other team. */
  killerTeam: Team
  /** Up to 4 champion ids. */
  assists: string[]
  victim: string
  killIcon: KillIcon
}

export type BgMode = 'transparent' | 'green' | 'blue' | 'magenta' | 'black' | 'custom'

export interface StyleSettings {
  bg: BgMode
  bgCustom: string
  /** Multiplier on the background's opacity; 1 = as in game. */
  bgAlpha: number
  /** Output scale relative to the game's 1600×1200 UI units (1080p = 0.9). */
  exportScale: number
}

export interface AnimSettings {
  /** ms between two rows appearing. */
  interval: number
  /** ms a row stays fully visible (or the final linger when keep is on). */
  hold: number
  /** Rows never fade out. */
  keep: boolean
  fps: number
}

export type Tab = 'feed' | 'announce'

export interface AppState {
  tab: Tab
  entries: FeedEntry[]
  style: StyleSettings
  anim: AnimSettings
  announce: AnnounceState
}

export const KILLER_KINDS: KillerKind[] = ['champion', 'turret', 'minion', 'monster']
export const KILL_ICONS: KillIcon[] = ['normal', 'streak', 'shutdown']
export const MAX_ASSISTS = 4

/** The game scales its HUD with screen height against a 1200-pixel reference. */
export const RESOLUTIONS = [
  { label: '1080p', scale: 0.9 },
  { label: '1440p', scale: 1.2 },
  { label: '4K', scale: 1.8 },
]

export const otherTeam = (t: Team): Team => (t === 'blue' ? 'red' : 'blue')
