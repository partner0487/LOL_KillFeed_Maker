import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { backgroundColor, drawFeed, type DrawParams } from '../render/draw'
import { totalDuration } from '../render/timeline'
import { loadSfx, mixDuration, renderMix, type SfxBank } from '../audio/sfx'

const ZOOM = 1.5

export function Preview({ params }: { params: DrawParams }) {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paramsRef = useRef(params)
  const [playing, setPlaying] = useState(false)
  const [loop, setLoop] = useState(true)
  const [bank, setBank] = useState<SfxBank | null>(null)
  const soundOn = params.sound.enabled
  useEffect(() => {
    if (soundOn) loadSfx().then(setBank)
  }, [soundOn])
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
    let raf = 0
    let cancelled = false
    let audio: AudioContext | null = null
    let src: AudioBufferSourceNode | null = null

    const run = async () => {
      // With sound on, the sounds are mixed once when playback starts (the
      // same mix as the video exports) and the animation runs to their end.
      const first = paramsRef.current
      let mix: AudioBuffer | null = null
      let mixTotal = 0
      if (first.sound.enabled) {
        const b = await loadSfx()
        if (b.size > 0) {
          mixTotal = mixDuration(first.entries, first.anim, b)
          mix = await renderMix(first.entries, first.anim, b, first.sound.volume, mixTotal)
        }
      }
      if (cancelled) return
      if (mix) {
        audio = new AudioContext()
        await audio.resume().catch(() => undefined)
        if (cancelled) return
      }
      const startSound = () => {
        if (!audio || !mix) return
        try {
          src?.stop()
        } catch {
          // already stopped
        }
        src = audio.createBufferSource()
        src.buffer = mix
        src.connect(audio.destination)
        src.start()
      }
      let start = performance.now()
      startSound()
      const frame = (now: number) => {
        const p = paramsRef.current
        const total = mix ? mixTotal : totalDuration(p.entries.length, p.anim)
        let tm = now - start
        if (tm > total) {
          if (!loopRef.current) {
            setPlaying(false)
            return
          }
          start = now
          tm = 0
          startSound()
        }
        drawFeed(ctx, p, scale, tm)
        raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    }
    run().catch((err) => {
      console.error(err)
      setPlaying(false)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      try {
        src?.stop()
      } catch {
        // already stopped
      }
      audio?.close().catch(() => undefined)
    }
  }, [playing, scale])

  const transparent = backgroundColor(params.style) === null
  const duration = soundOn ? mixDuration(params.entries, params.anim, bank) : totalDuration(params.entries.length, params.anim)
  const seconds = (duration / 1000).toFixed(1)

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
