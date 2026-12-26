import { useI18n, type Key } from '../i18n'
import type { AnimSettings, BgMode, StyleSettings } from '../types'

const BG_MODES: { mode: BgMode; swatch: string }[] = [
  { mode: 'transparent', swatch: 'checker' },
  { mode: 'green', swatch: '#00ff00' },
  { mode: 'blue', swatch: '#0000ff' },
  { mode: 'magenta', swatch: '#ff00ff' },
  { mode: 'black', swatch: '#000000' },
  { mode: 'custom', swatch: '' },
]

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
      <div className="field">
        <span className="field-label">{t('align')}</span>
        <div className="seg">
          {(['left', 'right'] as const).map((a) => (
            <button key={a} className={style.align === a ? 'on' : ''} onClick={() => onStyle({ ...style, align: a })}>
              {t(a === 'left' ? 'alignLeft' : 'alignRight')}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">{t('background')}</span>
        <div className="swatches">
          {BG_MODES.map(({ mode, swatch }) => (
            <button
              key={mode}
              className={`swatch ${style.bg === mode ? 'on' : ''}`}
              onClick={() => onStyle({ ...style, bg: mode })}
              title={t(`bg_${mode}` as Key)}
            >
              <i
                className={swatch === 'checker' ? 'checker' : ''}
                style={swatch && swatch !== 'checker' ? { background: swatch } : mode === 'custom' ? { background: style.bgCustom } : undefined}
              />
              <span>{t(`bg_${mode}` as Key)}</span>
            </button>
          ))}
          {style.bg === 'custom' && (
            <input
              type="color"
              value={style.bgCustom}
              onChange={(e) => onStyle({ ...style, bgCustom: e.target.value })}
            />
          )}
        </div>
      </div>
      <div className="field">
        <span className="field-label">{t('barOpacity')}</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={style.barOpacity}
          onChange={(e) => onStyle({ ...style, barOpacity: Number(e.target.value) })}
        />
        <span className="value">{Math.round(style.barOpacity * 100)}%</span>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={style.showHighlight}
          onChange={(e) => onStyle({ ...style, showHighlight: e.target.checked })}
        />
        {t('showHighlight')}
      </label>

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
