import { useEffect, useMemo, useRef, useState } from 'react'
import { iconUrl, matchChampion, type ChampionData } from '../ddragon'
import { useI18n } from '../i18n'

interface ModalProps {
  champions: ChampionData
  exclude?: string[]
  onPick: (id: string) => void
  onClose: () => void
}

export function ChampionModal({ champions, exclude = [], onPick, onClose }: ModalProps) {
  const { t, lang } = useI18n()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const sorted = useMemo(() => {
    const collator = new Intl.Collator(lang === 'zh' ? 'zh-Hant-TW' : 'en')
    return [...champions.list].sort((a, b) => collator.compare(a[lang], b[lang]))
  }, [champions, lang])
  const shown = sorted.filter((c) => !exclude.includes(c.id) && matchChampion(c, query))

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={t('pick')}>
        <div className="modal-head">
          <input
            ref={inputRef}
            className="search"
            placeholder={t('searchChampion')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && shown[0]) onPick(shown[0].id)
            }}
          />
          <button className="ghost" onClick={onClose}>
            {t('close')}
          </button>
        </div>
        <div className="champ-grid">
          {shown.map((c) => (
            <button key={c.id} className="champ-cell" onClick={() => onPick(c.id)} title={`${c.zh} / ${c.en}`}>
              <img src={iconUrl(champions.version, c.id)} alt="" loading="lazy" />
              <span>{c[lang]}</span>
            </button>
          ))}
          {shown.length === 0 && <p className="muted">{t('noMatch')}</p>}
        </div>
      </div>
    </div>
  )
}

interface ButtonProps {
  champions: ChampionData
  id: string
  team: 'blue' | 'red'
  size: 'lg' | 'sm'
  onClick: () => void
  onRemove?: () => void
}

export function ChampionButton({ champions, id, team, size, onClick, onRemove }: ButtonProps) {
  const { t, lang } = useI18n()
  const champ = champions.byId.get(id)
  return (
    <span className={`portrait-wrap ${size}`}>
      <button
        className={`portrait ${size} team-${team} ${champ ? '' : 'empty'}`}
        onClick={onClick}
        title={champ ? champ[lang] : t('pick')}
      >
        {champ ? <img src={iconUrl(champions.version, id)} alt={champ[lang]} /> : <span>+</span>}
      </button>
      {onRemove && (
        <button className="portrait-x" onClick={onRemove} aria-label={t('remove')}>
          ×
        </button>
      )}
    </span>
  )
}
