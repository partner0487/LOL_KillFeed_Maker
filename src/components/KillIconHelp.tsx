import { useI18n, type Key } from '../i18n'
import { KILL_ICONS, SOUND_CHOICES } from '../types'
import { Help } from './Help'
import { KillIconView } from './KillIconView'

/** "?" next to the kill icon buttons; hover or tap shows what each icon means in game. */
export function KillIconHelp() {
  const { t } = useI18n()
  return (
    <Help
      title={t('kiHelp')}
      rows={KILL_ICONS.map((k) => ({
        icon: <KillIconView icon={k} />,
        name: t(`ki_${k}` as Key),
        desc: t(`ki_${k}_desc` as Key),
      }))}
    />
  )
}

/** "?" next to the per-row sound select. kill2–kill4 share one row with kill1/kill5. */
export function SoundHelp() {
  const { t } = useI18n()
  const shown = SOUND_CHOICES.filter((s) => s !== 'kill2' && s !== 'kill3' && s !== 'kill4' && s !== 'kill5')
  return (
    <Help
      title={t('sndHelp')}
      rows={shown.map((s) => ({
        name: s === 'kill1' ? `${t('snd_kill1')}～${t('snd_kill5')}` : t(`snd_${s}` as Key),
        desc: t(`snd_${s}_desc` as Key),
      }))}
    />
  )
}
