import { useState } from 'react'
import type { ChampionData } from '../ddragon'
import { useI18n, type Key } from '../i18n'
import {
  KILL_ICONS,
  KILLER_KINDS,
  MAX_ASSISTS,
  otherTeam,
  SOUND_CHOICES,
  type FeedEntry,
  type KillerKind,
  type SoundChoice,
} from '../types'
import type { ResolvedSound } from '../audio/sfx'
import { ChampionButton, ChampionModal, PickerModal } from './ChampionPicker'
import { DEFAULT_UNIT, MINIONS, MONSTERS, unitImageKey, unitImageUrl } from '../units'
import { KillIconHelp, SoundHelp } from './KillIconHelp'
import { KillIconView } from './KillIconView'

interface Props {
  entry: FeedEntry
  index: number
  count: number
  champions: ChampionData
  /** What 'auto' resolves to for this row; undefined when sound is off. */
  autoSound?: ResolvedSound
  onChange: (e: FeedEntry) => void
  onMove: (dir: -1 | 1) => void
  onDuplicate: () => void
  onRemove: () => void
}

/** null, 'killer', 'victim', 'unit' (minion / monster), or the assist slot index (assists.length = a new one). */
type Picking = null | 'killer' | 'victim' | 'unit' | number

export function EntryEditor({
  entry,
  index,
  count,
  champions,
  autoSound,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: Props) {
  const { t, lang } = useI18n()
  const [picking, setPicking] = useState<Picking>(null)
  const kt = entry.killerTeam
  const vt = otherTeam(kt)
  const name = (id: string) => champions.byId.get(id)?.[lang] ?? '—'
  const unitKey = unitImageKey(entry.killerKind, entry.killerUnit, kt)
  const unitList = entry.killerKind === 'minion' ? MINIONS : entry.killerKind === 'monster' ? MONSTERS : null
  const unitName = unitList?.find((u) => u.id === entry.killerUnit)?.name[lang]
  // Minion pictures follow the killer's team colour, like the feed
  const unitItems = (unitList ?? []).map((u) => ({
    id: u.id,
    ...u.name,
    img: unitImageUrl(unitImageKey(entry.killerKind, u.id, kt) ?? u.id),
  }))
  const unitPickTitle = t(entry.killerKind === 'minion' ? 'pickMinion' : 'pickMonster')
  const killerName =
    entry.killerKind === 'champion' ? name(entry.killer) : (unitName ?? t(`kind_${entry.killerKind}` as Key))

  const pick = (id: string) => {
    if (picking === 'killer') onChange({ ...entry, killer: id })
    else if (picking === 'victim') onChange({ ...entry, victim: id })
    else if (typeof picking === 'number') {
      const assists = [...entry.assists]
      assists[picking] = id
      onChange({ ...entry, assists: assists.slice(0, MAX_ASSISTS) })
    }
    setPicking(null)
  }

  return (
    <div className={`entry team-${kt}`}>
      <div className="entry-index">{index + 1}</div>

      <div className="entry-side">
        <div className="side-label">{t('killer')}</div>
        <div className="side-row">
          {entry.killerKind === 'champion' ? (
            <ChampionButton champions={champions} id={entry.killer} team={kt} size="lg" onClick={() => setPicking('killer')} />
          ) : unitList ? (
            <button className={`portrait lg team-${kt}`} onClick={() => setPicking('unit')} title={unitPickTitle}>
              {unitKey && <img src={unitImageUrl(unitKey)} alt={killerName} />}
            </button>
          ) : (
            <span className={`portrait lg team-${kt}`}>
              {unitKey && <img src={unitImageUrl(unitKey)} alt={killerName} />}
            </span>
          )}
          <div className="side-controls">
            <select
              value={entry.killerKind}
              onChange={(e) => {
                const killerKind = e.target.value as KillerKind
                onChange({ ...entry, killerKind, killerUnit: DEFAULT_UNIT[killerKind] ?? '' })
              }}
            >
              {KILLER_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`kind_${k}` as Key)}
                </option>
              ))}
            </select>
            <div className="team-toggle">
              {(['blue', 'red'] as const).map((team) => (
                <button
                  key={team}
                  className={`team-btn team-${team} ${kt === team ? 'on' : ''}`}
                  onClick={() => onChange({ ...entry, killerTeam: team })}
                >
                  {entry.killerKind === 'monster'
                    ? t(team === 'blue' ? 'blueBg' : 'redBg')
                    : t(team === 'blue' ? 'blueTeam' : 'redTeam')}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="side-name">{killerName}</div>
      </div>

      <div className="entry-assists">
        <div className="side-label">{t('assists')}</div>
        <div className="assist-row">
          {entry.assists.map((id, i) => (
            <ChampionButton
              key={`${id}-${i}`}
              champions={champions}
              id={id}
              team={kt}
              size="sm"
              onClick={() => setPicking(i)}
              onRemove={() => onChange({ ...entry, assists: entry.assists.filter((_, j) => j !== i) })}
            />
          ))}
          {entry.assists.length < MAX_ASSISTS && (
            <button className="portrait sm add" onClick={() => setPicking(entry.assists.length)} title={t('addAssist')}>
              +
            </button>
          )}
        </div>
      </div>

      <div className="entry-swords" aria-hidden>
        <KillIconView icon={entry.killIcon} scale={1.3} />
      </div>

      <div className="entry-side">
        <div className="side-label">{t('victim')}</div>
        <ChampionButton champions={champions} id={entry.victim} team={vt} size="lg" onClick={() => setPicking('victim')} />
        <div className="side-name">{name(entry.victim)}</div>
      </div>

      <div className="entry-meta">
        <span className="side-label meta-label">
          {t('killIcon')}
          <KillIconHelp />
        </span>
        <div className="seg kill-icons" role="radiogroup" aria-label={t('killIcon')}>
          {KILL_ICONS.map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={entry.killIcon === k}
              className={entry.killIcon === k ? 'on' : ''}
              onClick={() => onChange({ ...entry, killIcon: k })}
              title={t(`ki_${k}` as Key)}
            >
              <KillIconView icon={k} />
            </button>
          ))}
        </div>
        {autoSound && (
          <div className="sound-select">
            <span className="side-label meta-label">
              {t('rowSound')}
              <SoundHelp />
            </span>
            <select aria-label={t('rowSound')} value={entry.sound} onChange={(e) => onChange({ ...entry, sound: e.target.value as SoundChoice })}>
              {SOUND_CHOICES.map((s) => (
                <option key={s} value={s}>
                  {s === 'auto'
                    ? lang === 'zh'
                      ? `${t('snd_auto')}（${t(`snd_${autoSound}` as Key)}）`
                      : `${t('snd_auto')} (${t(`snd_${autoSound}` as Key)})`
                    : t(`snd_${s}` as Key)}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="entry-actions">
          <button className="icon" disabled={index === 0} onClick={() => onMove(-1)} title={t('moveUp')}>
            ↑
          </button>
          <button className="icon" disabled={index === count - 1} onClick={() => onMove(1)} title={t('moveDown')}>
            ↓
          </button>
          <button className="icon" onClick={onDuplicate} title={t('duplicate')}>
            ⧉
          </button>
          <button className="icon danger" onClick={onRemove} title={t('remove')}>
            ✕
          </button>
        </div>
      </div>

      {picking === 'unit' && (
        <PickerModal
          items={unitItems}
          title={unitPickTitle}
          placeholder={t(entry.killerKind === 'minion' ? 'searchMinion' : 'searchMonster')}
          onPick={(id) => {
            onChange({ ...entry, killerUnit: id })
            setPicking(null)
          }}
          onClose={() => setPicking(null)}
        />
      )}

      {picking !== null && picking !== 'unit' && (
        <ChampionModal
          champions={champions}
          exclude={typeof picking === 'number' ? [entry.killer, ...entry.assists.filter((_, j) => j !== picking)] : []}
          onPick={pick}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
