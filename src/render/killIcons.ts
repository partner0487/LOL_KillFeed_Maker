// Kill icons from the game's own kill-callout atlas
// (game/assets/ux/popups/killcalloutatlas.png, extracted by CommunityDragon).
// UV rectangles and sizes come from
// game/clientstates/gameplay/ux/lol/killcallouts/uibase (KillIconNormal/Streak/Bounty).

import type { KillIcon } from '../types'

export const KILL_ATLAS_URL = '/killfeed/killcalloutatlas.png'
export const KILL_ATLAS_SIZE = { w: 256, h: 128 }

/** [u0, v0, u1, v1] in atlas pixels. */
export const KILL_ICON_UV: Record<KillIcon, [number, number, number, number]> = {
  normal: [5, 96, 33, 125],
  streak: [40, 94, 71, 126],
  shutdown: [77, 94, 109, 126],
}

/** In-game portraits are 46 px; icons are drawn relative to that. */
export const GAME_PORTRAIT = 46
