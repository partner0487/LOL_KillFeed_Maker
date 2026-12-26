import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { backgroundColor, drawFeed, type DrawParams } from '../render/draw'
import { totalDuration } from '../render/timeline'

const ZOOM = 1.25

export function Preview({ params }: { params: DrawParams }) {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paramsRef = useRef(params)
  const [playing, setPlaying] = useState(false)
  const [loop, setLoop] = useState(true)
  const loopRef = useRef(loop)
  paramsRef.current = params
  loopRef.current = loop

  const { width, height } = params.layout
  const scale = (window.devicePixelRatio || 1) * ZOOM

  // Static picture whenever we are not playing.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    if (!playing) drawFeed(ctx, params, scale, null)
  }, [params, playing, width, height, scale])

  useEffect(() => {
    if (!playing) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let start = performance.now()
    let raf = 0
    const frame = (now: number) => {
      const p = paramsRef.current
      const total = totalDuration(p.entries.length, p.anim)
      let tm = now - start
      if (tm > total) {
        if (!loopRef.current) {
          setPlaying(false)
          return
        }
        start = now
        tm = 0
      }
      drawFeed(ctx, p, scale, tm)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [playing, scale])

  const transparent = backgroundColor(params.style) === null
  const seconds = (totalDuration(params.entries.length, params.anim) / 1000).toFixed(1)

  return (
    <section className="panel preview-panel">
      <div className="panel-head">
        <h2>{t('preview')}</h2>
        <div className="row gap">
          <label className="check">
            <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
            {t('loop')}
          </label>
          <button className={playing ? 'ghost' : 'primary'} onClick={() => setPlaying((p) => !p)}>
            {playing ? `■ ${t('stop')}` : `▶ ${t('play')}`}
          </button>
        </div>
      </div>
      <div className={`stage ${transparent ? 'checker' : ''}`}>
        <canvas ref={canvasRef} style={{ width: width * ZOOM, maxWidth: '100%' }} />
      </div>
      <p className="muted small">
        {t('duration')} {seconds} {t('seconds')} · {Math.ceil(width * params.style.exportScale)}×
        {Math.ceil(height * params.style.exportScale)} px
      </p>
    </section>
  )
}
