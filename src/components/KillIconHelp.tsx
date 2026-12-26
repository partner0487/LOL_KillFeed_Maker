import { useI18n, type Key } from '../i18n'
import { KILL_ICONS } from '../types'
import { KillIconView } from './KillIconView'

/** "?" next to the kill icon buttons; hover or tap shows what each icon means in game. */
export function KillIconHelp() {
  const { t } = useI18n()
  return (
    <span className="help-wrap">
      <button className="help-btn" aria-label={t('kiHelp')}>
        ?
      </button>
      <span className="help-pop" role="tooltip">
        <strong className="help-title">{t('kiHelp')}</strong>
        {KILL_ICONS.map((k) => (
          <span key={k} className="help-row">
            <span className="help-icon">
              <KillIconView icon={k} />
            </span>
            <span>
              <b>{t(`ki_${k}` as Key)}</b>
              <span className="muted">{t(`ki_${k}_desc` as Key)}</span>
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}
