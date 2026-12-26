import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  canEncodeAudio,
  canEncodeVideo,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
} from 'mediabunny'
import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import { zipSync } from 'fflate'
import { backgroundColor, drawFeed, type DrawParams } from '../render/draw'
import { totalDuration } from '../render/timeline'
import { encodeWav, loadSfx, mixDuration, renderMix } from '../audio/sfx'

export type Progress = (fraction: number) => void

export class UnsupportedError extends Error {
  name = 'UnsupportedError'
}

const even = (n: number) => Math.ceil(n / 2) * 2

function makeCanvas(p: DrawParams, scale: number, evenSize = false, willReadFrequently = false) {
  const canvas = document.createElement('canvas')
  const w = Math.ceil(p.layout.width * scale)
  const h = Math.ceil(p.layout.height * scale)
  canvas.width = evenSize ? even(w) : w
  canvas.height = evenSize ? even(h) : h
  const ctx = canvas.getContext('2d', { willReadFrequently })
  if (!ctx) throw new Error('canvas 2d unavailable')
  return { canvas, ctx }
}

const nextTick = () => new Promise((r) => setTimeout(r, 0))

function toPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  )
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function stamp() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

export async function exportPng(p: DrawParams, scale: number): Promise<Blob> {
  const { canvas, ctx } = makeCanvas(p, scale)
  drawFeed(ctx, p, scale, null)
  return toPngBlob(canvas)
}

function frameTimes(total: number, fps: number): number[] {
  const n = Math.max(1, Math.ceil((total / 1000) * fps))
  return Array.from({ length: n }, (_, i) => (i * 1000) / fps)
}

/** The sounds mixed down, and the animation length that fits them (null when sound is off). */
async function soundtrack(p: DrawParams): Promise<{ audio: AudioBuffer; duration: number } | null> {
  if (!p.sound.enabled) return null
  const bank = await loadSfx()
  if (bank.size === 0) return null
  const duration = mixDuration(p.entries, p.anim, bank)
  return { audio: await renderMix(p.entries, p.anim, bank, p.sound.volume, duration), duration }
}

export async function exportWav(p: DrawParams): Promise<Blob> {
  const track = await soundtrack({ ...p, sound: { ...p.sound, enabled: true } })
  if (!track) throw new Error('no sound files')
  return encodeWav(track.audio)
}

export async function exportVideo(
  p: DrawParams,
  scale: number,
  container: 'webm' | 'mp4',
  onProgress: Progress,
): Promise<Blob> {
  const { canvas, ctx } = makeCanvas(p, scale, true)
  const fps = p.anim.fps
  const codec = container === 'webm' ? 'vp9' : 'avc'
  if (!(await canEncodeVideo(codec, { width: canvas.width, height: canvas.height }))) {
    throw new UnsupportedError(codec)
  }
  // MP4/H.264 has no alpha: a transparent feed goes on green instead.
  const bg = backgroundColor(p.style)
  const transparent = bg === null && container === 'webm'
  const fill = bg ?? (container === 'mp4' ? '#00ff00' : null)

  const track = await soundtrack(p)
  const audioCodec = container === 'webm' ? 'opus' : 'aac'
  if (track && !(await canEncodeAudio(audioCodec))) throw new UnsupportedError(audioCodec)

  const output = new Output({
    format: container === 'webm' ? new WebMOutputFormat() : new Mp4OutputFormat(),
    target: new BufferTarget(),
  })
  const source = new CanvasSource(canvas, {
    codec,
    quality: QUALITY_HIGH,
    alpha: transparent ? 'keep' : 'discard',
  })
  output.addVideoTrack(source, { frameRate: fps })
  const audioSource = track ? new AudioBufferSource({ codec: audioCodec, quality: QUALITY_HIGH }) : null
  if (audioSource) output.addAudioTrack(audioSource)
  await output.start()
  if (audioSource && track) {
    await audioSource.add(track.audio)
    audioSource.close()
  }

  const times = frameTimes(track?.duration ?? totalDuration(p.entries.length, p.anim), fps)
  for (let i = 0; i < times.length; i++) {
    drawFeed(ctx, p, scale, times[i], fill)
    await source.add(i / fps, 1 / fps)
    if (i % 10 === 0) onProgress(i / times.length)
  }
  await output.finalize()
  const buf = (output.target as BufferTarget).buffer
  if (!buf) throw new Error('empty output')
  onProgress(1)
  return new Blob([buf], { type: container === 'webm' ? 'video/webm' : 'video/mp4' })
}

export async function exportGif(p: DrawParams, scale: number, onProgress: Progress): Promise<Blob> {
  const { canvas, ctx } = makeCanvas(p, scale, false, true)
  const fps = 25 // GIF delays are in 1/100 s; browsers slow down anything faster than ~50 fps
  const bg = backgroundColor(p.style)
  const gif = GIFEncoder()
  const times = frameTimes(totalDuration(p.entries.length, p.anim), fps)
  for (let i = 0; i < times.length; i++) {
    drawFeed(ctx, p, scale, times[i], bg)
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    if (bg === null) {
      const palette = quantize(data, 256, { format: 'rgba4444', oneBitAlpha: true })
      const index = applyPalette(data, palette, 'rgba4444')
      const ti = palette.findIndex((c) => c[3] === 0)
      gif.writeFrame(index, canvas.width, canvas.height, {
        palette,
        delay: 1000 / fps,
        transparent: ti >= 0,
        transparentIndex: Math.max(ti, 0),
      })
    } else {
      const palette = quantize(data, 256)
      const index = applyPalette(data, palette)
      gif.writeFrame(index, canvas.width, canvas.height, { palette, delay: 1000 / fps })
    }
    onProgress(i / times.length)
    if (i % 3 === 0) await nextTick()
  }
  gif.finish()
  onProgress(1)
  return new Blob([gif.bytes()], { type: 'image/gif' })
}

export async function exportPngSequence(p: DrawParams, scale: number, onProgress: Progress): Promise<Blob> {
  const { canvas, ctx } = makeCanvas(p, scale)
  const fps = p.anim.fps
  const bg = backgroundColor(p.style)
  // as long as the WAV soundtrack when sound is on, so the two line up in an editor
  const track = await soundtrack(p)
  const times = frameTimes(track?.duration ?? totalDuration(p.entries.length, p.anim), fps)
  const files: Record<string, Uint8Array> = {}
  for (let i = 0; i < times.length; i++) {
    drawFeed(ctx, p, scale, times[i], bg)
    const blob = await toPngBlob(canvas)
    files[`killfeed_${String(i).padStart(5, '0')}.png`] = new Uint8Array(await blob.arrayBuffer())
    onProgress((i / times.length) * 0.95)
  }
  // PNGs are already compressed: store them as they are.
  const zip = zipSync(files, { level: 0 })
  onProgress(1)
  return new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
}
