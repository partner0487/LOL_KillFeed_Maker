// Non-champion killers. Portraits are the units' own HUD squares from the
// game files (game/assets/characters/<unit>/hud/*_square.png, extracted by
// CommunityDragon), stored in public/killfeed/units/. Names are the game's own
// (zh_tw / en_us lol.stringtable, game_character_displayname_*).

import type { Lang } from './i18n'
import type { FeedEntry, Team } from './types'

type Names = Record<Lang, string>

export const MINIONS: { id: string; name: Names }[] = [
  { id: 'melee', name: { zh: '近戰士兵', en: 'Melee Minion' } },
  { id: 'ranged', name: { zh: '遠程士兵', en: 'Caster Minion' } },
  { id: 'siege', name: { zh: '攻城砲車', en: 'Siege Minion' } },
  { id: 'super', name: { zh: '超級士兵', en: 'Super Minion' } },
]

export const MONSTERS: { id: string; name: Names }[] = [
  { id: 'baron', name: { zh: '巴龍‧納什', en: 'Baron Nashor' } },
  { id: 'dragon_elder', name: { zh: '遠古巨龍', en: 'Elder Dragon' } },
  { id: 'dragon_fire', name: { zh: '赤燄飛龍', en: 'Infernal Drake' } },
  { id: 'dragon_water', name: { zh: '癒水飛龍', en: 'Ocean Drake' } },
  { id: 'dragon_earth', name: { zh: '裂地飛龍', en: 'Mountain Drake' } },
  { id: 'dragon_air', name: { zh: '疾風飛龍', en: 'Cloud Drake' } },
  { id: 'dragon_hextech', name: { zh: '海克斯科技飛龍', en: 'Hextech Drake' } },
  { id: 'dragon_chemtech', name: { zh: '生化科技飛龍', en: 'Chemtech Drake' } },
  { id: 'herald', name: { zh: '預示者', en: 'Rift Herald' } },
  { id: 'voidgrub', name: { zh: '虛空幼蟲', en: 'Voidgrubs' } },
  { id: 'atakhan_ruinous', name: { zh: '毀滅亞塔坎', en: 'Ruinous Atakhan' } },
  { id: 'atakhan_voracious', name: { zh: '貪食亞塔坎', en: 'Voracious Atakhan' } },
  { id: 'blue', name: { zh: '遠古魔像', en: 'Blue Sentinel' } },
  { id: 'red', name: { zh: '樹精長老', en: 'Red Brambleback' } },
  { id: 'gromp', name: { zh: '啾吉', en: 'Gromp' } },
  { id: 'wolf', name: { zh: '雙頭魔狼', en: 'Greater Murk Wolf' } },
  { id: 'krug', name: { zh: '巨石怪', en: 'Ancient Krug' } },
  { id: 'raptor', name: { zh: '火紅巨喙鳥', en: 'Crimson Raptor' } },
  { id: 'crab', name: { zh: '河蟹', en: 'Rift Scuttler' } },
]

export const DEFAULT_UNIT: Partial<Record<FeedEntry['killerKind'], string>> = {
  minion: 'melee',
  monster: 'baron',
}

/**
 * Image file of a non-champion killer, or null for a champion.
 * Turrets and minions come in the killer team's colour: ally blue, enemy red.
 */
export function unitImageKey(kind: FeedEntry['killerKind'], unit: string, team: Team): string | null {
  if (kind === 'turret') return `turret_${team}`
  if (kind === 'minion') return `${MINIONS.some((m) => m.id === unit) ? unit : 'melee'}_${team}`
  if (kind === 'monster') return MONSTERS.some((m) => m.id === unit) ? unit : 'baron'
  return null
}

export const unitImageUrl = (key: string) => `/killfeed/units/${key}.png`

/** Key used in the shared image map, kept apart from champion ids. */
export const unitMapKey = (key: string) => `unit:${key}`
