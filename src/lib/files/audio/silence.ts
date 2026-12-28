/** Finds silent parts in the loudness curve of a recording and plans what to keep. */

/** Length of one step of the loudness curve, in seconds. */
export const STEP = 0.01
const FLOOR_DB = -90

export interface Span {
  start: number
  end: number
}

export interface SilenceSettings {
  /** Quieter than this counts as silence, in dB below full scale. */
  thresholdDb: number
  /** Shorter pauses stay as they are, in seconds. */
  minSilence: number
  /** Pause that stays at each side of a cut, in seconds. */
  keep: number
}

/** Collects the loudness of a stream of samples in steps of 10 ms. */
export class LoudnessMeter {
  readonly levels: number[] = []
  private readonly size: number
  private sum = 0
  private count = 0

  constructor(rate: number) {
    this.size = Math.max(1, Math.round(rate * STEP))
  }

  add(channels: readonly Float32Array[]): void {
    const length = channels[0]?.length ?? 0
    for (let i = 0; i < length; i++) {
      // The loudest channel counts, so speech on one side is not silence.
      let power = 0
      for (const c of channels) power = Math.max(power, c[i] * c[i])
      this.sum += power
      if (++this.count === this.size) this.push()
    }
  }

  finish(): number[] {
    if (this.count > 0) this.push()
    return this.levels
  }

  private push(): void {
    this.levels.push(Math.max(FLOOR_DB, 10 * Math.log10(this.sum / this.count + 1e-12)))
    this.sum = 0
    this.count = 0
  }
}

/** A threshold between the background noise and the speech of this recording. */
export function autoThreshold(levels: readonly number[]): number {
  if (levels.length === 0) return -40
  const sorted = [...levels].sort((a, b) => a - b)
  const at = (share: number) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]
  const noise = Math.max(-70, at(0.08))
  const speech = at(0.9)
  // Under 8 dB between the two there are no pauses to find, so nothing should count as silence.
  if (speech - noise < 8) return Math.round(Math.max(-70, noise - 6))
  return Math.round(Math.min(-20, Math.max(-60, noise + (speech - noise) * 0.35)))
}

/** The parts that stay, in order. */
export function keptSpans(levels: readonly number[], s: SilenceSettings): Span[] {
  const total = levels.length * STEP
  const spans: Span[] = []
  let from = 0
  const least = Math.max(1, Math.round(s.minSilence / STEP))
  const cut = (startStep: number, endStep: number) => {
    // At the start and the end of the file only one side has sound next to it.
    const start = startStep === 0 ? 0 : startStep * STEP + s.keep
    const end = endStep === levels.length ? total : endStep * STEP - s.keep
    if (end - start < 0.02) return
    if (start > from) spans.push({ start: from, end: start })
    from = end
  }
  let quiet = -1
  for (let i = 0; i <= levels.length; i++) {
    const silent = i < levels.length && levels[i] < s.thresholdDb
    if (silent && quiet < 0) quiet = i
    if (!silent && quiet >= 0) {
      if (i - quiet >= least) cut(quiet, i)
      quiet = -1
    }
  }
  if (from < total - 0.001) spans.push({ start: from, end: total })
  return spans
}

export const lengthOf = (spans: readonly Span[]): number => spans.reduce((n, s) => n + s.end - s.start, 0)

/** Fade at each side of a cut, in seconds. It is too short to hear and prevents a click. */
const FADE = 0.005

/** Copies the kept parts of a stream of samples and fades the edges. */
export class SpanCutter {
  private at = 0
  private index = 0
  private readonly spans: readonly Span[]
  private readonly rate: number
  private readonly total: number
  constructor(spans: readonly Span[], rate: number, total: number) {
    this.spans = spans
    this.rate = rate
    this.total = total
  }

  /** Returns the kept samples of the next piece, or null when all of it is cut. */
  take(channels: readonly Float32Array[]): Float32Array<ArrayBuffer>[] | null {
    const length = channels[0]?.length ?? 0
    const from = this.at
    this.at += length
    const pieces: [number, number][] = []
    let size = 0
    while (this.index < this.spans.length) {
      const span = this.spans[this.index]
      const a = Math.round(span.start * this.rate)
      const b = Math.round(span.end * this.rate)
      const s = Math.max(a, from)
      const e = Math.min(b, this.at)
      if (s < e) {
        pieces.push([s - from, e - from])
        size += e - s
      }
      if (b > this.at) break
      this.index++
    }
    if (size === 0) return null
    return channels.map((c) => {
      const out = new Float32Array(size)
      let o = 0
      for (const [s, e] of pieces) {
        out.set(c.subarray(s, e), o)
        this.fade(out.subarray(o, o + e - s), from + s)
        o += e - s
      }
      return out
    })
  }

  private fade(data: Float32Array, at: number): void {
    const n = Math.round(FADE * this.rate)
    for (const span of this.spans) {
      const a = Math.round(span.start * this.rate)
      const b = Math.round(span.end * this.rate)
      if (b <= at || a >= at + data.length) continue
      if (span.start > 0) for (let i = Math.max(a, at); i < Math.min(a + n, at + data.length); i++) data[i - at] *= (i - a) / n
      if (span.end < this.total - 0.001) for (let i = Math.max(b - n, at); i < Math.min(b, at + data.length); i++) data[i - at] *= (b - i) / n
    }
  }
}
