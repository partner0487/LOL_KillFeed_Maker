export type Team = 'blue' | 'red'

/** What scored the kill. Only 'champion' uses a champion portrait. */
export type KillerKind = 'champion' | 'turret' | 'minion' | 'monster' | 'executed'

export type Highlight =
  | 'none'
  | 'firstBlood'
  | 'double'
  | 'triple'
  | 'quadra'
  | 'penta'
  | 'shutdown'
  | 'ace'

export interface FeedEntry {
  id: string
  killerKind: KillerKind
  /** Data Dragon champion id (e.g. "LeeSin"); used when killerKind is 'champion'. */
  killer: string
  /** Team of the killer. The victim is always on the other team. */
  killerTeam: Team
  /** Up to 4 champion ids. */
  assists: string[]
  victim: string
  highlight: Highlight
}

export type BgMode = 'transparent' | 'green' | 'blue' | 'magenta' | 'black' | 'custom'

export interface StyleSettings {
  align: 'right' | 'left'
  bg: BgMode
  bgCustom: string
  /** Opacity of the dark bar behind each row, 0..1. */
  barOpacity: number
  showHighlight: boolean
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

export interface AppState {
  entries: FeedEntry[]
  style: StyleSettings
  anim: AnimSettings
}

export const KILLER_KINDS: KillerKind[] = ['champion', 'turret', 'minion', 'monster', 'executed']
export const HIGHLIGHTS: Highlight[] = [
  'none',
  'firstBlood',
  'double',
  'triple',
  'quadra',
  'penta',
  'shutdown',
  'ace',
]
export const MAX_ASSISTS = 4

export const otherTeam = (t: Team): Team => (t === 'blue' ? 'red' : 'blue')
