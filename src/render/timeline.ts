import type { AnimSettings } from '../types'

export const LEAD = 300 // ms before the first row
export const SLIDE = 280 // slide-in
export const FLASH = 380 // white flash on arrival
export const FADE = 450 // fade-out
export const COLLAPSE = 220 // rows below move up
const TAIL = 300

export interface RowState {
  alpha: number
  /** 0 = in place, 1 = fully pushed out to the side. */
  slide: number
  /** How much vertical space the row takes, 0..1. */
  weight: number
  flash: number
}

export const STATIC_ROW: RowState = { alpha: 1, slide: 0, weight: 1, flash: 0 }

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeOutCubic = (p: number) => 1 - (1 - p) ** 3
const easeInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)

export const appearAt = (i: number, anim: AnimSettings) => LEAD + i * anim.interval

export function totalDuration(n: number, anim: AnimSettings): number {
  if (n === 0) return 1000
  const last = appearAt(n - 1, anim) + SLIDE
  return Math.round(anim.keep ? last + anim.hold : last + anim.hold + FADE + COLLAPSE + TAIL)
}

export function rowState(i: number, t: number, anim: AnimSettings): RowState {
  const start = appearAt(i, anim)
  if (t < start) return { alpha: 0, slide: 1, weight: 0, flash: 0 }
  const since = t - start
  const p = easeOutCubic(clamp01(since / SLIDE))
  const flash = Math.max(0, 1 - since / FLASH) * 0.35
  if (anim.keep) return { alpha: p, slide: 1 - p, weight: p, flash }

  const end = start + SLIDE + anim.hold
  if (t < end) return { alpha: p, slide: 1 - p, weight: p, flash }
  const fade = clamp01((t - end) / FADE)
  if (fade < 1) return { alpha: 1 - fade, slide: 0, weight: 1, flash: 0 }
  const c = clamp01((t - end - FADE) / COLLAPSE)
  return { alpha: 0, slide: 0, weight: 1 - easeInOut(c), flash: 0 }
}
