// The game's own kill-callout atlas
// (game/assets/ux/popups/killcalloutatlas.png, extracted by CommunityDragon).
// UV rectangles and placements come from
// game/clientstates/gameplay/ux/lol/killcallouts/uibase.

import type { KillIcon } from '../types'

export const KILL_ATLAS_URL = '/killfeed/killcalloutatlas.png'
export const KILL_ATLAS_SIZE = { w: 256, h: 128 }

type Rect = [number, number, number, number]

/** [u0, v0, u1, v1] in atlas pixels. */
export const KILL_ICON_UV: Record<KillIcon, Rect> = {
  normal: [5, 96, 33, 125], // KillIconNormal
  streak: [40, 94, 71, 126], // KillIconStreak
  shutdown: [77, 94, 109, 126], // KillIconShutdown / KillIconBounty
}

/** Placement in row units (x from the right edge, y from the slot top), see layout.ts. */
// Sizes and offsets between the three icons from uibase; x measured on screen.
export const KILL_ICON_POS: Record<KillIcon, { x: number; y: number; w: number; h: number }> = {
  normal: { x: 88.5, y: 25, w: 28, h: 29 },
  streak: { x: 91.5, y: 23, w: 31, h: 32 },
  shutdown: { x: 90.5, y: 23, w: 32, h: 32 },
}

/** Grey gradient with bright edges, transparent on the left; tinted by team. */
export const BACKGROUND_UV: Rect = [51, 0, 256, 64]
