import { useI18n } from '../i18n'
import type { AnimSettings, SoundSettings, StyleSettings } from '../types'
import { BackgroundPicker } from './BackgroundPicker'

interface Props {
  style: StyleSettings
  anim: AnimSettings
  sound: SoundSettings
  onStyle: (s: StyleSettings) => void
  onAnim: (a: AnimSettings) => void
  onSound: (s: SoundSettings) => void
}

export function SettingsPanel({ style, anim, sound, onStyle, onAnim, onSound }: Props) {
  const { t } = useI18n()
  const sec = (ms: number) => `${(ms / 1000).toFixed(1)} ${t('seconds')}`

  return (
    <section className="panel">
      <h2>{t('style')}</h2>
      <BackgroundPicker style={style} onStyle={onStyle} />
      <div className="field">
        <span className="field-label">{t('barOpacity')}</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={style.bgAlpha}
          onChange={(e) => onStyle({ ...style, bgAlpha: Number(e.target.value) })}
        />
        <span className="value">{Math.round(style.bgAlpha * 100)}%</span>
      </div>

      <h2 className="mt">{t('animation')}</h2>
      <div className="field">
        <span className="field-label">{t('interval')}</span>
        <input
          type="range"
          min={100}
          max={4000}
          step={100}
          value={anim.interval}
          onChange={(e) => onAnim({ ...anim, interval: Number(e.target.value) })}
        />
        <span className="value">{sec(anim.interval)}</span>
      </div>
      <div className="field">
        <span className="field-label">{anim.keep ? t('holdKeep') : t('hold')}</span>
        <input
          type="range"
          min={500}
          max={10000}
          step={100}
          value={anim.hold}
          onChange={(e) => onAnim({ ...anim, hold: Number(e.target.value) })}
        />
        <span className="value">{sec(anim.hold)}</span>
      </div>
      <label className="check">
        <input type="checkbox" checked={anim.keep} onChange={(e) => onAnim({ ...anim, keep: e.target.checked })} />
        {t('keep')}
      </label>
      <div className="field">
        <span className="field-label">{t('fps')}</span>
        <div className="seg">
          {[30, 60].map((f) => (
            <button key={f} className={anim.fps === f ? 'on' : ''} onClick={() => onAnim({ ...anim, fps: f })}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <h2 className="mt">{t('sound')}</h2>
      <label className="check">
        <input type="checkbox" checked={sound.enabled} onChange={(e) => onSound({ ...sound, enabled: e.target.checked })} />
        {t('soundEnable')}
      </label>
      {sound.enabled && (
        <>
          <div className="field">
            <span className="field-label">{t('volume')}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sound.volume}
              onChange={(e) => onSound({ ...sound, volume: Number(e.target.value) })}
            />
            <span className="value">{Math.round(sound.volume * 100)}%</span>
          </div>
          <p className="muted small">{t('soundHint')}</p>
        </>
      )}
    </section>
  )
}
