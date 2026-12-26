// Riot Data Dragon: public champion list and portraits. The CDN sends
// Access-Control-Allow-Origin: *, so images loaded with crossOrigin keep the
// canvas exportable.

const BASE = 'https://ddragon.leagueoflegends.com'

export interface Champion {
  id: string
  zh: string
  en: string
}

export interface ChampionData {
  version: string
  list: Champion[]
  byId: Map<string, Champion>
}

interface ChampionJson {
  data: Record<string, { id: string; name: string }>
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return (await res.json()) as T
}

export async function loadChampions(): Promise<ChampionData> {
  const versions = await fetchJson<string[]>(`${BASE}/api/versions.json`)
  const version = versions[0]
  const [zh, en] = await Promise.all([
    fetchJson<ChampionJson>(`${BASE}/cdn/${version}/data/zh_TW/champion.json`),
    fetchJson<ChampionJson>(`${BASE}/cdn/${version}/data/en_US/champion.json`),
  ])
  const list: Champion[] = Object.values(en.data).map((c) => ({
    id: c.id,
    en: c.name,
    zh: zh.data[c.id]?.name ?? c.name,
  }))
  return { version, list, byId: new Map(list.map((c) => [c.id, c])) }
}

export const iconUrl = (version: string, id: string) =>
  `${BASE}/cdn/${version}/img/champion/${id}.png`

const imageCache = new Map<string, Promise<HTMLImageElement>>()

export function loadImage(url: string): Promise<HTMLImageElement> {
  let p = imageCache.get(url)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => {
        imageCache.delete(url)
        reject(new Error(`image ${url}`))
      }
      img.src = url
    })
    imageCache.set(url, p)
  }
  return p
}

const normalize = (s: string) => s.toLowerCase().replace(/[\s'’.&-]/g, '')

export function matchChampion(c: Champion, query: string): boolean {
  const q = normalize(query)
  if (!q) return true
  return normalize(c.zh).includes(q) || normalize(c.en).includes(q) || normalize(c.id).includes(q)
}
