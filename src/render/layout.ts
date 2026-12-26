import type { FeedEntry } from '../types'

/** Base metrics in CSS pixels at scale 1. */
export const M = {
  PAD: 5, // inside the bar
  P: 38, // killer / victim portrait
  A: 22, // assist portrait
  AG: 3, // gap between assists
  SW: 30, // kill glyph
  GAP: 8, // gap between parts
  ROWGAP: 6, // between rows
  MARGIN: 14, // around the whole feed
  RADIUS: 6,
}

export const ROW_H = M.P + 2 * M.PAD

export interface RowLayout {
  width: number
  killerX: number
  assistX: number[]
  swordX: number
  victimX: number
}

export interface FeedLayout {
  rows: RowLayout[]
  width: number
  height: number
}

export function layoutRow(entry: FeedEntry): RowLayout {
  let x = M.PAD
  const killerX = x
  x += M.P
  const assistX: number[] = []
  if (entry.assists.length) {
    x += M.AG + 1
    for (let i = 0; i < entry.assists.length; i++) {
      assistX.push(x)
      x += M.A + M.AG
    }
    x -= M.AG
  }
  x += M.GAP
  const swordX = x
  x += M.SW + M.GAP
  const victimX = x
  x += M.P + M.PAD
  return { width: x, killerX, assistX, swordX, victimX }
}

export function computeLayout(entries: FeedEntry[]): FeedLayout {
  const rows = entries.map(layoutRow)
  const maxW = rows.reduce((m, r) => Math.max(m, r.width), 0)
  const n = Math.max(rows.length, 1)
  return {
    rows,
    width: Math.max(maxW, 220) + 2 * M.MARGIN,
    height: n * ROW_H + (n - 1) * M.ROWGAP + 2 * M.MARGIN,
  }
}
