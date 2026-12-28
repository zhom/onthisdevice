/** Takes still pictures out of a video at exact times. */
import { ALL_FORMATS, BlobSource, CanvasSink, Input, type InputVideoTrack } from 'mediabunny'
import { CancelledError, UserError, type Report } from '../jobs'
import type { FrameWish, StillFormat } from './frame-times'
import { frameName, frameTimes } from './frame-times'

export interface Still {
  blob: Blob
  name: string
  /** Seconds from the start of the video. */
  time: number
  width: number
  height: number
}

export interface OpenVideo {
  duration: number
  width: number
  height: number
  fps: number
  still(time: number, format: StillFormat, base: string): Promise<Still>
  stills(wish: FrameWish, format: StillFormat, base: string, each: (still: Still) => void, report: Report, signal: AbortSignal): Promise<void>
  close(): void
}

const JPEG_QUALITY = 0.93

async function encode(canvas: HTMLCanvasElement | OffscreenCanvas, format: StillFormat): Promise<Blob> {
  const type = format === 'png' ? 'image/png' : 'image/jpeg'
  if ('convertToBlob' in canvas) return canvas.convertToBlob({ type, quality: JPEG_QUALITY })
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be encoded'))), type, JPEG_QUALITY))
}

export async function openVideo(file: Blob): Promise<OpenVideo> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  let track: InputVideoTrack | null = null
  try {
    track = await input.getPrimaryVideoTrack()
  } catch {
    // Handled below with the same message.
  }
  if (!track) {
    input.dispose()
    throw new UserError('The page found no video in this file. It reads MP4, MOV, WebM, MKV and TS. Convert other files to MP4 first.')
  }
  if (!(await track.canDecode())) {
    const codec = track.codec
    input.dispose()
    throw new UserError(`This browser cannot decode this video${codec ? ` (${codec.toUpperCase()})` : ''}. Try Chrome or Safari, or convert the file to MP4 first.`)
  }
  const width = await track.getDisplayWidth()
  const height = await track.getDisplayHeight()
  const first = await track.getFirstTimestamp()
  const duration = (await track.computeDuration()) - first
  const stats = await track.computePacketStats(200)
  const sink = new CanvasSink(track, { poolSize: 2 })
  const digits = (count: number) => Math.max(3, String(count).length)

  return {
    duration,
    width,
    height,
    fps: stats.averagePacketRate || 30,
    async still(time, format, base) {
      const frame = await sink.getCanvas(first + Math.min(time, Math.max(0, duration - 0.001)))
      if (!frame) throw new UserError('There is no picture at this time.')
      const at = Math.max(0, frame.timestamp - first)
      return { blob: await encode(frame.canvas, format), name: frameName(base, null, at, format), time: at, width, height }
    },
    async stills(wish, format, base, each, report, signal) {
      const check = () => {
        if (signal.aborted) throw new CancelledError()
      }
      let index = 0
      const add = async (canvas: HTMLCanvasElement | OffscreenCanvas, timestamp: number, total: number) => {
        const at = Math.max(0, timestamp - first)
        index++
        each({ blob: await encode(canvas, format), name: frameName(base, String(index).padStart(digits(total), '0'), at, format), time: at, width, height })
      }
      if (wish.type === 'all') {
        const total = Math.round((wish.end - wish.start) * (stats.averagePacketRate || 30))
        for await (const frame of sink.canvases(first + wish.start, first + wish.end)) {
          check()
          await add(frame.canvas, frame.timestamp, total)
          report(Math.min(1, (frame.timestamp - first - wish.start) / Math.max(0.01, wish.end - wish.start)))
        }
        return
      }
      const times = frameTimes(wish, duration)
      let done = 0
      for await (const frame of sink.canvasesAtTimestamps(times.map((t) => first + t))) {
        check()
        if (frame) await add(frame.canvas, frame.timestamp, times.length)
        report(++done / times.length)
      }
    },
    close: () => input.dispose(),
  }
}
