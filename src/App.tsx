import { useEffect, useMemo, useState } from 'react'
import { ANNOUNCE_ATLAS_URL, ensureFont, objectiveMapKey, type AnnounceParams } from './announce/draw'
import { announceText, objectiveImageUrl } from './announce/model'
import { AnnounceEditor } from './components/AnnounceEditor'
import { AnnouncePanel } from './components/AnnouncePanel'
import { EntryEditor } from './components/EntryEditor'
import { ExportPanel } from './components/ExportPanel'
import { Preview } from './components/Preview'
import { SettingsPanel } from './components/SettingsPanel'
import { iconUrl, loadChampions, loadImage, type ChampionData } from './ddragon'
import { dicts, LangContext, loadLang, type Key, type Lang } from './i18n'
import type { DrawParams } from './render/draw'
import { KILL_ATLAS_URL } from './render/killIcons'
import { computeLayout } from './render/layout'
import { resolveSounds } from './audio/sfx'
import { loadState, newEntry, newId, sampleEntries, saveState } from './state'
import type { AppState, FeedEntry, Tab } from './types'
import { unitImageKey, unitImageUrl, unitMapKey } from './units'

export default function App() {
  const [lang, setLangState] = useState<Lang>(loadLang)
  const [state, setState] = useState<AppState>(loadState)
  const [champions, setChampions] = useState<ChampionData | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(() => new Map())
  const [killAtlas, setKillAtlas] = useState<HTMLImageElement>()
  const [annAtlas, setAnnAtlas] = useState<HTMLImageElement>()
  const [fontTick, setFontTick] = useState(0)
  const t = (k: Key) => dicts[lang][k]

  const setLang = (l: Lang) => {
    localStorage.setItem('lkf-lang', l)
    setLangState(l)
  }

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant-TW' : 'en'
    document.title =
      lang === 'zh'
        ? 'LOL KillFeed Maker — 英雄聯盟擊殺通知・擊殺公告產生器'
        : 'LOL KillFeed Maker — League of Legends Kill Feed & Announcement Maker'
  }, [lang])

  useEffect(() => saveState(state), [state])

  useEffect(() => {
    loadImage(KILL_ATLAS_URL)
      .then(setKillAtlas)
      .catch((err) => console.warn(err))
    loadImage(ANNOUNCE_ATLAS_URL)
      .then(setAnnAtlas)
      .catch((err) => console.warn(err))
    loadChampions()
      .then(setChampions)
      .catch((err) => {
        console.error(err)
        setLoadError(true)
      })
  }, [])

  // Portraits used by the feed, loaded once each.
  useEffect(() => {
    if (!champions) return
    const ids = new Set<string>()
    for (const e of state.entries) {
      if (e.killerKind === 'champion' && e.killer) ids.add(e.killer)
      if (e.victim) ids.add(e.victim)
      e.assists.forEach((a) => ids.add(a))
    }
    const an = state.announce
    if (an.killer) ids.add(an.killer)
    if (an.victim) ids.add(an.victim)
    const urls = new Map<string, string>()
    for (const id of ids) if (champions.byId.has(id)) urls.set(id, iconUrl(champions.version, id))
    for (const e of state.entries) {
      const key = unitImageKey(e.killerKind, e.killerUnit, e.killerTeam)
      if (key) urls.set(unitMapKey(key), unitImageUrl(key))
    }
    urls.set(objectiveMapKey(an.objective), objectiveImageUrl(an.objective))
    for (const [id, url] of urls) {
      if (images.has(id)) continue
      loadImage(url)
        .then((img) => setImages((prev) => (prev.has(id) ? prev : new Map(prev).set(id, img))))
        .catch((err) => console.warn(err))
    }
  }, [champions, state.entries, state.announce, images])

  const { entries, style, anim, sound } = state
  const params: DrawParams = useMemo(
    () => ({ entries, layout: computeLayout(entries), images, killAtlas, style, anim, sound }),
    [entries, style, anim, sound, images, killAtlas],
  )
  // What 'auto' would give each row, with the other rows as they are set
  const autoSounds = useMemo(
    () =>
      sound.enabled
        ? entries.map((_, i) => resolveSounds(entries.map((e, j) => (j === i ? { ...e, sound: 'auto' } : e)))[i])
        : null,
    [entries, sound.enabled],
  )
  const autoSoundFor = (i: number) => autoSounds?.[i]

  const { announce, tab } = state
  const annText = announceText(announce, lang)
  // Web fonts load per character range: redraw once the text's glyphs arrive
  useEffect(() => {
    let live = true
    ensureFont(annText, announce.type).then(() => live && setFontTick((n) => n + 1))
    return () => {
      live = false
    }
  }, [annText, announce.type])
  const annParams: AnnounceParams = useMemo(
    () => ({ announce, text: annText, images, atlas: annAtlas, style, fontTick }),
    [announce, annText, images, annAtlas, style, fontTick],
  )
  const setTab = (tab: Tab) => setState((s) => ({ ...s, tab }))

  const setEntries = (fn: (list: FeedEntry[]) => FeedEntry[]) =>
    setState((s) => ({ ...s, entries: fn(s.entries) }))

  const addEntry = () =>
    setEntries((list) => [...list, newEntry({ killerTeam: list.at(-1)?.killerTeam ?? 'blue' })])

  const move = (i: number, dir: -1 | 1) =>
    setEntries((list) => {
      const next = [...list]
      const j = i + dir
      if (j < 0 || j >= next.length) return list
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      <header className="top">
        <div className="brand">
          <img src="/favicon.svg" alt="" />
          <div>
            <h1>{t('appTitle')}</h1>
            <p className="muted">{t('tagline')}</p>
          </div>
        </div>
        <div className="seg lang">
          <button className={lang === 'zh' ? 'on' : ''} onClick={() => setLang('zh')}>
            繁中
          </button>
          <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
            EN
          </button>
        </div>
      </header>

      <nav className="tabs" role="tablist">
        {(['feed', 'announce'] as const).map((id) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {t(id === 'feed' ? 'tabFeed' : 'tabAnnounce')}
          </button>
        ))}
      </nav>

      {tab === 'announce' ? (
        <main className="layout">
          <section className="panel entries-panel">
            <div className="panel-head">
              <h2>{t('annPanel')}</h2>
            </div>
            {loadError && <p className="err">{t('loadFailed')}</p>}
            {!champions && !loadError && <p className="muted">{t('loading')}</p>}
            {champions && (
              <AnnounceEditor
                value={announce}
                champions={champions}
                onChange={(a) => setState((s) => ({ ...s, announce: a }))}
              />
            )}
          </section>
          <aside className="side">
            <AnnouncePanel params={annParams} onStyle={(st) => setState((s) => ({ ...s, style: st }))} />
          </aside>
        </main>
      ) : (
      <main className="layout">
        <section className="panel entries-panel">
          <div className="panel-head">
            <h2>{t('entries')}</h2>
            <div className="row gap">
              <button
                className="ghost"
                onClick={() => {
                  if (entries.length === 0 || confirm(t('confirmClear'))) setEntries(() => [])
                }}
              >
                {t('clearAll')}
              </button>
              <button className="ghost" onClick={() => setEntries(() => sampleEntries())}>
                {t('sample')}
              </button>
              <button className="primary" onClick={addEntry} disabled={!champions}>
                + {t('addEntry')}
              </button>
            </div>
          </div>

          {loadError && <p className="err">{t('loadFailed')}</p>}
          {!champions && !loadError && <p className="muted">{t('loading')}</p>}
          {champions && (
            <div className="entry-list">
              {entries.length === 0 && <p className="muted empty">{t('emptyHint')}</p>}
              {entries.map((e, i) => (
                <EntryEditor
                  key={e.id}
                  entry={e}
                  index={i}
                  count={entries.length}
                  champions={champions}
                  autoSound={autoSoundFor(i)}
                  onChange={(ne) => setEntries((list) => list.map((x) => (x.id === ne.id ? ne : x)))}
                  onMove={(dir) => move(i, dir)}
                  onDuplicate={() =>
                    setEntries((list) => [...list.slice(0, i + 1), { ...e, id: newId() }, ...list.slice(i + 1)])
                  }
                  onRemove={() => setEntries((list) => list.filter((x) => x.id !== e.id))}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="side">
          <Preview params={params} />
          <ExportPanel
            params={params}
            scale={style.exportScale}
            onScale={(s) => setState((st) => ({ ...st, style: { ...st.style, exportScale: s } }))}
          />
          <SettingsPanel
            style={style}
            anim={anim}
            sound={sound}
            onStyle={(s) => setState((st) => ({ ...st, style: s }))}
            onAnim={(a) => setState((st) => ({ ...st, anim: a }))}
            onSound={(snd) => setState((st) => ({ ...st, sound: snd }))}
          />
        </aside>
      </main>
      )}

      <footer className="foot muted small">
        {champions && (
          <p>
            {t('patch')} {champions.version} · Data Dragon
          </p>
        )}
        <p>
          LOL KillFeed Maker isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot
          Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
          associated properties are trademarks or registered trademarks of Riot Games, Inc.
        </p>
      </footer>
    </LangContext.Provider>
  )
}
