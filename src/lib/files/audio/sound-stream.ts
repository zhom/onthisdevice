/** Reads the sound of a file as a stream of pieces, so a recording of several hours fits in memory. */
import { ALL_FORMATS, AudioBufferSink, BlobSource, Input } from 'mediabunny'
import { UserError } from '../jobs'
import { BlobSink } from '../archive/chunks'

export interface SoundStream {
  rate: number
  channels: number
  duration: number
  /** Can be called again to read from the start. */
  pieces(): AsyncGenerator<Float32Array[]>
  close(): void
}

const planes = (buffer: AudioBuffer): Float32Array[] => Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c))

/** Web Audio decodes the whole file at once. It is the way out for formats that WebCodecs does not have. */
async function openWhole(file: Blob): Promise<SoundStream> {
  let buffer: AudioBuffer
  try {
    buffer = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(await file.arrayBuffer())
  } catch (err) {
    if (err instanceof RangeError) throw err
    throw new UserError('This browser cannot read the sound in this file. Convert it to MP3 or WAV first.')
  }
  return {
    rate: buffer.sampleRate,
    channels: buffer.numberOfChannels,
    duration: buffer.duration,
    async *pieces() {
      const size = 1 << 16
      for (let at = 0; at < buffer.length; at += size) yield planes(buffer).map((c) => c.subarray(at, at + size))
    },
    close: () => {},
  }
}

export async function openSound(file: Blob): Promise<SoundStream> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  try {
    const track = await input.getPrimaryAudioTrack()
    if (!track) {
      if (await input.getPrimaryVideoTrack()) throw new UserError('This video has no sound track.')
      throw new Error('no track')
    }
    if (!(await track.canDecode())) throw new Error('no decoder')
    const duration = (await track.computeDuration()) - (await track.getFirstTimestamp())
    const { sampleRate: rate, numberOfChannels: channels } = track
    return {
      rate,
      channels,
      duration,
      async *pieces() {
        for await (const { buffer } of new AudioBufferSink(track).buffers()) {
          const p = planes(buffer)
          // Some files change the number of channels in the middle.
          while (p.length < channels) p.push(p[p.length - 1])
          yield p.slice(0, channels)
        }
      },
      close: () => input.dispose(),
    }
  } catch (err) {
    input.dispose()
    if (err instanceof UserError) throw err
    return openWhole(file)
  }
}

/** Writes 16-bit WAV piece by piece. */
export class WavWriter {
  frames = 0
  private readonly sink = new BlobSink()
  private readonly rate: number
  private readonly channels: number
  constructor(rate: number, channels: number) {
    this.rate = rate
    this.channels = channels
  }

  write(planes: readonly Float32Array[]): void {
    const length = planes[0]?.length ?? 0
    const n = this.channels
    const out = new Int16Array(length * n)
    for (let c = 0; c < n; c++) {
      const plane = planes[c]
      for (let i = 0; i < length; i++) {
        const v = Math.max(-1, Math.min(1, plane[i]))
        out[i * n + c] = Math.round(v < 0 ? v * 0x8000 : v * 0x7fff)
      }
    }
    this.sink.write(new Uint8Array(out.buffer))
    this.frames += length
  }

  finish(): Blob {
    const bytes = this.frames * this.channels * 2
    if (bytes > 0xffffffff - 44) throw new UserError('The result is larger than 4 GB, which a WAV file cannot hold. Work on a part of the recording.')
    const v = new DataView(new ArrayBuffer(44))
    const text = (at: number, s: string) => [...s].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)))
    text(0, 'RIFF')
    v.setUint32(4, 36 + bytes, true)
    text(8, 'WAVEfmt ')
    v.setUint32(16, 16, true)
    v.setUint16(20, 1, true)
    v.setUint16(22, this.channels, true)
    v.setUint32(24, this.rate, true)
    v.setUint32(28, this.rate * this.channels * 2, true)
    v.setUint16(32, this.channels * 2, true)
    v.setUint16(34, 16, true)
    text(36, 'data')
    v.setUint32(40, bytes, true)
    return new Blob([v.buffer, this.sink.toBlob()], { type: 'audio/wav' })
  }
}
