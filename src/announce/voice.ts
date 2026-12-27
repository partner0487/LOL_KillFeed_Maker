// Announcer voice for the kill announcement. Lines are the game's own zh_TW
// female announcer (Play_vo_Announcer_Female1_* events), extracted from the
// local game install and stored in public/vo/zh/<key>_<n>.ogg.

import type { AnnounceState } from './model'

/** How many alternative lines the game has for each event. */
const VARIANTS: Record<string, number> = {
  kill_ally: 3,
  kill_enemy: 2,
  kill_you: 3,
  slain_you: 2,
  firstblood: 1,
  double_ally: 3,
  double_enemy: 2,
  triple_ally: 2,
  triple_enemy: 2,
  quadra_ally: 2,
  quadra_enemy: 1,
  penta_ally: 2,
  penta_enemy: 2,
  shutdown: 2,
  ace: 2,
  // The game only has blue-side / red-side lines for these (no "your team").
  dragon_blue: 1,
  dragon_red: 1,
  baron_blue: 1,
  baron_red: 1,
}

/** Which recording plays for this announcement, or null when there is none. */
function voiceKey(a: AnnounceState): string | null {
  const side = a.team === 'blue' ? 'ally' : 'enemy'
  switch (a.type) {
    case 'slain':
      if (!a.you) return `kill_${side}`
      return a.team === 'blue' ? 'kill_you' : 'slain_you'
    case 'firstBlood':
      return 'firstblood'
    case 'double':
    case 'triple':
    case 'quadra':
    case 'penta':
      return `${a.type}_${side}`
    case 'shutdown':
      return 'shutdown'
    case 'ace':
      return 'ace'
    case 'objective':
      if (a.objective === 'baron') return `baron_${a.voiceSide}`
      if (a.objective.startsWith('dragon')) return `dragon_${a.voiceSide}`
      return null
    default:
      return null
  }
}

/** Number of lines to choose from (0 = no voice for this announcement). */
export function voiceCount(a: AnnounceState): number {
  const key = voiceKey(a)
  return key ? VARIANTS[key] : 0
}

/** URL of the chosen line, or null when the voice is off or missing. */
export function voiceUrl(a: AnnounceState): string | null {
  const key = voiceKey(a)
  if (!a.voice || !key) return null
  const n = Math.min(Math.max(1, a.voiceLine), VARIANTS[key])
  return `/vo/zh/${key}_${n}.ogg`
}

const cache = new Map<string, Promise<AudioBuffer>>()

export function loadVoice(url: string): Promise<AudioBuffer> {
  let p = cache.get(url)
  if (!p) {
    p = (async () => {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`${url}: ${res.status}`)
      return new OfflineAudioContext(2, 1, 48000).decodeAudioData(await res.arrayBuffer())
    })()
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return p
}

/** The voice line placed at `at` ms in a track totalMs long (for the videos). */
export async function voiceTrack(buffer: AudioBuffer, totalMs: number, at: number, volume: number): Promise<AudioBuffer> {
  const rate = 48000
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil((totalMs / 1000) * rate)), rate)
  const gain = ctx.createGain()
  gain.gain.value = volume
  gain.connect(ctx.destination)
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.connect(gain)
  src.start(at / 1000)
  return ctx.startRendering()
}
