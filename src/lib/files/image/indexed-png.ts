/** Writes a PNG with a palette. With 2 colors, a pixel needs one bit, so the file is very small. */
import { zlibSync } from 'fflate'
import { crc32 } from '../archive/crc32'
import type { Rgb } from './color'

function chunk(type: string, body: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(body.length + 12)
  const v = new DataView(out.buffer)
  v.setUint32(0, body.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(body, 8)
  v.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)))
  return out
}

/** `scale` repeats each pixel. An index of `palette.length` is transparent. */
export function indexedPng(indexes: Uint8Array, width: number, height: number, palette: readonly Rgb[], hasTransparency: boolean, scale = 1): Blob {
  const colors = palette.length + (hasTransparency ? 1 : 0)
  const depth = colors <= 2 ? 1 : colors <= 4 ? 2 : colors <= 16 ? 4 : 8
  const w = width * scale
  const h = height * scale
  const rowBytes = Math.ceil((w * depth) / 8)
  const raw = new Uint8Array((rowBytes + 1) * h)
  for (let y = 0; y < height; y++) {
    const at = (rowBytes + 1) * y * scale + 1
    for (let x = 0; x < w; x++) {
      const value = indexes[y * width + Math.floor(x / scale)]
      raw[at + ((x * depth) >> 3)] |= value << (8 - depth - ((x * depth) & 7))
    }
    for (let k = 1; k < scale; k++) raw.copyWithin(at + (rowBytes + 1) * k, at, at + rowBytes)
  }
  const head = new Uint8Array(13)
  const v = new DataView(head.buffer)
  v.setUint32(0, w)
  v.setUint32(4, h)
  head[8] = depth
  head[9] = 3
  const parts = [Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Uint8Array.from([...palette, ...(hasTransparency ? [[0, 0, 0] as const] : [])].flat()))]
  if (hasTransparency) parts.push(chunk('tRNS', Uint8Array.from([...palette.map(() => 255), 0])))
  parts.push(chunk('IDAT', zlibSync(raw, { level: 9 })), chunk('IEND', new Uint8Array(0)))
  return new Blob(parts, { type: 'image/png' })
}
