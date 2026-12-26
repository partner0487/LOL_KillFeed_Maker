import { useI18n, type Key } from '../i18n'
import type { BgMode, StyleSettings } from '../types'

const BG_MODES: { mode: BgMode; swatch: string }[] = [
  { mode: 'transparent', swatch: 'checker' },
  { mode: 'green', swatch: '#00ff00' },
  { mode: 'blue', swatch: '#0000ff' },
  { mode: 'magenta', swatch: '#ff00ff' },
  { mode: 'black', swatch: '#000000' },
  { mode: 'custom', swatch: '' },
]

export function BackgroundPicker({ style, onStyle }: { style: StyleSettings; onStyle: (s: StyleSettings) => void }) {
  const { t } = useI18n()
  return (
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
          <input type="color" value={style.bgCustom} onChange={(e) => onStyle({ ...style, bgCustom: e.target.value })} />
        )}
      </div>
    </div>
  )
}
