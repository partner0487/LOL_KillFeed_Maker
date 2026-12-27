import { useEffect, useRef, useState } from 'react'
import { announceLayout, announceSize, drawAnnounce, ensureFont, type AnnounceParams } from '../announce/draw'
import { useI18n, type Key } from '../i18n'
import { backgroundColor } from '../render/draw'
import { RESOLUTIONS, type StyleSettings } from '../types'
import { loadVoice, voiceUrl } from '../announce/voice'
import { BackgroundPicker } from './BackgroundPicker'

const ZOOM = 1.2

interface Props {
  params: AnnounceParams
  onStyle: (s: StyleSettings) => void
}

export function AnnouncePanel({ params, onStyle }: Props) {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; key: Key; extra?: string } | null>(null)
  const { style } = params
  const layout = announceLayout(params)
  const scale = (window.devicePixelRatio || 1) * ZOOM

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const size = announceSize(params, scale)
    canvas.width = size.width
    canvas.height = size.height
    drawAnnounce(ctx, params, scale)
  }, [params, scale])

  const exportPng = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await ensureFont(params.text, params.announce.type)
      const ex = await import('../export/exporters')
      const canvas = document.createElement('canvas')
      const size = announceSize(params, style.exportScale)
      canvas.width = size.width
      canvas.height = size.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas 2d unavailable')
      drawAnnounce(ctx, params, style.exportScale)
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
      )
      ex.download(blob, `announcement-${ex.stamp()}.png`)
      setMessage({ ok: true, key: 'exportDone', extra: `(${(blob.size / 1024).toFixed(0)} KB)` })
    } catch (err) {
      console.error(err)
      setMessage({ ok: false, key: 'exportFailed', extra: `: ${(err as Error).message}` })
    } finally {
      setBusy(false)
    }
  }

  const voice = voiceUrl(params.announce)
  const playerRef = useRef<{ ctx: AudioContext; src: AudioBufferSourceNode } | null>(null)
  const [playing, setPlaying] = useState(false)
  const stopVoice = () => {
    const p = playerRef.current
    playerRef.current = null
    if (p) {
      p.src.onended = null
      try {
        p.src.stop()
      } catch {
        /* already stopped */
      }
      void p.ctx.close()
    }
    setPlaying(false)
  }
  useEffect(() => stopVoice, [voice])

  const playVoice = async () => {
    if (!voice) return
    stopVoice()
    try {
      const buffer = await loadVoice(voice)
      const ctx = new AudioContext()
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.connect(ctx.destination)
      src.onended = stopVoice
      src.start()
      playerRef.current = { ctx, src }
      setPlaying(true)
    } catch (err) {
      console.error(err)
      setMessage({ ok: false, key: 'exportFailed', extra: `: ${(err as Error).message}` })
    }
  }

  const exportVoice = async () => {
    if (!voice) return
    setBusy(true)
    setMessage(null)
    try {
      const [{ encodeWav }, ex, buffer] = await Promise.all([import('../audio/sfx'), import('../export/exporters'), loadVoice(voice)])
      const blob = encodeWav(buffer)
      ex.download(blob, `announcement-voice-${ex.stamp()}.wav`)
      setMessage({ ok: true, key: 'exportDone', extra: `(${(blob.size / 1024).toFixed(0)} KB)` })
    } catch (err) {
      console.error(err)
      setMessage({ ok: false, key: 'exportFailed', extra: `: ${(err as Error).message}` })
    } finally {
      setBusy(false)
    }
  }

  const transparent = backgroundColor(style) === null

  return (
    <>
      <section className="panel preview-panel">
        <div className="panel-head">
          <h2>{t('preview')}</h2>
          {voice && (
            <button className="primary" onClick={playing ? stopVoice : playVoice}>
              {playing ? `■ ${t('stop')}` : `▶ ${t('annVoicePlay')}`}
            </button>
          )}
        </div>
        <div className={`stage ${transparent ? 'checker' : ''}`}>
          <canvas ref={canvasRef} style={{ width: layout.width * ZOOM, maxWidth: '100%' }} />
        </div>
        <p className="muted small">
          {Math.ceil(layout.width * style.exportScale)}×{Math.ceil(layout.height * style.exportScale)} px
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
                  disabled={busy}
                  title={t('annScaleHint')}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="export-list">
          <button className="export-btn" disabled={busy} onClick={exportPng}>
            <strong>{busy ? t('exporting') : t('exportPng')}</strong>
            <span>{t('note_annPng')}</span>
          </button>
          {voice && (
            <button className="export-btn" disabled={busy} onClick={exportVoice}>
              <strong>{busy ? t('exporting') : t('exportVoice')}</strong>
              <span>{t('note_voice')}</span>
            </button>
          )}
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
