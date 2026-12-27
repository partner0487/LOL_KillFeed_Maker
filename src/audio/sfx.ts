// Optional game sound effects for the kill feed: the kill sound ("Kill Foley")
// and the multikill celebrations of the 1st…5th kill, as the League of Legends
// Wiki documents them (Kill page; files from Category:System_SFX, bundled in
// public/sfx/). On the Nth kill of a multikill the game plays the kill sound and
// the Nth celebration; a new celebration cuts the one still playing.

import { appearAt, totalDuration } from '../render/timeline'
import type { AnimSettings, FeedEntry, SoundChoice } from '../types'

export type SfxName =
  | 'foley'
  | 'assist'
  | 'melody1'
  | 'melody2'
  | 'melody3'
  | 'melody4'
  | 'melody5'
  | 'point1'
  | 'point2'
  | 'point3'
  | 'point4'
  | 'point5'

export const SFX_NAMES: SfxName[] = [
  'foley',
  'assist',
  'melody1',
  'melody2',
  'melody3',
  'melody4',
  'melody5',
  'point1',
  'point2',
  'point3',
  'point4',
  'point5',
]

export const sfxUrl = (name: SfxName) => `/sfx/${name}.ogg`

/** Rendering and encoding rate (Opus only takes 48 kHz). */
export const SAMPLE_RATE = 48000

/** A short fade when a newer celebration cuts an older one, in seconds. */
const CUT_FADE = 0.06

export type ResolvedSound = Exclude<SoundChoice, 'auto'>

/**
 * 'auto': champion kills play the kill sound and the celebration of the kill's
 * place in its multikill; a row with the streak icon continues the chain of the
 * same killer (a streak row without an earlier kill counts as the second),
 * other icons start a new chain. Turrets, minions and monsters play the kill
 * sound alone. A row set by hand to the Nth kill also sets its killer's chain.
 */
export function resolveSounds(entries: FeedEntry[]): ResolvedSound[] {
  const chain = new Map<string, number>()
  return entries.map((e) => {
    const key = `${e.killerTeam}:${e.killerKind}:${e.killer}`
    const manual = e.sound !== 'auto' ? e.sound : null
    if (manual) {
      const m = /^kill(\d)$/.exec(manual)
      if (m && e.killerKind === 'champion') chain.set(key, Number(m[1]))
      return manual
    }
    if (e.killerKind !== 'champion') return 'foley'
    const n = e.killIcon === 'streak' ? Math.min(5, Math.max(chain.get(key) ?? 0, 1) + 1) : 1
    chain.set(key, n)
    return `kill${n}` as ResolvedSound
  })
}

function layersOf(s: ResolvedSound): { foley: boolean; celebration: SfxName[] } {
  if (s === 'none') return { foley: false, celebration: [] }
  if (s === 'foley') return { foley: true, celebration: [] }
  if (s === 'assist') return { foley: false, celebration: ['assist'] }
  const n = s.slice(4)
  return { foley: true, celebration: [`melody${n}` as SfxName, `point${n}` as SfxName] }
}

export type SfxBank = Map<SfxName, AudioBuffer>

let bankPromise: Promise<SfxBank> | null = null

/** Loads and decodes the bundled sounds once; a missing file is left out. */
export function loadSfx(): Promise<SfxBank> {
  bankPromise ??= (async () => {
    const ctx = new OfflineAudioContext(2, 1, SAMPLE_RATE)
    const bank: SfxBank = new Map()
    await Promise.all(
      SFX_NAMES.map(async (name) => {
        try {
          const res = await fetch(sfxUrl(name))
          if (!res.ok) throw new Error(`${res.status}`)
          bank.set(name, await ctx.decodeAudioData(await res.arrayBuffer()))
        } catch (err) {
          console.warn(`sound ${name} unavailable`, err)
        }
      }),
    )
    return bank
  })()
  return bankPromise
}

interface SoundEvent {
  /** Seconds from the start of the animation. */
  at: number
  foley: boolean
  celebration: SfxName[]
}

function soundEvents(entries: FeedEntry[], anim: AnimSettings): SoundEvent[] {
  return resolveSounds(entries)
    .map((s, i) => ({ at: appearAt(i, anim) / 1000, ...layersOf(s) }))
    .filter((e) => e.foley || e.celebration.length > 0)
}

/** When the last sound ends, in ms (0 without sounds). */
export function soundEnd(entries: FeedEntry[], anim: AnimSettings, bank: SfxBank): number {
  let end = 0
  for (const e of soundEvents(entries, anim)) {
    for (const name of [...(e.foley ? (['foley'] as SfxName[]) : []), ...e.celebration]) {
      const b = bank.get(name)
      if (b) end = Math.max(end, (e.at + b.duration) * 1000)
    }
  }
  return Math.ceil(end)
}

/** Length of the animation with its sounds: sounds are never cut short. */
export function mixDuration(entries: FeedEntry[], anim: AnimSettings, bank: SfxBank | null): number {
  const base = totalDuration(entries.length, anim)
  return bank ? Math.max(base, soundEnd(entries, anim, bank)) : base
}

/** Renders every row's sounds into one stereo buffer of the given length. */
export async function renderMix(
  entries: FeedEntry[],
  anim: AnimSettings,
  bank: SfxBank,
  volume: number,
  durationMs: number,
): Promise<AudioBuffer> {
  const length = Math.max(1, Math.ceil((durationMs / 1000) * SAMPLE_RATE))
  const ctx = new OfflineAudioContext(2, length, SAMPLE_RATE)
  const master = ctx.createGain()
  master.gain.value = volume
  // Kill foley + melody + point stacked can peak ~+4.5 dB: limit instead of clipping.
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -3
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.002
  limiter.release.value = 0.15
  // The limiter lets the first milliseconds of a transient through: keep headroom after it.
  const headroom = ctx.createGain()
  headroom.gain.value = 0.85
  master.connect(limiter)
  limiter.connect(headroom)
  headroom.connect(ctx.destination)

  const events = soundEvents(entries, anim)
  const play = (name: SfxName, at: number, out: AudioNode) => {
    const buffer = bank.get(name)
    if (!buffer) return
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(out)
    src.start(at)
  }
  events.forEach((e, i) => {
    if (e.foley) play('foley', e.at, master)
    if (e.celebration.length === 0) return
    const gain = ctx.createGain()
    gain.connect(master)
    for (const name of e.celebration) play(name, e.at, gain)
    const next = events.slice(i + 1).find((n) => n.celebration.length > 0)
    if (next) {
      gain.gain.setValueAtTime(1, next.at)
      gain.gain.linearRampToValueAtTime(0, next.at + CUT_FADE)
    }
  })
  return ctx.startRendering()
}

/** 16-bit PCM WAV of a buffer. */
export function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels
  const frames = buffer.length
  const data = new DataView(new ArrayBuffer(44 + frames * channels * 2))
  const text = (at: number, s: string) => [...s].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  data.setUint32(4, 36 + frames * channels * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, channels, true)
  data.setUint32(24, buffer.sampleRate, true)
  data.setUint32(28, buffer.sampleRate * channels * 2, true)
  data.setUint16(32, channels * 2, true)
  data.setUint16(34, 16, true)
  text(36, 'data')
  data.setUint32(40, frames * channels * 2, true)
  const chans = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c))
  let o = 44
  for (let i = 0; i < frames; i++) {
    for (const ch of chans) {
      const v = Math.max(-1, Math.min(1, ch[i]))
      data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true)
      o += 2
    }
  }
  return new Blob([data.buffer], { type: 'audio/wav' })
}
