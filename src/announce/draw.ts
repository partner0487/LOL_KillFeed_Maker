// Draws the centre-screen announcement. Pieces, positions and sizes are the
// game's own: the atlas game/assets/ux/announcements/announcementicons.png and
// the layout clientstates/gameplay/ux/announcementbanners/classicbase
// (1600×1200 UI units, anchored on the screen's top centre), both extracted by
// CommunityDragon. The game moves the two portraits to the sides of the text;
// first blood, pentakill and ace show only the killer, in the top icon slot
// above the text (without a decoration, text and underline then sit lower);
// everything else stays where the layout puts it.

import { backgroundColor } from '../render/draw'
import type { StyleSettings, Team } from '../types'
import { findObjective, isSolo, type AnnounceState, type AnnounceType, type Underline } from './model'

export const ANNOUNCE_ATLAS_URL = '/announce/announcementicons.png'

type UV = [number, number, number, number]
type Rect = [number, number, number, number] // x, y, w, h

const CX = 800
/** Middle of the text box (y 149, height 50). */
const CY = 174

const RING_UV: UV = [0, 0, 80, 80]
const RING = 80
const RING_Y = 134
/** Round portrait inside the ring (the game's content box is 66×65). */
const CONTENT_R = 33
/** Space between the text and each ring. */
const TEXT_PAD = 6

/** Team-coloured half rings, by side and team (blue = ally). */
const GLOW_UV: Record<'left' | 'right', Record<Team, UV>> = {
  left: { blue: [80, 0, 166, 94], red: [166, 0, 252, 94] },
  right: { blue: [338, 0, 424, 94], red: [252, 0, 338, 94] },
}
const GLOW_W = 86
const GLOW_H = 94
const GLOW_Y = 127

/** The layout's top icon group (pentakill, ace): one portrait above the text. */
const TOP_RING: Rect = [761, 65, 80, 80]
const TOP_GLOW_RECT: Rect = [754, 56, 94, 86]
const TOP_GLOW_UV: Record<Team, UV> = { blue: [576, 236, 670, 322], red: [482, 236, 576, 322] }

/**
 * With a top portrait and no decoration (first blood, ace) the game shows text
 * and underline lower, measured on an in-game first blood: text centre 200,
 * underline line 234 (the layout gives 174 and 204).
 */
const TOP_TEXT_SHIFT = 28

const UNDERLINE_RECT: Rect = [630, 198, 340, 57]
const UNDERLINE_V: Record<Underline, number> = {
  blue: 0,
  purple: 57,
  red: 114,
  teal: 171,
  gold: 228,
  orange: 285,
  silver: 342,
}

const OBJECTIVE_RECT: Rect = [748, 44, 105, 105]

/** Multi-kill decorations (they carry their own line: no underline). */
const DECOR: Partial<Record<AnnounceType, Record<Team, { uv: UV; rect: Rect }>>> = {
  double: {
    blue: { uv: [674, 371, 1010, 575], rect: [630, 72, 336, 204] },
    red: { uv: [313, 369, 648, 573], rect: [631, 72, 335, 204] },
  },
  triple: {
    blue: { uv: [670, 568, 1024, 722], rect: [624, 102, 354, 154] },
    red: { uv: [266, 819, 623, 1025], rect: [621, 71, 357, 206] },
  },
  quadra: {
    blue: { uv: [645, 735, 1024, 880], rect: [610, 110, 379, 145] },
    red: { uv: [645, 880, 1024, 1024], rect: [610, 111, 379, 144] },
  },
  penta: {
    blue: { uv: [0, 554, 439, 845], rect: [580, 37, 439, 291] },
    red: { uv: [0, 109, 439, 400], rect: [580, 37, 439, 291] },
  },
}

/** Font sizes of the game's font descriptions (AnnouncementMajor, ...Pentakill, ...OnAce, ...Epic). */
const FONT_SIZE: Record<AnnounceType, number> = {
  slain: 24,
  firstBlood: 24,
  double: 24,
  triple: 24,
  quadra: 24,
  penta: 30,
  shutdown: 24,
  ace: 30,
  objective: 24,
}
/** Game font sizes are given against a smaller reference than the 1200-unit UI. */
const FONT_SCALE = 1.5
/** AnnouncementMajor / Epic cast a shadow; Pentakill and OnAce do not. */
const HAS_SHADOW: Partial<Record<AnnounceType, boolean>> = { penta: false, ace: false }

/** assets/ux/fonts/announcementtexture.png, the gold fill of the text, top to bottom. */
const TEXT_FILL = ['#f9e4c0', '#efd7ad', '#dec394', '#ceae7b', '#c39b60']

const MARGIN = 6

const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/

/**
 * The game's fonts (Beaufort for LOL, FZXHYSZK for zh_tw) are Riot's own:
 * free look-alikes from Google Fonts stand in for them.
 */
export function announceFont(text: string, size: number): string {
  return CJK.test(text)
    ? `500 ${size}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`
    : `700 ${size}px "Cinzel", "Times New Roman", serif`
}

export const fontSizeOf = (type: AnnounceType) => FONT_SIZE[type] * FONT_SCALE

/** Resolves once the web font for this text is ready (or failed to load). */
export function ensureFont(text: string, type: AnnounceType): Promise<unknown> {
  if (!('fonts' in document)) return Promise.resolve()
  return document.fonts.load(announceFont(text, fontSizeOf(type)), text).catch(() => undefined)
}

// ---------- animation (first version, timing guessed: no in-game recording yet) ----------

/** Pop-in, hold and fade-out, in ms. */
export const ANN_IN = 800
export const ANN_HOLD = 2800
export const ANN_OUT = 450
/** The voice starts a moment after the banner. */
export const VOICE_AT = 100

/** Animation length: the usual hold, longer when the voice line needs it. */
export function announceDuration(voiceSeconds = 0): number {
  return Math.max(ANN_IN + ANN_HOLD + ANN_OUT, Math.ceil(VOICE_AT + voiceSeconds * 1000 + 150))
}

interface Frame {
  alpha: number
  /** Whole banner, around the text centre. */
  scale: number
  /** Underline / decoration revealed from the middle outwards, 0..1. */
  line: number
  text: number
  portrait: number
  /** White flash over the text. */
  flash: number
}

const STATIC: Frame = { alpha: 1, scale: 1, line: 1, text: 1, portrait: 1, flash: 0 }
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeOut = (v: number) => 1 - (1 - clamp01(v)) ** 3

function announceFrame(t: number, total: number): Frame {
  const out = clamp01((t - (total - ANN_OUT)) / ANN_OUT)
  return {
    alpha: easeOut(t / 400) * (1 - out),
    scale: 0.9 + 0.1 * easeOut(t / ANN_IN),
    line: easeOut((t - 80) / 700),
    text: easeOut((t - 200) / 550),
    portrait: easeOut((t - 280) / 600),
    flash: Math.max(0, 1 - Math.abs(t - 650) / 450) * 0.55,
  }
}

export interface AnnounceParams {
  announce: AnnounceState
  text: string
  images: Map<string, HTMLImageElement>
  atlas: HTMLImageElement | undefined
  style: StyleSettings
  /** Bumped when a web font finishes loading, so the picture is redrawn. */
  fontTick: number
}

export const objectiveMapKey = (id: string) => `ann:${id}`

interface Layout {
  textWidth: number
  /** Vertical shift of text and underline. */
  dy: number
  size: number
  leftRing: number
  rightRing: number
  /** Bounds of everything drawn, in UI units. */
  x: number
  y: number
  width: number
  height: number
}

let measureCtx: CanvasRenderingContext2D | null = null

const shifted = ([x, y, w, h]: Rect, dy: number): Rect => [x, y + dy, w, h]

export function announceLayout(p: AnnounceParams): Layout {
  const { announce: a, text } = p
  const size = fontSizeOf(a.type)
  measureCtx ??= document.createElement('canvas').getContext('2d')
  let textWidth = text.length * size * 0.8
  if (measureCtx) {
    measureCtx.font = announceFont(text, size)
    textWidth = measureCtx.measureText(text).width
  }
  const leftRing = CX - textWidth / 2 - TEXT_PAD - RING
  const rightRing = CX + textWidth / 2 + TEXT_PAD
  const decor = DECOR[a.type]?.[a.team]
  const dy = a.type !== 'objective' && isSolo(a.type) && !decor ? TOP_TEXT_SHIFT : 0

  const rects: Rect[] = [[CX - textWidth / 2 - 4, CY + dy - size * 0.75, textWidth + 8, size * 1.5]]
  if (a.type === 'objective') {
    rects.push(OBJECTIVE_RECT, UNDERLINE_RECT)
  } else if (isSolo(a.type)) {
    rects.push(TOP_RING, TOP_GLOW_RECT)
    rects.push(decor ? decor.rect : shifted(UNDERLINE_RECT, dy))
  } else {
    rects.push([leftRing - 9, GLOW_Y, GLOW_W, GLOW_H], [rightRing + 1, GLOW_Y, GLOW_W, GLOW_H])
    const decor = DECOR[a.type]?.[a.team]
    rects.push(decor ? decor.rect : UNDERLINE_RECT)
  }
  const x0 = Math.min(...rects.map((r) => r[0])) - MARGIN
  const y0 = Math.min(...rects.map((r) => r[1])) - MARGIN
  const x1 = Math.max(...rects.map((r) => r[0] + r[2])) + MARGIN
  const y1 = Math.max(...rects.map((r) => r[1] + r[3])) + MARGIN
  return { textWidth, dy, size, leftRing, rightRing, x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

function drawAtlas(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, uv: UV, rect: Rect) {
  let [u0, v0, u1, v1] = uv
  let [x, y, w, h] = rect
  // a few layout UVs run past the 1024×1024 atlas: clip them, keeping the scale
  const sx = w / (u1 - u0)
  const sy = h / (v1 - v0)
  if (u0 < 0) (x -= u0 * sx), (w += u0 * sx), (u0 = 0)
  if (v0 < 0) (y -= v0 * sy), (h += v0 * sy), (v0 = 0)
  if (u1 > atlas.width) (w -= (u1 - atlas.width) * sx), (u1 = atlas.width)
  if (v1 > atlas.height) (h -= (v1 - atlas.height) * sy), (v1 = atlas.height)
  ctx.drawImage(atlas, u0, v0, u1 - u0, v1 - v0, x, y, w, h)
}

function drawRoundImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement | undefined, cx: number, cy: number, r: number, crop: number) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.clip()
  if (img) {
    const c = img.width * crop
    ctx.drawImage(img, c, c, img.width - 2 * c, img.height - 2 * c, cx - r, cy - r, 2 * r, 2 * r)
  } else {
    ctx.fillStyle = '#0d1520'
    ctx.fill()
  }
  ctx.restore()
}

/** Reveals what fn draws inside rect from its middle outwards (k = 0..1). */
function reveal(ctx: CanvasRenderingContext2D, rect: Rect, k: number, fn: () => void) {
  if (k <= 0) return
  const [x, y, w, h] = rect
  ctx.save()
  ctx.globalAlpha *= k
  ctx.beginPath()
  ctx.rect(x + (w * (1 - k)) / 2, y - 20, w * k, h + 40)
  ctx.clip()
  fn()
  ctx.restore()
}

/** Scales what fn draws around (cx, cy) and fades it with k. */
function popIn(ctx: CanvasRenderingContext2D, cx: number, cy: number, k: number, from: number, fn: () => void) {
  if (k <= 0) return
  const s = from + (1 - from) * k
  ctx.save()
  ctx.globalAlpha *= k
  ctx.translate(cx, cy)
  ctx.scale(s, s)
  ctx.translate(-cx, -cy)
  fn()
  ctx.restore()
}

function drawPortrait(ctx: CanvasRenderingContext2D, p: AnnounceParams, id: string, ringX: number, side: 'left' | 'right', team: Team) {
  drawRoundImage(ctx, p.images.get(id), ringX + RING / 2, RING_Y + RING / 2, CONTENT_R, 0.08)
  if (!p.atlas) return
  const gx = side === 'left' ? ringX - 9 : ringX + 1
  drawAtlas(ctx, p.atlas, GLOW_UV[side][team], [gx, GLOW_Y, GLOW_W, GLOW_H])
  drawAtlas(ctx, p.atlas, RING_UV, [ringX, RING_Y, RING, RING])
}

function drawTopPortrait(ctx: CanvasRenderingContext2D, p: AnnounceParams, id: string, team: Team) {
  const [x, y, w] = TOP_RING
  drawRoundImage(ctx, p.images.get(id), x + w / 2, y + w / 2, CONTENT_R, 0.08)
  if (!p.atlas) return
  drawAtlas(ctx, p.atlas, TOP_GLOW_UV[team], TOP_GLOW_RECT)
  drawAtlas(ctx, p.atlas, RING_UV, TOP_RING)
}

function drawText(ctx: CanvasRenderingContext2D, text: string, type: AnnounceType, size: number, dy = 0, f: Frame = STATIC) {
  if (f.text <= 0) return
  const cy = CY + dy
  ctx.save()
  ctx.globalAlpha *= f.text
  ctx.font = announceFont(text, size)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  if (HAS_SHADOW[type] !== false) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
    ctx.shadowOffsetX = 2 * FONT_SCALE * ctx.getTransform().a
    ctx.shadowOffsetY = 1 * FONT_SCALE * ctx.getTransform().a
    ctx.shadowBlur = 2 * ctx.getTransform().a
  }
  ctx.lineWidth = 2 * FONT_SCALE
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)'
  ctx.strokeText(text, CX, cy)
  ctx.shadowColor = 'transparent'
  const g = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2)
  TEXT_FILL.forEach((c, i) => g.addColorStop(i / (TEXT_FILL.length - 1), c))
  ctx.fillStyle = g
  ctx.fillText(text, CX, cy)
  if (f.flash > 0) {
    ctx.globalAlpha *= f.flash
    ctx.fillStyle = '#ffffff'
    ctx.fillText(text, CX, cy)
  }
  ctx.restore()
}

/** Canvas size in pixels at this scale. */
export function announceSize(p: AnnounceParams, scale: number) {
  const l = announceLayout(p)
  return { width: Math.ceil(l.width * scale), height: Math.ceil(l.height * scale) }
}

/**
 * Draws the announcement. Without t it is the still picture; with t (ms) it is
 * that moment of the animation, total long (announceDuration).
 */
export function drawAnnounce(
  ctx: CanvasRenderingContext2D,
  p: AnnounceParams,
  scale: number,
  bg: string | null = backgroundColor(p.style),
  t?: number,
  total = announceDuration(),
) {
  const { announce: a, atlas, text } = p
  const l = announceLayout(p)
  const f = t === undefined ? STATIC : announceFrame(t, total)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  }
  ctx.setTransform(scale, 0, 0, scale, -l.x * scale, -l.y * scale)
  ctx.imageSmoothingQuality = 'high'
  if (f.alpha <= 0) {
    ctx.restore()
    return
  }
  ctx.globalAlpha = f.alpha
  const pivotY = CY + l.dy
  ctx.translate(CX, pivotY)
  ctx.scale(f.scale, f.scale)
  ctx.translate(-CX, -pivotY)

  if (a.type === 'objective') {
    const o = findObjective(a.objective)
    if (atlas) {
      reveal(ctx, UNDERLINE_RECT, f.line, () =>
        drawAtlas(ctx, atlas, [684, UNDERLINE_V[o.underline], 1024, UNDERLINE_V[o.underline] + 57], UNDERLINE_RECT),
      )
    }
    drawText(ctx, text, a.type, l.size, 0, f)
    const img = p.images.get(objectiveMapKey(o.id))
    const [x, y, w] = OBJECTIVE_RECT
    popIn(ctx, x + w / 2, y + w / 2, f.portrait, 1.25, () => {
      if (o.id === 'dragon_elder') {
        drawRoundImage(ctx, img, x + w / 2, y + w / 2, w / 2 - 6, 0.04)
        if (atlas) drawAtlas(ctx, atlas, RING_UV, OBJECTIVE_RECT)
      } else if (img) {
        ctx.drawImage(img, x, y, w, w)
      } else {
        drawRoundImage(ctx, undefined, x + w / 2, y + w / 2, w / 2, 0)
      }
    })
  } else {
    const decor = DECOR[a.type]?.[a.team]
    if (atlas) {
      const rect = decor ? decor.rect : shifted(UNDERLINE_RECT, l.dy)
      reveal(ctx, rect, f.line, () => {
        if (decor) drawAtlas(ctx, atlas, decor.uv, decor.rect)
        else drawAtlas(ctx, atlas, [684, UNDERLINE_V[a.team], 1024, UNDERLINE_V[a.team] + 57], rect)
      })
    }
    drawText(ctx, text, a.type, l.size, l.dy, f)
    if (isSolo(a.type)) {
      const [x, y, w] = TOP_RING
      popIn(ctx, x + w / 2, y + w / 2, f.portrait, 1.25, () => drawTopPortrait(ctx, p, a.killer, a.team))
    } else if (f.portrait > 0) {
      // the portraits slide out from the text to their places
      const victimTeam: Team = a.team === 'blue' ? 'red' : 'blue'
      const off = (1 - f.portrait) * 28
      ctx.save()
      ctx.globalAlpha *= f.portrait
      drawPortrait(ctx, p, a.killer, l.leftRing + off, 'left', a.team)
      drawPortrait(ctx, p, a.victim, l.rightRing - off, 'right', victimTeam)
      ctx.restore()
    }
  }
  ctx.restore()
}
