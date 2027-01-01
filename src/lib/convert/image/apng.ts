/**
 * Writes an animated PNG. Each frame after the first holds only the area that changed, and the
 * pixels in it that stay the same are transparent, which packs well. A picture with at most 255
 * colors keeps a palette, so a GIF becomes an APNG without any loss.
 */
import { zlibSync } from 'fflate'
import { crc32 } from '@/lib/files/archive/crc32'

export interface ApngFrame {
  /** RGBA of the whole picture. Read before the next frame is asked for. */
  data: Uint8ClampedArray
  durationMs: number
}

export interface ApngSource {
  width: number
  height: number
  /** 0 is without end. */
  plays: number
  /** Called twice: once to count the colors, once to write. */
  frames: () => Iterable<ApngFrame>
}

interface Part {
  x: number
  y: number
  width: number
  height: number
  packed: Uint8Array
  durationMs: number
  /** Draw over the picture (true), or replace the area with it. */
  over: boolean
}

type Palette = Map<number, number>

const SIGNATURE = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(body.length + 12)
  const v = new DataView(out.buffer)
  v.setUint32(0, body.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(body, 8)
  v.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)))
  return out
}

const pixelsOf = (data: Uint8ClampedArray): Uint32Array => new Uint32Array(data.buffer, data.byteOffset, data.byteLength >> 2)
/** Alpha is the high byte on every machine that runs a browser. */
const alphaOf = (pixel: number): number => pixel >>> 24

/** The colors of all frames, or null when there are more than 255. Number 0 is transparent. */
function paletteOf(source: ApngSource): Palette | null {
  const colors: Palette = new Map([[0, 0]])
  for (const f of source.frames()) {
    let last = 0
    for (const p of pixelsOf(f.data)) {
      if (p === last) continue
      last = p
      const color = alphaOf(p) === 0 ? 0 : p
      if (colors.has(color)) continue
      if (colors.size === 256) return null
      colors.set(color, colors.size)
    }
  }
  return colors
}

/** Picks the PNG row filter with the smallest differences, the usual rule for photos. */
function filterRows(raw: Uint8Array, rowBytes: number, height: number, bpp: number): Uint8Array {
  const out = new Uint8Array((rowBytes + 1) * height)
  const tries = Array.from({ length: 5 }, () => new Uint8Array(rowBytes))
  const none = new Uint8Array(rowBytes)
  for (let y = 0; y < height; y++) {
    const row = raw.subarray(y * rowBytes, (y + 1) * rowBytes)
    const up = y > 0 ? raw.subarray((y - 1) * rowBytes, y * rowBytes) : none
    const sums = [0, 0, 0, 0, 0]
    for (let i = 0; i < rowBytes; i++) {
      const a = i >= bpp ? row[i - bpp] : 0
      const b = up[i]
      const c = i >= bpp ? up[i - bpp] : 0
      const p = a + b - c
      const pa = Math.abs(p - a)
      const pb = Math.abs(p - b)
      const pc = Math.abs(p - c)
      const guesses = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c]
      for (let k = 0; k < 5; k++) {
        const d = (row[i] - guesses[k]) & 0xff
        tries[k][i] = d
        sums[k] += d < 128 ? d : 256 - d
      }
    }
    const best = sums.indexOf(Math.min(...sums))
    out[y * (rowBytes + 1)] = best
    out.set(tries[best], y * (rowBytes + 1) + 1)
  }
  return out
}

function pack(pixels: Uint32Array, width: number, height: number, palette: Palette | null): Uint8Array {
  if (!palette) return zlibSync(filterRows(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength), width * 4, height, 4), { level: 7 })
  const raw = new Uint8Array((width + 1) * height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) raw[y * (width + 1) + 1 + x] = palette.get(pixels[y * width + x]) ?? 0
  return zlibSync(raw, { level: 7 })
}

/** The part of `now` that differs from `before`. Null when nothing changed. */
function changes(before: Uint32Array, now: Uint32Array, width: number, height: number): { x: number; y: number; width: number; height: number; over: boolean } | null {
  let left = width
  let right = -1
  let top = -1
  let bottom = -1
  let over = true
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (before[i] === now[i]) continue
      if (top < 0) top = y
      bottom = y
      if (x < left) left = x
      if (x > right) right = x
      if (alphaOf(now[i]) !== 255) over = false
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1, over }
}

export function encodeApng(source: ApngSource): Uint8Array {
  const { width, height } = source
  const palette = paletteOf(source)
  const parts: Part[] = []
  const shown = new Uint32Array(width * height)
  for (const f of source.frames()) {
    const now = pixelsOf(f.data)
    // Transparent pixels can hold leftovers of a color. They count as one value.
    const clean = now.map((p) => (alphaOf(p) === 0 ? 0 : p))
    if (parts.length === 0) {
      parts.push({ x: 0, y: 0, width, height, packed: pack(clean, width, height, palette), durationMs: f.durationMs, over: false })
    } else {
      const area = changes(shown, clean, width, height)
      if (!area) {
        parts[parts.length - 1].durationMs += f.durationMs
        continue
      }
      const cut = new Uint32Array(area.width * area.height)
      for (let y = 0; y < area.height; y++) {
        for (let x = 0; x < area.width; x++) {
          const i = (area.y + y) * width + area.x + x
          cut[y * area.width + x] = area.over && shown[i] === clean[i] ? 0 : clean[i]
        }
      }
      parts.push({ ...area, packed: pack(cut, area.width, area.height, palette), durationMs: f.durationMs })
    }
    shown.set(clean)
  }

  const chunks: Uint8Array[] = [SIGNATURE]
  const head = new Uint8Array(13)
  const hv = new DataView(head.buffer)
  hv.setUint32(0, width)
  hv.setUint32(4, height)
  head[8] = 8
  head[9] = palette ? 3 : 6
  chunks.push(chunk('IHDR', head))
  const control = new Uint8Array(8)
  new DataView(control.buffer).setUint32(0, parts.length)
  new DataView(control.buffer).setUint32(4, source.plays)
  chunks.push(chunk('acTL', control))
  if (palette) {
    const list = Uint32Array.from(palette.keys())
    const bytes = new Uint8Array(list.buffer)
    const plte = new Uint8Array(list.length * 3)
    const trns = new Uint8Array(list.length)
    for (let i = 0; i < list.length; i++) {
      plte.set(bytes.subarray(i * 4, i * 4 + 3), i * 3)
      trns[i] = bytes[i * 4 + 3]
    }
    chunks.push(chunk('PLTE', plte), chunk('tRNS', trns))
  }
  let sequence = 0
  parts.forEach((p, i) => {
    const fctl = new Uint8Array(26)
    const v = new DataView(fctl.buffer)
    v.setUint32(0, sequence++)
    v.setUint32(4, p.width)
    v.setUint32(8, p.height)
    v.setUint32(12, p.x)
    v.setUint32(16, p.y)
    v.setUint16(20, Math.min(65535, Math.round(p.durationMs)))
    v.setUint16(22, 1000)
    fctl[25] = p.over ? 1 : 0
    chunks.push(chunk('fcTL', fctl))
    if (i === 0) chunks.push(chunk('IDAT', p.packed))
    else {
      const body = new Uint8Array(4 + p.packed.length)
      new DataView(body.buffer).setUint32(0, sequence++)
      body.set(p.packed, 4)
      chunks.push(chunk('fdAT', body))
    }
  })
  chunks.push(chunk('IEND', new Uint8Array(0)))

  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0))
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}
