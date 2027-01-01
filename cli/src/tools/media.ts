/** Audio and video tools. The site's FFmpeg commands run in the ffmpeg program of this computer. */
import { effectArgs, type AudioEffect, type EffectSettings } from '@/components/tools/convert/media/effects'
import { MEDIA, type AudioFmt, type MediaFmt, type VideoFmt } from '@/lib/convert/media/formats'
import { planFfmpeg, type MediaSettings } from '@/lib/convert/media/plan'
import { frameTimes } from '@/lib/files/video/frame-times'
import { MAX_ROUNDS, nextBitrate, planSize } from '@/lib/files/video/size-plan'
import { formatBytes } from '@/lib/utils'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { InputError, extensionOf, parseSeconds, parseSize, plural, stem, tool, type Disk, type Progress, type Result } from '../tool'

const AUDIO = Object.keys(MEDIA).filter((k): k is AudioFmt => MEDIA[k as MediaFmt].kind === 'audio')
const VIDEO = Object.keys(MEDIA).filter((k): k is VideoFmt => MEDIA[k as MediaFmt].kind === 'video')
const VIDEO_INPUTS = [...VIDEO.flatMap((f) => MEDIA[f].ext), 'gif']
const AUDIO_INPUTS = [...AUDIO.flatMap((f) => MEDIA[f].ext), ...VIDEO.flatMap((f) => MEDIA[f].ext)]
const AUDIO_TARGETS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac', 'aiff', 'wma'] as const satisfies readonly AudioFmt[]
const VIDEO_TARGETS = ['mp4', 'webm', 'mov', 'mkv', 'avi', 'gif', 'wmv', 'flv', '3gp', 'mpeg', 'ogv'] as const satisfies readonly MediaFmt[]

const SETTINGS: MediaSettings = { bitrate: 192, bitDepth: 16, flacLevel: 5, sampleRate: 0, channels: 0, quality: 'balanced', maxHeight: 0, forceEncode: false, gifFps: 12, gifWidth: 480, start: 0, length: 0 }
const EFFECT: EffectSettings = { speed: 1, keepPitch: true, gainDb: 0, limiter: true, lufs: -16, fadeIn: 0, fadeOut: 0, semitones: 0, start: 0, length: 0, format: 'same' }

const MISSING = `This tool needs the ffmpeg program, and it is not installed. Install it with "brew install ffmpeg" (macOS), "winget install ffmpeg" (Windows) or "apt install ffmpeg" (Linux). Without it, use the browser: https://onthisdevice.com/video-converter`

interface Facts {
  duration: number
  videoCodec: string | null
  audioCodec: string | null
  sampleRate: number
  width: number
  height: number
  fps: number
}

function run(program: string, args: readonly string[], folder: string, onOutput?: (text: string) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { cwd: folder, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    const out: Buffer[] = []
    let errors = ''
    child.stdout.on('data', (data: Buffer) => (onOutput ? onOutput(data.toString()) : out.push(data)))
    child.stderr.on('data', (data: Buffer) => {
      errors = (errors + data.toString()).slice(-4000)
    })
    child.on('error', (error: NodeJS.ErrnoException) => reject(error.code === 'ENOENT' ? new InputError(MISSING) : error))
    child.on('close', (code) => {
      if (code === 0) resolve(Buffer.concat(out).toString('utf8'))
      else reject(new Error(`ffmpeg stopped: ${errors.trim().split('\n').slice(-3).join(' ') || `code ${code}`}`))
    })
  })
}

interface Probe {
  format?: { duration?: string }
  streams?: { codec_type?: string; codec_name?: string; sample_rate?: string; width?: number; height?: number; avg_frame_rate?: string; disposition?: { attached_pic?: number } }[]
}

/** Only local files can be opened, also when a playlist inside the file names an address. */
const LOCAL = ['-protocol_whitelist', 'file,crypto,data']

async function probe(input: string, folder: string): Promise<Facts> {
  const text = await run('ffprobe', ['-v', 'error', ...LOCAL, '-show_format', '-show_streams', '-of', 'json', input], folder)
  const { format, streams = [] } = JSON.parse(text) as Probe
  // The cover of a song is a video stream with one picture.
  const video = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic)
  const audio = streams.find((s) => s.codec_type === 'audio')
  const [frames, seconds] = (video?.avg_frame_rate ?? '0/1').split('/').map(Number)
  return {
    duration: Number(format?.duration ?? 0) || 0,
    videoCodec: video?.codec_name ?? null,
    audioCodec: audio?.codec_name ?? null,
    sampleRate: Number(audio?.sample_rate ?? 0),
    width: video?.width ?? 0,
    height: video?.height ?? 0,
    fps: seconds ? frames / seconds : 0,
  }
}

interface Bench {
  input: string
  facts: Facts
  folder: string
  ffmpeg(args: readonly string[], seconds?: number): Promise<void>
}

/** A temporary folder with the facts of the input. The folder is deleted after the result is written. */
async function withFfmpeg(file: File, disk: Disk, needs: 'video' | 'audio', progress: Progress, work: (bench: Bench) => Promise<Result>): Promise<Result> {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'onthisdevice-'))
  const cleanup = () => fs.rmSync(folder, { recursive: true, force: true })
  try {
    let [input] = disk.paths
    if (input === null) {
      input = path.join(folder, `input.${extensionOf(file.name)}`)
      await fs.promises.writeFile(input, file.stream())
    }
    const facts = await probe(input, folder)
    if (needs === 'video' && !facts.videoCodec) throw new InputError(`${file.name} has no video.`)
    if (needs === 'audio' && !facts.audioCodec) throw new InputError(`${file.name} has no sound.`)
    const ffmpeg = async (args: readonly string[], seconds = facts.duration) => {
      const safe = args.flatMap((arg) => (arg === '-i' ? [...LOCAL, '-i'] : [arg]))
      await run('ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', '-progress', 'pipe:1', '-y', ...safe], folder, (text) => {
        const time = /out_time_us=(\d+)/.exec(text)
        if (time && seconds > 0) progress(Number(time[1]) / 1e6 / seconds)
      })
    }
    return { ...(await work({ input, facts, folder, ffmpeg })), cleanup }
  } catch (error) {
    cleanup()
    throw error
  }
}

const result = async (bench: Bench, output: string, name: string, summary: string, before: number, notes: string[] = []): Promise<Result> => {
  const data = await fs.openAsBlob(path.join(bench.folder, output))
  return { files: [{ name, data }], summary: `${summary} ${formatBytes(before)} to ${formatBytes(data.size)}.`, notes }
}

/** The part from `start` to `end` in seconds. A length of 0 goes to the end. */
function part(start: string | undefined, end: string | undefined): { start: number; length: number } {
  const from = start === undefined ? 0 : parseSeconds(start)
  if (end === undefined) return { start: from, length: 0 }
  const length = parseSeconds(end) - from
  if (length <= 0) throw new InputError('--end must be later than --start.')
  return { start: from, length }
}

const START = { type: 'text', example: '0:30', about: 'Start of the part, in seconds or as 1:30.' } as const
const END = { type: 'text', example: '1:45', about: 'End of the part.' } as const
const QUALITY = { type: 'choice', values: ['high', 'balanced', 'small'], default: 'balanced', about: 'Quality of the video when it is encoded.' } as const

const effect = (kind: AudioEffect, name: string, about: string, suffix: string) => ({
  name, about, group: 'media', accepts: AUDIO_INPUTS, takes: 'each',
  work: (file: File, settings: Partial<EffectSettings>, progress: Progress, disk: Disk, summary: string) =>
    withFfmpeg(file, disk, 'audio', progress, async (bench) => {
      const plan = effectArgs(kind, { ...EFFECT, ...settings }, { ext: extensionOf(file.name), duration: bench.facts.duration, sampleRate: bench.facts.sampleRate }, bench.input)
      await bench.ffmpeg(plan.args, plan.duration)
      return result(bench, plan.output, `${stem(file.name)}-${suffix}.${plan.ext}`, summary, file.size)
    }),
}) as const

const speed = effect('speed', 'audio-speed-changer', 'Make a recording faster or slower.', 'speed')
const volume = effect('volume', 'volume-booster', 'Make a recording louder or quieter. A limiter stops distortion.', 'volume')
const loudness = effect('normalize', 'normalize-audio', 'Give recordings the same loudness, measured in LUFS.', 'normalized')
const reverse = effect('reverse', 'reverse-audio', 'Play a recording backward.', 'reversed')

export const mediaTools = [
  tool({
    name: 'video-converter',
    group: 'media',
    about: 'Convert videos to MP4, WebM, MOV, MKV, AVI, GIF and more. Needs ffmpeg on this computer.',
    accepts: VIDEO_INPUTS,
    takes: 'each',
    options: {
      to: { type: 'choice', values: VIDEO_TARGETS, required: true, about: 'The new format.' },
      quality: QUALITY,
      height: { type: 'number', min: 16, max: 4320, whole: true, about: 'Largest height in pixels, such as 720.' },
      start: START,
      end: END,
      fps: { type: 'number', default: 12, min: 1, max: 50, about: 'Pictures per second, for GIF.' },
      width: { type: 'number', default: 480, min: 16, max: 3840, whole: true, about: 'Width in pixels, for GIF.' },
    },
    run: ([file], o, progress, disk) =>
      withFfmpeg(file, disk, 'video', progress, async (bench) => {
        const plan = planFfmpeg(o.to, bench.input, { ...SETTINGS, quality: o.quality, maxHeight: o.height ?? 0, gifFps: o.fps, gifWidth: o.width, ...part(o.start, o.end) }, bench.facts)
        await bench.ffmpeg(plan.args)
        return result(bench, plan.output, `${stem(file.name)}.${plan.ext}`, `${plan.summary}.`, file.size)
      }),
  }),
  tool({
    name: 'audio-converter',
    group: 'media',
    about: 'Convert audio, or take the sound out of a video: MP3, WAV, M4A, OGG, Opus, FLAC and more. Needs ffmpeg on this computer.',
    accepts: AUDIO_INPUTS,
    takes: 'each',
    options: {
      to: { type: 'choice', values: AUDIO_TARGETS, default: 'mp3', about: 'The new format.' },
      bitrate: { type: 'number', default: 192, min: 8, max: 512, whole: true, about: 'Kilobits per second, for the formats with loss.' },
      mono: { type: 'flag', about: 'One channel.' },
      rate: { type: 'number', min: 8000, max: 192000, whole: true, about: 'Sample rate in Hz, such as 16000.' },
      start: START,
      end: END,
    },
    run: ([file], o, progress, disk) =>
      withFfmpeg(file, disk, 'audio', progress, async (bench) => {
        const plan = planFfmpeg(o.to, bench.input, { ...SETTINGS, bitrate: o.bitrate, channels: o.mono ? 1 : 0, sampleRate: o.rate ?? 0, ...part(o.start, o.end) }, bench.facts)
        await bench.ffmpeg(plan.args)
        return result(bench, plan.output, `${stem(file.name)}.${plan.ext}`, `${plan.summary}.`, file.size)
      }),
  }),
  tool({
    name: 'compress-video',
    group: 'media',
    about: 'Make a video smaller: by quality, or to a size such as 10mb. The result is an MP4. Needs ffmpeg on this computer.',
    accepts: VIDEO_INPUTS,
    takes: 'each',
    options: {
      size: { type: 'text', example: '10mb', about: 'Make the video at most this large. Replaces quality.' },
      quality: { ...QUALITY, default: 'small' },
      height: { type: 'number', min: 16, max: 4320, whole: true, about: 'Largest height in pixels, such as 720.' },
      mute: { type: 'flag', about: 'Leave out the sound.' },
    },
    run: ([file], o, progress, disk) =>
      withFfmpeg(file, disk, 'video', progress, async (bench) => {
        const { facts, input, folder } = bench
        const name = `${stem(file.name)}-compressed.mp4`
        const audio = o.mute || !facts.audioCodec ? ['-an'] : ['-map', '0:a:0?', '-c:a', 'aac']
        const encoder = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']
        if (o.size === undefined) {
          const scale = o.height && facts.height > o.height ? `scale=-2:${2 * Math.floor(o.height / 2)}` : 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
          const crf = { high: '23', balanced: '26', small: '30' }[o.quality]
          await bench.ffmpeg(['-i', input, '-map', '0:v:0', '-vf', scale, ...encoder, '-crf', crf, ...audio, ...(audio.includes('aac') ? ['-b:a', '128k'] : []), '-movflags', '+faststart', 'output.mp4'])
          return result(bench, 'output.mp4', name, 'Compressed.', file.size)
        }
        const limit = parseSize(o.size)
        if (facts.duration <= 0) throw new InputError(`The length of ${file.name} is not known, so a size cannot be planned. Use --quality.`)
        const plan = planSize({ ...facts, hasAudio: facts.audioCodec !== null }, { targetBytes: limit, keepAudio: !o.mute, shortSide: o.height ?? 0 })
        if (!plan.ok) throw new InputError(`${file.name} is too long for ${o.size}. That size holds ${Math.max(1, plan.maxSeconds)} seconds. Trim it first, or choose a larger size.`)
        const { width, height, fps, audioKbps, audioChannels } = plan.plan
        const video = ['-i', input, '-map', '0:v:0', '-vf', `scale=${width}:${height},fps=${Number(fps.toFixed(3))}`, ...encoder, '-g', String(Math.round(fps * 5)), '-passlogfile', 'pass']
        const sound = audioKbps === 0 ? ['-an'] : [...audio, '-b:a', `${audioKbps}k`, '-ac', String(audioChannels)]
        const audioBytes = (audioKbps * 1000 * facts.duration) / 8
        const output = path.join(folder, 'output.mp4')
        let kbps = plan.plan.videoKbps
        let previous: { size: number; kbps: number } | null = null
        let best = Infinity
        for (let round = 0; round < MAX_ROUNDS; round++) {
          const rate = ['-b:v', `${Math.round(kbps)}k`]
          await bench.ffmpeg([...video, ...rate, '-pass', '1', '-an', '-f', 'null', '-'])
          await bench.ffmpeg([...video, ...rate, '-pass', '2', ...sound, '-movflags', '+faststart', 'output.mp4'])
          const { size } = fs.statSync(output)
          if (size <= limit && (best === Infinity || size > best)) {
            best = size
            fs.copyFileSync(output, path.join(folder, 'best.mp4'))
          }
          const next = nextBitrate(limit, size, audioBytes, kbps, previous)
          if (next === null) break
          previous = { size, kbps }
          kbps = next
        }
        if (best === Infinity) throw new InputError(`${file.name} cannot be made as small as ${o.size}. Choose a larger size.`)
        return result(bench, 'best.mp4', name, `Fits into ${o.size} at ${width}x${height}, ${Math.round(fps)} pictures per second.`, file.size)
      }),
  }),
  tool({
    name: 'trim-video',
    group: 'media',
    about: 'Cut a part out of a video. Needs ffmpeg on this computer.',
    accepts: VIDEO_INPUTS.filter((e) => e !== 'gif'),
    takes: 'each',
    options: { start: START, end: END, fast: { type: 'flag', about: 'Copy without encoding. The cut can start a few seconds early.' } },
    run: ([file], o, progress, disk) =>
      withFfmpeg(file, disk, 'video', progress, async (bench) => {
        if (o.start === undefined && o.end === undefined) throw new InputError('Give --start, --end or both.')
        const { start, length } = part(o.start, o.end)
        if (start >= bench.facts.duration && bench.facts.duration > 0) throw new InputError(`${file.name} is ${bench.facts.duration.toFixed(1)} seconds long, so it ends before --start.`)
        const extension = o.fast ? extensionOf(file.name) : 'mp4'
        const cut = ['-ss', start.toFixed(3), '-i', bench.input, ...(length ? ['-t', length.toFixed(3)] : [])]
        const codec = o.fast ? ['-c', 'copy', '-avoid_negative_ts', 'make_zero'] : ['-map', '0:v:0', '-map', '0:a:0?', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart']
        const seconds = length || bench.facts.duration - start
        await bench.ffmpeg([...cut, ...codec, `output.${extension}`], seconds)
        return result(bench, `output.${extension}`, `${stem(file.name)}-trimmed.${extension}`, `Kept ${seconds.toFixed(1)} seconds.`, file.size)
      }),
  }),
  tool({
    name: 'mute-video',
    group: 'media',
    about: 'Remove the sound from a video. The picture is copied without loss. Needs ffmpeg on this computer.',
    accepts: VIDEO_INPUTS.filter((e) => e !== 'gif'),
    takes: 'each',
    options: {},
    run: ([file], _options, progress, disk) =>
      withFfmpeg(file, disk, 'video', progress, async (bench) => {
        const output = `output.${extensionOf(file.name)}`
        await bench.ffmpeg(['-i', bench.input, '-map', '0:v:0', '-c:v', 'copy', '-an', output])
        return result(bench, output, `${stem(file.name)}-muted.${extensionOf(file.name)}`, 'Removed the sound.', file.size)
      }),
  }),
  tool({
    name: 'extract-frames-from-video',
    group: 'media',
    about: 'Save pictures from a video: at certain times, every few seconds, or a number of them. Needs ffmpeg on this computer.',
    accepts: VIDEO_INPUTS,
    takes: 'each',
    options: {
      at: { type: 'text', example: '0:05,1:30', about: 'One picture at each of these times.' },
      every: { type: 'number', min: 0.04, about: 'One picture every this many seconds.' },
      count: { type: 'number', min: 1, max: 1000, whole: true, about: 'This many pictures over the whole video. Default: 10.' },
      format: { type: 'choice', values: ['jpg', 'png'], default: 'jpg', about: 'Type of the pictures.' },
    },
    run: ([file], o, progress, disk) =>
      withFfmpeg(file, disk, 'video', () => {}, async (bench) => {
        const { duration } = bench.facts
        const range = { start: 0, end: duration }
        const times = o.at !== undefined ? o.at.split(',').map(parseSeconds) : frameTimes(o.every !== undefined ? { ...range, type: 'interval', seconds: o.every } : { ...range, type: 'count', count: o.count ?? 10 }, duration)
        if (times.length > 1000) throw new InputError(`This gives ${times.length} pictures. The most is 1000.`)
        const late = times.find((t) => duration > 0 && t > duration)
        if (late !== undefined) throw new InputError(`${file.name} is ${duration.toFixed(1)} seconds long, so there is no picture at ${late}.`)
        const files = []
        for (const [i, time] of times.entries()) {
          const name = `frame-${String(i + 1).padStart(String(times.length).length, '0')}-${time.toFixed(2)}s.${o.format}`
          await bench.ffmpeg(['-ss', Math.max(0, time).toFixed(3), '-i', bench.input, '-frames:v', '1', '-q:v', '2', '-update', '1', name])
          // Right at the end there can be no picture left.
          if (fs.existsSync(path.join(bench.folder, name))) files.push({ name: `${stem(file.name)}-frames/${name}`, data: await fs.openAsBlob(path.join(bench.folder, name)) })
          progress((i + 1) / times.length)
        }
        if (files.length === 0) throw new InputError('No picture could be read at these times.')
        return { files, summary: `Saved ${plural(files.length, 'picture')}.` }
      }),
  }),
  tool({
    name: 'trim-audio',
    group: 'media',
    about: 'Cut a part out of a recording, with a fade if you like. Needs ffmpeg on this computer.',
    accepts: AUDIO_INPUTS,
    takes: 'each',
    options: {
      start: START,
      end: END,
      'fade-in': { type: 'number', default: 0, min: 0, max: 60, about: 'Seconds of fade at the start.' },
      'fade-out': { type: 'number', default: 0, min: 0, max: 60, about: 'Seconds of fade at the end.' },
    },
    run: ([file], o, progress, disk) => {
      if (o.start === undefined && o.end === undefined) throw new InputError('Give --start, --end or both.')
      return effect('ringtone', 'trim-audio', '', 'trimmed').work(file, { ...part(o.start, o.end), fadeIn: o['fade-in'], fadeOut: o['fade-out'] }, progress, disk, 'Trimmed.')
    },
  }),
  tool({
    ...speed,
    options: { speed: { type: 'number', required: true, min: 0.25, max: 4, about: '1.5 is one and a half times as fast.' }, pitch: { type: 'flag', about: 'Change the pitch too, like a tape.' } },
    run: ([file], o, progress, disk) => speed.work(file, { speed: o.speed, keepPitch: !o.pitch }, progress, disk, `${o.speed} times the speed.`),
  }),
  tool({
    ...volume,
    options: { db: { type: 'number', required: true, min: -24, max: 24, about: 'Decibels. 6 doubles the signal.' } },
    run: ([file], o, progress, disk) => volume.work(file, { gainDb: o.db }, progress, disk, `Changed the volume by ${o.db} dB.`),
  }),
  tool({
    ...loudness,
    options: { lufs: { type: 'number', default: -16, min: -40, max: -5, about: '-14 for music platforms, -16 for podcasts, -23 for television in Europe.' } },
    run: ([file], o, progress, disk) => loudness.work(file, { lufs: o.lufs }, progress, disk, `Set to ${o.lufs} LUFS.`),
  }),
  tool({ ...reverse, options: {}, run: ([file], _options, progress, disk) => reverse.work(file, {}, progress, disk, 'Reversed.') }),
]
