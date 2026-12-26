import type { AnimSettings, FeedEntry, StyleSettings, Team } from '../types'
import { otherTeam } from '../types'
import { drawGlyph, type Glyph } from './icons'
import { GAME_PORTRAIT, KILL_ICON_UV } from './killIcons'
import { M, ROW_H, type FeedLayout, type RowLayout } from './layout'
import { rowState, STATIC_ROW } from './timeline'

export const TEAM_COLOR: Record<Team, string> = { blue: '#3d9df3', red: '#ee4a3f' }

const BG: Record<StyleSettings['bg'], string | null> = {
  transparent: null,
  green: '#00ff00',
  blue: '#0000ff',
  magenta: '#ff00ff',
  black: '#000000',
  custom: null,
}

export function backgroundColor(style: StyleSettings): string | null {
  return style.bg === 'custom' ? style.bgCustom : BG[style.bg]
}

const SLIDE_DIST = 46

export interface DrawParams {
  entries: FeedEntry[]
  layout: FeedLayout
  images: Map<string, HTMLImageElement>
  /** The game's kill-callout atlas; vector swords are drawn until it loads. */
  killAtlas: HTMLImageElement | undefined
  style: StyleSettings
  anim: AnimSettings
}

function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function drawPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  size: number,
  color: string,
  border: number,
) {
  const r = size * 0.12
  ctx.save()
  rrect(ctx, x, y, size, size, r)
  ctx.clip()
  if (img) {
    // Data Dragon squares carry a thin dark frame: crop it away.
    const c = img.width * 0.07
    ctx.drawImage(img, c, c, img.width - 2 * c, img.height - 2 * c, x, y, size, size)
  } else {
    ctx.fillStyle = '#1b2431'
    ctx.fillRect(x, y, size, size)
  }
  ctx.restore()
  ctx.lineWidth = border
  ctx.strokeStyle = color
  rrect(ctx, x + border / 2, y + border / 2, size - border, size - border, Math.max(0, r - border / 2))
  ctx.stroke()
}

function drawKillerTile(ctx: CanvasRenderingContext2D, glyph: Glyph, x: number, y: number, size: number, color: string) {
  const g = ctx.createLinearGradient(0, y, 0, y + size)
  g.addColorStop(0, '#202a39')
  g.addColorStop(1, '#0e141d')
  ctx.fillStyle = g
  rrect(ctx, x, y, size, size, size * 0.12)
  ctx.fill()
  drawGlyph(ctx, glyph, x + size * 0.16, y + size * 0.16, size * 0.68, color)
  ctx.lineWidth = 2
  ctx.strokeStyle = color
  rrect(ctx, x + 1, y + 1, size - 2, size - 2, size * 0.12 - 1)
  ctx.stroke()
}

function drawRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: FeedEntry,
  rl: RowLayout,
  images: Map<string, HTMLImageElement>,
  killAtlas: HTMLImageElement | undefined,
  style: StyleSettings,
  alpha: number,
  flash: number,
) {
  const w = rl.width
  const kc = TEAM_COLOR[e.killerTeam]
  const vc = TEAM_COLOR[otherTeam(e.killerTeam)]
  ctx.save()
  ctx.globalAlpha = alpha

  // bar
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetY = 1
  rrect(ctx, x, y, w, ROW_H, M.RADIUS)
  ctx.fillStyle = `rgba(9,13,20,${style.barOpacity})`
  ctx.fill()
  ctx.restore()
  const tint = 0.16 + 0.16 * style.barOpacity
  const g = ctx.createLinearGradient(x, 0, x + w, 0)
  g.addColorStop(0, hexA(kc, tint))
  g.addColorStop(0.42, hexA(kc, 0))
  g.addColorStop(0.58, hexA(vc, 0))
  g.addColorStop(1, hexA(vc, tint))
  rrect(ctx, x, y, w, ROW_H, M.RADIUS)
  ctx.fillStyle = g
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = `rgba(255,255,255,${0.06 + 0.08 * style.barOpacity})`
  rrect(ctx, x + 0.5, y + 0.5, w - 1, ROW_H - 1, M.RADIUS)
  ctx.stroke()

  const py = y + M.PAD

  if (e.killerKind === 'champion') {
    drawPortrait(ctx, images.get(e.killer), x + rl.killerX, py, M.P, kc, 2)
  } else {
    drawKillerTile(ctx, e.killerKind, x + rl.killerX, py, M.P, kc)
  }

  const ay = y + (ROW_H - M.A) / 2
  e.assists.forEach((id, i) => drawPortrait(ctx, images.get(id), x + rl.assistX[i], ay, M.A, kc, 1.5))

  if (killAtlas) {
    // Same size relative to the portraits as in game.
    const [u0, v0, u1, v1] = KILL_ICON_UV[e.killIcon]
    const k = (M.P / GAME_PORTRAIT) * 1.1
    const iw = (u1 - u0) * k
    const ih = (v1 - v0) * k
    ctx.save()
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(killAtlas, u0, v0, u1 - u0, v1 - v0, x + rl.swordX + (M.SW - iw) / 2, y + (ROW_H - ih) / 2, iw, ih)
    ctx.restore()
  } else {
    drawGlyph(ctx, 'swords', x + rl.swordX, y + (ROW_H - M.SW) / 2, M.SW, '#ece4cf')
  }
  drawPortrait(ctx, images.get(e.victim), x + rl.victimX, py, M.P, vc, 2)

  if (flash > 0) {
    rrect(ctx, x, y, w, ROW_H, M.RADIUS)
    ctx.fillStyle = `rgba(255,255,255,${flash})`
    ctx.fill()
  }
  ctx.restore()
}

/**
 * Draws the feed. `t` is the animation time in ms, or null for the static
 * picture with every row visible. The canvas is cleared first; `bg`
 * overrides the style's background (pass null to force transparency).
 */
export function drawFeed(
  ctx: CanvasRenderingContext2D,
  p: DrawParams,
  scale: number,
  t: number | null,
  bg: string | null = backgroundColor(p.style),
) {
  const { layout, style } = p
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  let y = M.MARGIN
  p.entries.forEach((e, i) => {
    const st = t === null ? STATIC_ROW : rowState(i, t, p.anim)
    const rl = layout.rows[i]
    if (st.alpha > 0.002 && rl) {
      const right = style.align === 'right'
      const x0 = right ? layout.width - M.MARGIN - rl.width : M.MARGIN
      const dx = (right ? 1 : -1) * st.slide * SLIDE_DIST
      drawRow(ctx, x0 + dx, y, e, rl, p.images, p.killAtlas, style, st.alpha, st.flash)
    }
    y += st.weight * (ROW_H + M.ROWGAP)
  })
  ctx.restore()
}
