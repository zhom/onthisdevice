/**
 * Reads all frames of a GIF without the browser: ImageDecoder is missing in some browsers, and a
 * canvas shows only the first frame. Each frame is the full picture, as a viewer shows it.
 */

export interface GifFrame {
  /** RGBA of the whole picture. The next step of the generator overwrites it. */
  data: Uint8ClampedArray
  durationMs: number
}

export interface GifInfo {
  width: number
  height: number
  frames: number
  /** How often the animation plays. 0 is without end. */
  plays: number
}

interface FrameHead {
  x: number
  y: number
  width: number
  height: number
  interlaced: boolean
  palette: Uint8Array
  dataAt: number
  delay: number
  disposal: number
  transparent: number
}

const colors = (packed: number): number => 3 * 2 ** ((packed & 7) + 1)

/** Skips data blocks and gives the position after them. */
function skipBlocks(b: Uint8Array, at: number): number {
  let i = at
  while (i < b.length && b[i] !== 0) i += b[i] + 1
  return i + 1
}

function readHeads(b: Uint8Array): { info: GifInfo; heads: FrameHead[] } {
  if (b.length < 13 || String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw new Error('gif-header')
  const u16 = (i: number) => b[i] | (b[i + 1] << 8)
  const info: GifInfo = { width: u16(6), height: u16(8), frames: 0, plays: 1 }
  let at = 13
  let global: Uint8Array = new Uint8Array(0)
  if (b[10] & 0x80) {
    global = b.subarray(at, at + colors(b[10]))
    at += global.length
  }
  const heads: FrameHead[] = []
  let control = { delay: 0, disposal: 0, transparent: -1 }
  while (at < b.length) {
    const kind = b[at]
    if (kind === 0x21) {
      const label = b[at + 1]
      if (label === 0xf9) {
        const flags = b[at + 3]
        control = { delay: u16(at + 4), disposal: (flags >> 2) & 7, transparent: flags & 1 ? b[at + 6] : -1 }
      } else if (label === 0xff && b[at + 2] === 11 && String.fromCharCode(...b.subarray(at + 3, at + 14)) === 'NETSCAPE2.0' && b[at + 14] === 3) {
        const loops = u16(at + 16)
        info.plays = loops === 0 ? 0 : loops + 1
      }
      at = skipBlocks(b, at + 2)
    } else if (kind === 0x2c) {
      const packed = b[at + 9]
      const head: FrameHead = { x: u16(at + 1), y: u16(at + 3), width: u16(at + 5), height: u16(at + 7), interlaced: (packed & 0x40) !== 0, palette: global, dataAt: 0, ...control }
      at += 10
      if (packed & 0x80) {
        head.palette = b.subarray(at, at + colors(packed))
        at += head.palette.length
      }
      head.dataAt = at
      heads.push(head)
      control = { delay: 0, disposal: 0, transparent: -1 }
      at = skipBlocks(b, at + 1)
    } else break
  }
  info.frames = heads.length
  return { info, heads }
}

export const gifInfo = (bytes: Uint8Array): GifInfo => readHeads(bytes).info

/** The color numbers of one frame. A damaged stream gives the pixels up to the damage. */
function unpack(b: Uint8Array, dataAt: number, count: number): Uint8Array {
  const out = new Uint8Array(count)
  const minBits = b[dataAt]
  if (minBits < 1 || minBits > 11) return out
  const clear = 1 << minBits
  const prefix = new Uint16Array(4096)
  const suffix = new Uint8Array(4096)
  const stack = new Uint8Array(4097)
  for (let i = 0; i < clear; i++) suffix[i] = i
  let bits = minBits + 1
  let next = clear + 2
  let previous = -1
  let first = 0
  let n = 0
  let buffer = 0
  let have = 0
  let at = dataAt + 1
  let left = b[at++] ?? 0
  while (n < count) {
    while (have < bits) {
      if (left === 0) {
        left = b[at++] ?? 0
        if (left === 0) return out
      }
      buffer |= (b[at++] ?? 0) << have
      have += 8
      left--
    }
    const code = buffer & ((1 << bits) - 1)
    buffer >>>= bits
    have -= bits
    if (code === clear) {
      bits = minBits + 1
      next = clear + 2
      previous = -1
      continue
    }
    if (code === clear + 1 || code > next || (previous < 0 && code >= clear)) return out
    let depth = 0
    let c = code
    if (code === next) {
      stack[depth++] = first
      c = previous
    }
    while (c >= clear) {
      stack[depth++] = suffix[c]
      c = prefix[c]
    }
    first = suffix[c]
    stack[depth++] = first
    while (depth > 0 && n < count) out[n++] = stack[--depth]
    if (previous >= 0 && next < 4096) {
      prefix[next] = previous
      suffix[next++] = first
      if (next === 1 << bits && bits < 12) bits++
    }
    previous = code
  }
  return out
}

const PASSES = [
  [0, 8],
  [4, 8],
  [2, 4],
  [1, 2],
] as const

function* rowsOf(height: number, interlaced: boolean): Generator<number> {
  if (!interlaced) for (let y = 0; y < height; y++) yield y
  else for (const [start, step] of PASSES) for (let y = start; y < height; y += step) yield y
}

/** Browsers show a delay of 0 or 1 hundredths as 100 ms. */
const showTime = (delay: number): number => (delay <= 1 ? 100 : delay * 10)

export function* gifFrames(bytes: Uint8Array): Generator<GifFrame> {
  const { info, heads } = readHeads(bytes)
  const { width, height } = info
  const canvas = new Uint8ClampedArray(width * height * 4)
  for (const h of heads) {
    const before = h.disposal === 3 ? canvas.slice() : null
    const pixels = unpack(bytes, h.dataAt, h.width * h.height)
    let i = 0
    for (const row of rowsOf(h.height, h.interlaced)) {
      const y = h.y + row
      for (let x = 0; x < h.width; x++) {
        const c = pixels[i++]
        if (c === h.transparent || y >= height || h.x + x >= width) continue
        const o = (y * width + h.x + x) * 4
        canvas[o] = h.palette[c * 3]
        canvas[o + 1] = h.palette[c * 3 + 1]
        canvas[o + 2] = h.palette[c * 3 + 2]
        canvas[o + 3] = 255
      }
    }
    yield { data: canvas, durationMs: showTime(h.delay) }
    if (before) canvas.set(before)
    else if (h.disposal === 2) {
      for (let y = h.y; y < Math.min(height, h.y + h.height); y++) canvas.fill(0, (y * width + h.x) * 4, (y * width + Math.min(width, h.x + h.width)) * 4)
    }
  }
}
