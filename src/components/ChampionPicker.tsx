import { useEffect, useMemo, useRef, useState } from 'react'
import { iconUrl, matchChampion, type ChampionData } from '../ddragon'
import { useI18n } from '../i18n'

export interface PickItem {
  id: string
  zh: string
  en: string
  img: string
}

interface PickerProps {
  items: PickItem[]
  title: string
  placeholder: string
  onPick: (id: string) => void
  onClose: () => void
}

/** Searchable grid of pictures with names, shown in order. */
export function PickerModal({ items, title, placeholder, onPick, onClose }: PickerProps) {
  const { t, lang } = useI18n()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const shown = items.filter((c) => matchChampion(c, query))

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <input
            ref={inputRef}
            className="search"
            placeholder={placeholder}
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
              <img src={c.img} alt="" loading="lazy" />
              <span>{c[lang]}</span>
            </button>
          ))}
          {shown.length === 0 && <p className="muted">{t('noMatch')}</p>}
        </div>
      </div>
    </div>
  )
}

interface ModalProps {
  champions: ChampionData
  exclude?: string[]
  onPick: (id: string) => void
  onClose: () => void
}

export function ChampionModal({ champions, exclude = [], onPick, onClose }: ModalProps) {
  const { t, lang } = useI18n()
  const items = useMemo(() => {
    const collator = new Intl.Collator(lang === 'zh' ? 'zh-Hant-TW' : 'en')
    return champions.list
      .filter((c) => !exclude.includes(c.id))
      .sort((a, b) => collator.compare(a[lang], b[lang]))
      .map((c) => ({ ...c, img: iconUrl(champions.version, c.id) }))
  }, [champions, lang, exclude])
  return <PickerModal items={items} title={t('pick')} placeholder={t('searchChampion')} onPick={onPick} onClose={onClose} />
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
