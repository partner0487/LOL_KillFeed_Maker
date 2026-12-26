import { useEffect, useRef } from 'react'
import { drawGlyph, type Glyph } from '../render/icons'

/** The same vector glyph the feed uses, drawn into a small canvas. */
export function GlyphIcon({ glyph, color = 'currentColor', size = 24 }: { glyph: Glyph; color?: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const fill = color === 'currentColor' ? getComputedStyle(canvas).color : color
    drawGlyph(ctx, glyph, 0, 0, size * dpr, fill)
  }, [glyph, color, size])
  return <canvas ref={ref} className="glyph-icon" style={{ width: size, height: size }} />
}
