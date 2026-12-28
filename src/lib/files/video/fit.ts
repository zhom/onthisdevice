/**
 * Encodes a video so that the file fits a size. The first round uses the planned bitrate, the
 * page weighs the result, and the next round corrects the bitrate. WebCodecs does it when the
 * browser can write H.264 and AAC, else FFmpeg encodes in two passes.
 */
import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, canEncodeAudio, canEncodeVideo } from 'mediabunny'
import { inputName, runFFmpeg, terminateEngine } from '@/components/tools/media/_ffmpeg'
import { CancelledError, UserError } from '../jobs'
import { MAX_ROUNDS, nextBitrate, type SizePlan, type VideoFacts } from './size-plan'

export interface FitProgress {
  round: number
  /** 0 to 1 inside the round. */
  fraction: number
}

export interface FitResult {
  blob: Blob
  rounds: number
  engine: 'browser' | 'ffmpeg'
}

export async function readFacts(file: File): Promise<VideoFacts | null> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  try {
    const video = await input.getPrimaryVideoTrack()
    if (!video) return null
    const audio = await input.getPrimaryAudioTrack()
    const stats = await video.computePacketStats(200)
    const duration = await input.computeDuration()
    const width = await video.getDisplayWidth()
    const height = await video.getDisplayHeight()
    if (!(duration > 0) || !(width > 0)) return null
    return { duration, width, height, fps: Math.min(120, Math.max(1, stats.averagePacketRate || 30)), hasAudio: audio !== null }
  } catch {
    return null
  } finally {
    input.dispose()
  }
}

type Encode = (videoKbps: number, onProgress: (fraction: number) => void) => Promise<Blob>

async function browserEncoder(file: File, plan: SizePlan, signal: AbortSignal): Promise<Encode | null> {
  if (typeof VideoEncoder === 'undefined') return null
  const { width, height } = plan
  if (!(await canEncodeVideo('avc', { width, height, bitrate: plan.videoKbps * 1000 }).catch(() => false))) return null
  const probe = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  let copyAudio = false
  try {
    const video = await probe.getPrimaryVideoTrack()
    if (!video || !(await video.canDecode())) return null
    const audio = await probe.getPrimaryAudioTrack()
    if (audio && plan.audioKbps > 0) {
      const stats = await audio.computePacketStats(300)
      copyAudio = audio.codec === 'aac' && stats.averageBitrate <= plan.audioKbps * 1150
      if (!copyAudio && !((await audio.canDecode()) && (await canEncodeAudio('aac', { numberOfChannels: plan.audioChannels, sampleRate: 48_000, bitrate: plan.audioKbps * 1000 }).catch(() => false)))) return null
    }
  } catch {
    return null
  } finally {
    probe.dispose()
  }

  return async (videoKbps, onProgress) => {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
    try {
      const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
      const conversion = await Conversion.init({
        input,
        output,
        tracks: 'primary',
        showWarnings: false,
        video: { codec: 'avc', width, height, fit: 'fill', frameRate: plan.fps, bitrate: Math.round(videoKbps * 1000), keyFrameInterval: 5, forceTranscode: true },
        audio: plan.audioKbps === 0 ? { discard: true } : copyAudio ? {} : { codec: 'aac', bitrate: plan.audioKbps * 1000, numberOfChannels: plan.audioChannels, sampleRate: 48_000, forceTranscode: true },
      })
      if (!conversion.isValid) throw new Error('This video cannot be converted here')
      conversion.onProgress = onProgress
      const abort = () => void conversion.cancel()
      signal.addEventListener('abort', abort)
      try {
        await conversion.execute()
      } finally {
        signal.removeEventListener('abort', abort)
      }
      if (!output.target.buffer) throw new Error('The video came out empty')
      return new Blob([output.target.buffer], { type: 'video/mp4' })
    } finally {
      input.dispose()
    }
  }
}

/** The two command lines of a two-pass x264 encode. */
export function twoPassArgs(input: string, plan: SizePlan, videoKbps: number): string[][] {
  const video = ['-i', input, '-map', '0:v:0', '-vf', `scale=${plan.width}:${plan.height},fps=fps=min(${Number(plan.fps.toFixed(3))}\\,source_fps)`, '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-b:v', `${Math.round(videoKbps)}k`, '-g', String(Math.round(plan.fps * 5)), '-passlogfile', 'fit']
  const audio = plan.audioKbps === 0 ? ['-an'] : ['-map', '0:a:0?', '-c:a', 'aac', '-b:a', `${plan.audioKbps}k`, '-ac', String(plan.audioChannels)]
  return [
    ['-y', ...video, '-pass', '1', '-an', '-f', 'null', '-'],
    ['-y', ...video, '-pass', '2', ...audio, '-movflags', '+faststart', 'output.mp4'],
  ]
}

function ffmpegEncoder(file: File, plan: SizePlan, duration: number, signal: AbortSignal): Encode {
  return async (videoKbps, onProgress) => {
    const input = inputName(file)
    const abort = () => terminateEngine()
    signal.addEventListener('abort', abort)
    try {
      const { blob } = await runFFmpeg({ inputs: [{ name: input, data: file }], commands: twoPassArgs(input, plan, videoKbps), output: 'output.mp4', mime: 'video/mp4', durationSec: duration, temps: ['fit-0.log', 'fit-0.log.mbtree'], onProgress: (p) => onProgress(p / 100) })
      return blob
    } catch (err) {
      if (signal.aborted) throw new CancelledError()
      throw new UserError(err instanceof Error ? err.message : 'FFmpeg could not encode this video.')
    } finally {
      signal.removeEventListener('abort', abort)
    }
  }
}

export async function fitToSize(file: File, facts: VideoFacts, plan: SizePlan, targetBytes: number, onProgress: (p: FitProgress) => void, signal: AbortSignal): Promise<FitResult> {
  let engine: FitResult['engine'] = 'browser'
  const browser = await browserEncoder(file, plan, signal)
  let encode = browser ?? ffmpegEncoder(file, plan, facts.duration, signal)
  if (!browser) engine = 'ffmpeg'
  const audioBytes = (plan.audioKbps * 1000 * facts.duration) / 8
  let kbps = plan.videoKbps
  let previous: { size: number; kbps: number } | null = null
  let best: Blob | null = null
  let rounds = 0
  while (rounds < MAX_ROUNDS) {
    rounds++
    const round = rounds
    onProgress({ round, fraction: 0 })
    let blob: Blob
    try {
      blob = await encode(kbps, (fraction) => onProgress({ round, fraction }))
    } catch (err) {
      if (signal.aborted) throw new CancelledError()
      if (engine === 'ffmpeg') throw err
      // Some encoders accept the settings and then fail on the first frame.
      engine = 'ffmpeg'
      encode = ffmpegEncoder(file, plan, facts.duration, signal)
      rounds--
      continue
    }
    if (signal.aborted) throw new CancelledError()
    if (blob.size <= targetBytes && (!best || blob.size > best.size)) best = blob
    const next = nextBitrate(targetBytes, blob.size, audioBytes, kbps, previous)
    // FFmpeg is slow and its two passes land close, so a result that fits is good enough.
    if (next === null || (engine === 'ffmpeg' && best)) break
    previous = { size: blob.size, kbps }
    kbps = Math.max(20, next)
  }
  if (!best) throw new UserError('The video did not get small enough at this picture size. Choose a smaller picture size, remove the sound, or cut the video shorter.')
  return { blob: best, rounds, engine }
}
