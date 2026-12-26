import type { FeedEntry } from '../types'

// In-game kill callout geometry. Sizes come from
// game/clientstates/gameplay/ux/lol/killcallouts/uibase (KillCallout0) and are
// UI pixels of the 1600×1200 reference screen. The spacing in that file
// (row pitch 70, background 64 high, killer→victim 88) is tighter than what
// the game actually shows, so positions are measured from an in-game
// screenshot instead, in the same units (portrait frame = 50).
// x is the distance of an element's LEFT edge from the row's RIGHT edge
// (the HUD is anchored to the right); y is measured from the slot top.
export const G = {
  PITCH: 78.5,
  BG: { x: 222, y: 1, w: 222, h: 72 },
  KILLER: { x: 152, y: 13, size: 50 },
  TARGET: { x: 56, y: 13, size: 50 },
  // Assister0 is nearest the killer; bottoms line up with the killer's
  ASSIST: { x: 194, y: 30, size: 33, step: 39 },
  FRAME: 2, // frame border; portraits sit inside it
  MARGIN: 8,
}

export interface RowLayout {
  /** From the left-most element to the right edge. */
  width: number
}

export interface FeedLayout {
  rows: RowLayout[]
  width: number
  height: number
}

export function rowWidth(assists: number): number {
  return assists ? Math.max(G.BG.w, G.ASSIST.x + G.ASSIST.step * (assists - 1)) : G.BG.w
}

export function computeLayout(entries: FeedEntry[]): FeedLayout {
  const rows = entries.map((e) => ({ width: rowWidth(e.assists.length) }))
  const maxW = rows.reduce((m, r) => Math.max(m, r.width), G.BG.w)
  const n = Math.max(rows.length, 1)
  return {
    rows,
    width: maxW + 2 * G.MARGIN,
    height: n * G.PITCH + 2 * G.MARGIN,
  }
}
