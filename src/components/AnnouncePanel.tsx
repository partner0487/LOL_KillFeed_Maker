import { useEffect, useRef, useState } from 'react'
import {
  announceDuration,
  announceLayout,
  announceSize,
  drawAnnounce,
  ensureFont,
  VOICE_AT,
  type AnnounceParams,
} from '../announce/draw'
import { loadVoice, voiceTrack, voiceUrl } from '../announce/voice'
import { useI18n, type Key } from '../i18n'
import { backgroundColor } from '../render/draw'
import { RESOLUTIONS, type StyleSettings } from '../types'
import { BackgroundPicker } from './BackgroundPicker'

const ZOOM = 1.2
const FPS = 60

type Format = 'png' | 'webm' | 'mp4' | 'gif' | 'seq' | 'wav'

interface Props {
  params: AnnounceParams
  onStyle: (s: StyleSettings) => void
}

export function AnnouncePanel({ params, onStyle }: Props) {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [busy, setBusy] = useState<Format | null>(null)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState<{ ok: boolean; key: Key; extra?: string } | null>(null)
  const [playing, setPlaying] = useState(false)
  const [voiceBuf, setVoiceBuf] = useState<AudioBuffer | null>(null)
  const { style } = params
  const layout = announceLayout(params)
  const scale = (window.devicePixelRatio || 1) * ZOOM
  const voice = voiceUrl(params.announce)
  const duration = announceDuration(voice && voiceBuf ? voiceBuf.duration : 0)

  useEffect(() => {
    setVoiceBuf(null)
    if (!voice) return
    let live = true
    loadVoice(voice)
      .then((b) => live && setVoiceBuf(b))
      .catch((err) => console.warn(err))
    return () => {
      live = false
    }
  }, [voice])

  // editing the announcement stops the playback (animation and voice)
  useEffect(() => setPlaying(false), [params.announce])

  // still picture when not playing
  useEffect(() => {
    if (playing) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const size = announceSize(params, scale)
    canvas.width = size.width
    canvas.height = size.height
    drawAnnounce(ctx, params, scale)
  }, [params, scale, playing])

  // animation (with the voice) while playing
  const paramsRef = useRef(params)
  paramsRef.current = params
  useEffect(() => {
    if (!playing) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const size = announceSize(paramsRef.current, scale)
    canvas.width = size.width
    canvas.height = size.height
    let audio: AudioContext | null = null
    if (voice && voiceBuf) {
      audio = new AudioContext()
      const gain = audio.createGain()
      gain.gain.value = paramsRef.current.announce.voiceVolume
      gain.connect(audio.destination)
      const src = audio.createBufferSource()
      src.buffer = voiceBuf
      src.connect(gain)
      src.start(audio.currentTime + VOICE_AT / 1000)
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = now - start
      drawAnnounce(ctx, paramsRef.current, scale, undefined, Math.min(t, duration), duration)
      if (t < duration) raf = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      audio?.close().catch(() => undefined)
    }
  }, [playing, scale, voice, voiceBuf, duration])

  const run = async (format: Format) => {
    setBusy(format)
    setProgress(0)
    setMessage(null)
    try {
      await ensureFont(params.text, params.announce.type)
      const ex = await import('../export/exporters')
      const s = style.exportScale
      const size = announceSize(params, s)
      const buf = voice ? await loadVoice(voice) : null
      const total = announceDuration(buf?.duration ?? 0)
      const scene = {
        width: size.width,
        height: size.height,
        fps: FPS,
        duration: total,
        audio: null as AudioBuffer | null,
        bg: backgroundColor(style),
        draw: (ctx: CanvasRenderingContext2D, time: number, fill: string | null) =>
          drawAnnounce(ctx, params, s, fill, time, total),
      }
      let blob: Blob
      let ext: string = format
      if (format === 'png') {
        const canvas = document.createElement('canvas')
        canvas.width = size.width
        canvas.height = size.height
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('canvas 2d unavailable')
        drawAnnounce(ctx, params, s)
        blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
        )
      } else if (format === 'webm' || format === 'mp4') {
        if (buf) scene.audio = await voiceTrack(buf, total, VOICE_AT, params.announce.voiceVolume)
        blob = await ex.encodeVideo(scene, format, setProgress)
      } else if (format === 'gif') {
        blob = await ex.encodeGif(scene, setProgress)
      } else if (format === 'seq') {
        blob = await ex.encodePngSequence(scene, 'announcement', setProgress)
        ext = 'zip'
      } else {
        if (!buf) throw new Error('no voice')
        const { encodeWav } = await import('../audio/sfx')
        blob = encodeWav(await voiceTrack(buf, total, VOICE_AT, params.announce.voiceVolume))
      }
      ex.download(blob, `announcement-${ex.stamp()}.${ext}`)
      setMessage({ ok: true, key: 'exportDone', extra: `(${(blob.size / 1024).toFixed(0)} KB)` })
    } catch (err) {
      console.error(err)
      setMessage(
        (err as Error).name === 'UnsupportedError'
          ? { ok: false, key: 'unsupported' }
          : { ok: false, key: 'exportFailed', extra: `: ${(err as Error).message}` },
      )
    } finally {
      setBusy(null)
    }
  }

  const transparent = backgroundColor(style) === null
  const sound = voice ? t('note_withVoice') : ''
  const silent = voice ? t('note_noSound') : ''
  const formats: { id: Format; label: Key; note: string }[] = [
    { id: 'png', label: 'exportPng', note: t('note_annPng') },
    { id: 'webm', label: 'exportWebm', note: t('note_webm') + sound },
    { id: 'mp4', label: 'exportMp4', note: t('note_mp4') + sound },
    { id: 'gif', label: 'exportGif', note: t('note_gif') + silent },
    { id: 'seq', label: 'exportSeq', note: t('note_seq') + silent },
  ]
  if (voice) formats.push({ id: 'wav', label: 'exportVoice', note: t('note_voice') })

  return (
    <>
      <section className="panel preview-panel">
        <div className="panel-head">
          <h2>{t('preview')}</h2>
          <button className="primary" onClick={() => setPlaying((v) => !v)}>
            {playing ? `■ ${t('stop')}` : `▶ ${t('play')}`}
          </button>
        </div>
        <div className={`stage ${transparent ? 'checker' : ''}`}>
          <canvas ref={canvasRef} style={{ width: layout.width * ZOOM, maxWidth: '100%' }} />
        </div>
        <p className="muted small">
          {t('duration')} {(duration / 1000).toFixed(1)} {t('seconds')} · {Math.ceil(layout.width * style.exportScale)}×
          {Math.ceil(layout.height * style.exportScale)} px
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>{t('export')}</h2>
          <div className="field compact">
            <span className="field-label">{t('exportScale')}</span>
            <div className="seg">
              {RESOLUTIONS.map((r) => (
                <button
                  key={r.label}
                  className={style.exportScale === r.scale ? 'on' : ''}
                  onClick={() => onStyle({ ...style, exportScale: r.scale })}
                  disabled={busy !== null}
                  title={t('annScaleHint')}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="export-list">
          {formats.map((f) => (
            <button key={f.id} className="export-btn" disabled={busy !== null} onClick={() => run(f.id)}>
              <strong>{busy === f.id ? `${t('exporting')} ${Math.round(progress * 100)}%` : t(f.label)}</strong>
              <span>{f.note}</span>
            </button>
          ))}
        </div>
        {message && (
          <p className={message.ok ? 'ok small' : 'err small'}>
            {t(message.key)} {message.extra}
          </p>
        )}
        <BackgroundPicker style={style} onStyle={onStyle} />
      </section>
    </>
  )
}
