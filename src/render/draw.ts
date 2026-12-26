import type { AnimSettings, FeedEntry, StyleSettings, Team } from '../types'
import { drawGlyph, type Glyph } from './icons'
import { BACKGROUND_UV, KILL_ICON_POS, KILL_ICON_UV } from './killIcons'
import { G, type FeedLayout, type RowLayout } from './layout'
import { rowState, STATIC_ROW } from './timeline'
import { unitImageKey, unitMapKey } from '../units'

/**
 * Tint multiplied into the background texture, by the killer's team
 * ('blue' = ally kill, 'red' = enemy kill). The game hard-codes these; both
 * were fitted to in-game screenshots (blue to two ally kills, red to one
 * enemy kill over a dark background).
 */
export const TEAM_TINT: Record<Team, string> = { blue: '#4a88ba', red: '#c84338' }

/** The white frame texture is tinted almost black in game. */
const FRAME_COLOR = '#04061a'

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

const SLIDE_DIST = 60

export interface DrawParams {
  entries: FeedEntry[]
  layout: FeedLayout
  images: Map<string, HTMLImageElement>
  /** The game's kill-callout atlas; simple shapes are drawn until it loads. */
  killAtlas: HTMLImageElement | undefined
  style: StyleSettings
  anim: AnimSettings
}

// Background texture multiplied by a colour, at the atlas' native size.
const tintCache = new Map<string, HTMLCanvasElement>()
function tintedBackground(atlas: HTMLImageElement, color: string): HTMLCanvasElement {
  const key = `${atlas.src}|${color}`
  let c = tintCache.get(key)
  if (c) return c
  const [u0, v0, u1, v1] = BACKGROUND_UV
  c = document.createElement('canvas')
  c.width = u1 - u0
  c.height = v1 - v0
  const ctx = c.getContext('2d')!
  ctx.drawImage(atlas, u0, v0, c.width, c.height, 0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, c.width, c.height)
  // multiply leaves the colour opaque: take the alpha back from the texture
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(atlas, u0, v0, c.width, c.height, 0, 0, c.width, c.height)
  tintCache.set(key, c)
  return c
}

function drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.lineWidth = G.FRAME
  ctx.strokeStyle = FRAME_COLOR
  ctx.strokeRect(x + G.FRAME / 2, y + G.FRAME / 2, size - G.FRAME, size - G.FRAME)
}

/** A framed square: portrait inside a frame of the given outer size. */
function drawPortrait(ctx: CanvasRenderingContext2D, img: HTMLImageElement | undefined, x: number, y: number, size: number) {
  const inner = size - 2 * G.FRAME
  const px = x + G.FRAME
  const py = y + G.FRAME
  if (img) {
    // Data Dragon squares carry a thin dark rim: crop it away.
    const c = img.width * 0.05
    ctx.drawImage(img, c, c, img.width - 2 * c, img.height - 2 * c, px, py, inner, inner)
  } else {
    ctx.fillStyle = '#121a26'
    ctx.fillRect(px, py, inner, inner)
  }
  drawFrame(ctx, x, y, size)
}

function drawKillerTile(ctx: CanvasRenderingContext2D, glyph: Glyph, x: number, y: number, size: number, team: Team) {
  const inner = size - 2 * G.FRAME
  const g = ctx.createLinearGradient(0, y, 0, y + size)
  g.addColorStop(0, '#1d2736')
  g.addColorStop(1, '#0b1018')
  ctx.fillStyle = g
  ctx.fillRect(x + G.FRAME, y + G.FRAME, inner, inner)
  const gs = inner * 0.7
  drawGlyph(ctx, glyph, x + (size - gs) / 2, y + (size - gs) / 2, gs, team === 'blue' ? '#6fb8ff' : '#ff7a6e')
  drawFrame(ctx, x, y, size)
}

function drawRow(
  ctx: CanvasRenderingContext2D,
  right: number,
  top: number,
  e: FeedEntry,
  p: DrawParams,
  alpha: number,
  flash: number,
) {
  const { killAtlas, images, style } = p
  ctx.save()
  ctx.globalAlpha = alpha

  // background
  const bx = right - G.BG.x
  const by = top + G.BG.y
  ctx.save()
  ctx.globalAlpha = alpha * style.bgAlpha
  if (killAtlas) {
    ctx.drawImage(tintedBackground(killAtlas, TEAM_TINT[e.killerTeam]), bx, by, G.BG.w, G.BG.h)
    if (flash > 0) {
      ctx.globalAlpha = alpha * flash
      ctx.drawImage(tintedBackground(killAtlas, '#ffffff'), bx, by, G.BG.w, G.BG.h)
    }
  } else {
    const g = ctx.createLinearGradient(bx, 0, right, 0)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, TEAM_TINT[e.killerTeam])
    ctx.fillStyle = g
    ctx.fillRect(bx, by, G.BG.w, G.BG.h)
  }
  ctx.restore()

  // assists, Assister0 next to the killer
  e.assists.forEach((id, i) => {
    drawPortrait(ctx, images.get(id), right - G.ASSIST.x - G.ASSIST.step * i, top + G.ASSIST.y, G.ASSIST.size)
  })

  const kx = right - G.KILLER.x
  const ky = top + G.KILLER.y
  const unitKey = unitImageKey(e.killerKind, e.killerUnit, e.killerTeam)
  if (e.killerKind === 'champion') drawPortrait(ctx, images.get(e.killer), kx, ky, G.KILLER.size)
  else if (unitKey) drawPortrait(ctx, images.get(unitMapKey(unitKey)), kx, ky, G.KILLER.size)
  else drawKillerTile(ctx, 'executed', kx, ky, G.KILLER.size, e.killerTeam)

  const pos = KILL_ICON_POS[e.killIcon]
  if (killAtlas) {
    const [u0, v0, u1, v1] = KILL_ICON_UV[e.killIcon]
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(killAtlas, u0, v0, u1 - u0, v1 - v0, right - pos.x, top + pos.y, pos.w, pos.h)
  } else {
    drawGlyph(ctx, 'swords', right - pos.x, top + pos.y, pos.w, '#ece4cf')
  }

  drawPortrait(ctx, images.get(e.victim), right - G.TARGET.x, top + G.TARGET.y, G.TARGET.size)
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
  let top = G.MARGIN
  p.entries.forEach((e, i) => {
    const st = t === null ? STATIC_ROW : rowState(i, t, p.anim)
    const rl: RowLayout | undefined = layout.rows[i]
    if (st.alpha > 0.002 && rl) {
      const rightAlign = style.align === 'right'
      const right = rightAlign ? layout.width - G.MARGIN : G.MARGIN + rl.width
      const dx = (rightAlign ? 1 : -1) * st.slide * SLIDE_DIST
      drawRow(ctx, right + dx, top, e, p, st.alpha, st.flash)
    }
    top += st.weight * G.PITCH
  })
  ctx.restore()
}
