import { useState } from 'react'
import { ANNOUNCE_TYPES, findObjective, gameText, isSolo, OBJECTIVES, objectiveImageUrl, type AnnounceState } from '../announce/model'
import type { ChampionData } from '../ddragon'
import { useI18n, type Key } from '../i18n'
import { otherTeam } from '../types'
import { ChampionButton, ChampionModal, PickerModal } from './ChampionPicker'

interface Props {
  value: AnnounceState
  champions: ChampionData
  onChange: (a: AnnounceState) => void
}

export function AnnounceEditor({ value: a, champions, onChange }: Props) {
  const { t, lang } = useI18n()
  const [picking, setPicking] = useState<null | 'killer' | 'victim' | 'objective'>(null)
  const name = (id: string) => champions.byId.get(id)?.[lang] ?? '—'
  const objective = findObjective(a.objective)
  const isObjective = a.type === 'objective'

  return (
    <div className="announce-editor">
      <div className="field stacked">
        <span className="field-label">{t('annType')}</span>
        <div className="type-grid">
          {ANNOUNCE_TYPES.map((type) => (
            <button key={type} className={a.type === type ? 'on' : ''} onClick={() => onChange({ ...a, type })}>
              {t(`at_${type}` as Key)}
            </button>
          ))}
        </div>
      </div>

      <div className="field stacked">
        <span className="field-label">{t(isObjective ? 'annTeamObjective' : 'annTeam')}</span>
        <div className="team-toggle">
          {(['blue', 'red'] as const).map((team) => (
            <button
              key={team}
              className={`team-btn team-${team} ${a.team === team ? 'on' : ''}`}
              onClick={() => onChange({ ...a, team })}
            >
              {t(team === 'blue' ? 'annAlly' : 'annEnemy')}
            </button>
          ))}
        </div>
      </div>

      {isObjective ? (
        <div className="announce-people">
          <div className="entry-side">
            <div className="side-label">{t('annObjective')}</div>
            <button className="portrait lg round" onClick={() => setPicking('objective')} title={t('pickObjective')}>
              <img src={objectiveImageUrl(objective.id)} alt={objective.name[lang]} />
            </button>
            <div className="side-name">{objective.name[lang]}</div>
          </div>
        </div>
      ) : (
        <div className="announce-people">
          <div className="entry-side">
            <div className="side-label">{t('killer')}</div>
            <ChampionButton champions={champions} id={a.killer} team={a.team} size="lg" onClick={() => setPicking('killer')} />
            <div className="side-name">{name(a.killer)}</div>
          </div>
          {!isSolo(a.type) && (
            <>
              <div className="announce-vs" aria-hidden>
                ⚔
              </div>
              <div className="entry-side">
                <div className="side-label">{t('victim')}</div>
                <ChampionButton
                  champions={champions}
                  id={a.victim}
                  team={otherTeam(a.team)}
                  size="lg"
                  onClick={() => setPicking('victim')}
                />
                <div className="side-name">{name(a.victim)}</div>
              </div>
            </>
          )}
        </div>
      )}

      {a.type === 'slain' && (
        <label className="check">
          <input type="checkbox" checked={a.you} onChange={(e) => onChange({ ...a, you: e.target.checked })} />
          {t(a.team === 'blue' ? 'annYouKiller' : 'annYouVictim')}
        </label>
      )}

      <div className="field stacked">
        <span className="field-label">{t('annText')}</span>
        <input
          className="search"
          value={a.customText}
          placeholder={gameText(a, lang)}
          maxLength={40}
          onChange={(e) => onChange({ ...a, customText: e.target.value })}
        />
        <span className="muted small">{t('annTextHint')}</span>
      </div>
      <p className="muted small">{t('annFontNote')}</p>

      {picking === 'objective' && (
        <PickerModal
          items={OBJECTIVES.map((o) => ({ id: o.id, ...o.name, img: objectiveImageUrl(o.id) }))}
          title={t('pickObjective')}
          placeholder={t('searchMonster')}
          onPick={(id) => {
            onChange({ ...a, objective: id })
            setPicking(null)
          }}
          onClose={() => setPicking(null)}
        />
      )}
      {(picking === 'killer' || picking === 'victim') && (
        <ChampionModal
          champions={champions}
          onPick={(id) => {
            onChange({ ...a, [picking]: id })
            setPicking(null)
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
