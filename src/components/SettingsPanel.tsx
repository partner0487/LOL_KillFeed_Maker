import { useI18n } from '../i18n'
import type { AnimSettings, StyleSettings } from '../types'
import { BackgroundPicker } from './BackgroundPicker'

interface Props {
  style: StyleSettings
  anim: AnimSettings
  onStyle: (s: StyleSettings) => void
  onAnim: (a: AnimSettings) => void
}

export function SettingsPanel({ style, anim, onStyle, onAnim }: Props) {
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
    </section>
  )
}
