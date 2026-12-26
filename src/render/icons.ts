// Simple vector glyphs drawn in a 24×24 box.

export type Glyph = 'swords' | 'turret' | 'minion' | 'monster' | 'executed'

const TAU = Math.PI * 2
const HOLE = '#0d131c'

function poly(ctx: CanvasRenderingContext2D, pts: number[]) {
  ctx.beginPath()
  ctx.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1])
  ctx.closePath()
  ctx.fill()
}

function sword(ctx: CanvasRenderingContext2D) {
  poly(ctx, [0, -11, 1.7, -8.4, 1.7, 3.8, -1.7, 3.8, -1.7, -8.4])
  ctx.fillRect(-4.4, 3.8, 8.8, 1.9)
  ctx.fillRect(-1, 5.7, 2, 4.2)
  ctx.beginPath()
  ctx.arc(0, 10.8, 1.5, 0, TAU)
  ctx.fill()
}

export function drawGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: Glyph,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 24, size / 24)
  ctx.fillStyle = color
  ctx.strokeStyle = color

  switch (glyph) {
    case 'swords': {
      ctx.shadowColor = 'rgba(0,0,0,0.7)'
      ctx.shadowBlur = 2
      ctx.translate(12, 12)
      for (const a of [-Math.PI / 4, Math.PI / 4]) {
        ctx.save()
        ctx.rotate(a)
        sword(ctx)
        ctx.restore()
      }
      break
    }
    case 'turret': {
      poly(ctx, [4.5, 22, 19.5, 22, 17.2, 18.2, 6.8, 18.2])
      poly(ctx, [8.2, 18.2, 15.8, 18.2, 14.8, 9.4, 9.2, 9.4])
      ctx.fillRect(6.8, 7.2, 10.4, 2.4)
      for (const cx of [6.8, 10.9, 15]) ctx.fillRect(cx, 4.6, 2.2, 2.8)
      ctx.fillStyle = '#ffffff'
      poly(ctx, [12, 10.8, 13.6, 13.6, 12, 16.4, 10.4, 13.6])
      break
    }
    case 'minion': {
      ctx.beginPath()
      ctx.arc(12, 12.5, 7.5, Math.PI, 0)
      ctx.lineTo(19.5, 17.5)
      ctx.quadraticCurveTo(12, 21.5, 4.5, 17.5)
      ctx.closePath()
      ctx.fill()
      poly(ctx, [10.4, 5.4, 12, 1.6, 13.6, 5.4])
      ctx.fillStyle = HOLE
      ctx.fillRect(7, 11.4, 10, 2.6)
      ctx.fillRect(11.1, 14, 1.8, 4)
      break
    }
    case 'monster': {
      ctx.lineCap = 'round'
      ctx.lineWidth = 2.8
      for (const dx of [-5.5, 0, 5.5]) {
        ctx.beginPath()
        ctx.moveTo(14.5 + dx, 2.8)
        ctx.quadraticCurveTo(15.5 + dx, 12, 9 + dx, 21.2)
        ctx.stroke()
      }
      break
    }
    case 'executed': {
      ctx.beginPath()
      ctx.arc(12, 10.5, 7.6, 0, TAU)
      ctx.fill()
      ctx.fillRect(8, 15, 8, 5.6)
      ctx.fillStyle = HOLE
      for (const cx of [9, 15]) {
        ctx.beginPath()
        ctx.arc(cx, 10.6, 2.2, 0, TAU)
        ctx.fill()
      }
      poly(ctx, [12, 13.2, 10.9, 15.3, 13.1, 15.3])
      ctx.fillRect(10.3, 17.6, 1, 3)
      ctx.fillRect(12.7, 17.6, 1, 3)
      break
    }
  }
  ctx.restore()
}
