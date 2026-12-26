import { useState } from 'react'
import { useI18n, type Key } from '../i18n'
import type { DrawParams } from '../render/draw'
import { RESOLUTIONS } from '../types'

type Format = 'png' | 'webm' | 'mp4' | 'gif' | 'seq' | 'wav'

const FORMATS: { id: Format; label: Key; note: Key; ext: string }[] = [
  { id: 'png', label: 'exportPng', note: 'note_png', ext: 'png' },
  { id: 'webm', label: 'exportWebm', note: 'note_webm', ext: 'webm' },
  { id: 'mp4', label: 'exportMp4', note: 'note_mp4', ext: 'mp4' },
  { id: 'gif', label: 'exportGif', note: 'note_gif', ext: 'gif' },
  { id: 'seq', label: 'exportSeq', note: 'note_seq', ext: 'zip' },
  { id: 'wav', label: 'exportWav', note: 'note_wav', ext: 'wav' },
]

interface Props {
  params: DrawParams
  scale: number
  onScale: (s: number) => void
}

export function ExportPanel({ params, scale, onScale }: Props) {
  const { t } = useI18n()
  const [busy, setBusy] = useState<Format | null>(null)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState<{ ok: boolean; key: Key; extra?: string } | null>(null)

  const run = async (f: (typeof FORMATS)[number]) => {
    if (params.entries.length === 0) {
      setMessage({ ok: false, key: 'nothingToExport' })
      return
    }
    setBusy(f.id)
    setProgress(0)
    setMessage(null)
    try {
      // The encoders are large: load them on the first export only.
      const ex = await import('../export/exporters')
      let blob: Blob
      if (f.id === 'png') blob = await ex.exportPng(params, scale)
      else if (f.id === 'webm' || f.id === 'mp4') blob = await ex.exportVideo(params, scale, f.id, setProgress)
      else if (f.id === 'gif') blob = await ex.exportGif(params, scale, setProgress)
      else if (f.id === 'wav') blob = await ex.exportWav(params)
      else blob = await ex.exportPngSequence(params, scale, setProgress)
      ex.download(blob, `killfeed-${ex.stamp()}.${f.ext}`)
      setMessage({ ok: true, key: 'exportDone', extra: `(${(blob.size / 1024 / 1024).toFixed(2)} MB)` })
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

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{t('export')}</h2>
        <div className="field compact">
          <span className="field-label">{t('exportScale')}</span>
          <div className="seg">
            {RESOLUTIONS.map((r) => (
              <button
                key={r.label}
                className={scale === r.scale ? 'on' : ''}
                onClick={() => onScale(r.scale)}
                disabled={busy !== null}
                title={t('scaleHint')}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="export-list">
        {FORMATS.filter((f) => f.id !== 'wav' || params.sound.enabled).map((f) => (
          <button key={f.id} className="export-btn" disabled={busy !== null} onClick={() => run(f)}>
            <strong>{f.id === busy ? `${t('exporting')} ${Math.round(progress * 100)}%` : t(f.label)}</strong>
            <span>
              {t(f.note)}
              {params.sound.enabled && (f.id === 'webm' || f.id === 'mp4') && ` ${t('note_withSound')}`}
              {params.sound.enabled && (f.id === 'gif' || f.id === 'seq' || f.id === 'png') && ` ${t('note_noSound')}`}
            </span>
            {f.id === busy && <i className="bar" style={{ width: `${progress * 100}%` }} />}
          </button>
        ))}
      </div>
      {message && (
        <p className={message.ok ? 'ok small' : 'err small'}>
          {t(message.key)} {message.extra}
        </p>
      )}
    </section>
  )
}
