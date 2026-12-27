// The centre-screen kill announcement ("Enemy slain", "PENTAKILL!", ...).
// Texts are the game's own (zh_tw / en_us lol.stringtable,
// game_announcement_*); pictures come from the game files (see draw.ts).

import type { Lang } from '../i18n'
import type { Team } from '../types'

export type AnnounceType =
  | 'slain'
  | 'firstBlood'
  | 'double'
  | 'triple'
  | 'quadra'
  | 'penta'
  | 'shutdown'
  | 'ace'
  | 'objective'

/** First blood, pentakill and ace show only the killer, centred above the text. */
export const isSolo = (type: AnnounceType) => type === 'firstBlood' || type === 'penta' || type === 'ace'

export const ANNOUNCE_TYPES: AnnounceType[] = [
  'slain',
  'firstBlood',
  'double',
  'triple',
  'quadra',
  'penta',
  'shutdown',
  'ace',
  'objective',
]

export interface AnnounceState {
  type: AnnounceType
  /** Champion ids, for every type but 'objective'. */
  killer: string
  victim: string
  /** Team that scored: 'blue' = ally, 'red' = enemy. */
  team: Team
  /** 'slain' only: the player is the killer (ally kill) or the victim (enemy kill). */
  you: boolean
  /** 'objective' only: an id of OBJECTIVES. */
  objective: string
  /** Replaces the game's text when not empty. */
  customText: string
  /** Play / export the announcer's voice line. */
  voice: boolean
  /** Which of the game's alternative lines, from 1. */
  voiceLine: number
  /** 'objective' only: the map side the voice names (the game says blue / red side, not your team). */
  voiceSide: Team
  /** 0..1; the recordings peak at full scale, so the default is lower. */
  voiceVolume: number
}

export const defaultAnnounce: AnnounceState = {
  type: 'penta',
  killer: 'Jinx',
  victim: 'Yasuo',
  team: 'blue',
  you: false,
  objective: 'baron',
  customText: '',
  voice: true,
  voiceLine: 1,
  voiceSide: 'blue',
  voiceVolume: 0.35,
}

type Names = Record<Lang, string>

/** Underline colours of the announcement atlas. */
export type Underline = 'blue' | 'red' | 'purple' | 'teal' | 'gold' | 'orange' | 'silver'

export interface Objective {
  id: string
  name: Names
  /** Announcement text when your team / the enemy team takes it. */
  text: { blue: Names; red: Names }
  underline: Underline
}

const slainText = (zh: string, en: string): Objective['text'] => ({
  blue: { zh: `我方隊伍擊殺了${zh}！`, en: `Your team has slain ${en}!` },
  red: { zh: `敵方隊伍擊殺了${zh}！`, en: `Enemy team has slain ${en}!` },
})

export const OBJECTIVES: Objective[] = [
  { id: 'baron', name: { zh: '巴龍‧納什', en: 'Baron Nashor' }, text: slainText('巴龍納什', 'Baron Nashor'), underline: 'purple' },
  { id: 'dragon_elder', name: { zh: '遠古巨龍', en: 'Elder Dragon' }, text: slainText('遠古巨龍', 'the Elder Dragon'), underline: 'orange' },
  { id: 'dragon_fire', name: { zh: '赤燄飛龍', en: 'Infernal Drake' }, text: slainText('赤燄飛龍', 'the Infernal Drake'), underline: 'orange' },
  { id: 'dragon_water', name: { zh: '癒水飛龍', en: 'Ocean Drake' }, text: slainText('癒水飛龍', 'the Ocean Drake'), underline: 'teal' },
  { id: 'dragon_earth', name: { zh: '裂地飛龍', en: 'Mountain Drake' }, text: slainText('裂地飛龍', 'the Mountain Drake'), underline: 'gold' },
  { id: 'dragon_air', name: { zh: '疾風飛龍', en: 'Cloud Drake' }, text: slainText('疾風飛龍', 'the Cloud Drake'), underline: 'silver' },
  { id: 'dragon_hextech', name: { zh: '海克斯科技飛龍', en: 'Hextech Drake' }, text: slainText('海克斯科技飛龍', 'the Hextech Drake'), underline: 'teal' },
  { id: 'dragon_chemtech', name: { zh: '生化科技飛龍', en: 'Chemtech Drake' }, text: slainText('生化科技飛龍', 'the Chemtech Drake'), underline: 'teal' },
  {
    id: 'herald',
    name: { zh: '預示者', en: 'Rift Herald' },
    text: {
      blue: { zh: '我方隊伍擊殺了預示者！', en: 'Your team has defeated the Rift Herald!' },
      red: { zh: '敵方隊伍擊殺了預示者！', en: 'Enemy team has defeated the Rift Herald!' },
    },
    underline: 'purple',
  },
  { id: 'voidgrub', name: { zh: '虛空幼蟲', en: 'Voidgrubs' }, text: slainText('虛空幼蟲', 'the Voidgrubs'), underline: 'purple' },
]

export const findObjective = (id: string) => OBJECTIVES.find((o) => o.id === id) ?? OBJECTIVES[0]

/**
 * The game has no round elder dragon icon: its HUD square is cut round
 * and framed with the announcement's gold ring instead.
 */
export const objectiveImageUrl = (id: string) =>
  id === 'dragon_elder' ? '/killfeed/units/dragon_elder.png' : `/announce/${id}.png`

const FIXED: Partial<Record<AnnounceType, Names>> = {
  firstBlood: { zh: '首殺！', en: 'FIRST BLOOD!' },
  double: { zh: '雙殺！', en: 'DOUBLE KILL!' },
  triple: { zh: '三連殺！', en: 'TRIPLE KILL!' },
  quadra: { zh: '四連殺！', en: 'QUADRA KILL!' },
  penta: { zh: '五連殺！', en: 'PENTAKILL!' },
  shutdown: { zh: '終止擊殺！', en: 'SHUT DOWN!' },
  ace: { zh: '消滅敵隊', en: 'ACE!' },
}

/** The game's own text for this announcement. */
export function gameText(a: AnnounceState, lang: Lang): string {
  if (a.type === 'objective') return findObjective(a.objective).text[a.team][lang]
  if (a.type === 'slain') {
    if (a.you)
      return a.team === 'blue'
        ? { zh: '你擊殺了一名敵方英雄！', en: 'You have slain an enemy!' }[lang]
        : { zh: '你已被擊殺', en: 'You have been slain' }[lang]
    return a.team === 'blue' ? { zh: '敵軍已被擊殺', en: 'Enemy slain' }[lang] : { zh: '友軍已被擊殺', en: 'Ally slain' }[lang]
  }
  return FIXED[a.type]![lang]
}

export const announceText = (a: AnnounceState, lang: Lang) => a.customText.trim() || gameText(a, lang)

export function migrateAnnounce(saved: Partial<AnnounceState> | undefined): AnnounceState {
  const a = { ...defaultAnnounce, ...saved }
  if (!ANNOUNCE_TYPES.includes(a.type)) a.type = defaultAnnounce.type
  if (a.team !== 'blue' && a.team !== 'red') a.team = 'blue'
  if (!OBJECTIVES.some((o) => o.id === a.objective)) a.objective = defaultAnnounce.objective
  a.voice = typeof a.voice === 'boolean' ? a.voice : defaultAnnounce.voice
  a.voiceLine = Number.isInteger(a.voiceLine) && a.voiceLine >= 1 ? a.voiceLine : 1
  if (a.voiceSide !== 'blue' && a.voiceSide !== 'red') a.voiceSide = 'blue'
  if (typeof a.voiceVolume !== 'number' || !(a.voiceVolume >= 0 && a.voiceVolume <= 1)) a.voiceVolume = defaultAnnounce.voiceVolume
  return a
}
