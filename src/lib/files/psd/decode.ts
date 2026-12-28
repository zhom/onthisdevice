/**
 * Decodes the merged picture that Photoshop stores at the end of a PSD or PSB file. The layers
 * are not drawn. Colors: bitmap, grayscale, indexed, RGB, CMYK, duotone and Lab, 8 or 16 bits.
 */
import { UserError } from '../jobs'

export interface PsdImage {
  width: number
  height: number
  rgba: Uint8ClampedArray<ArrayBuffer>
  transparent: boolean
  mode: ColorMode
  depth: number
  layers: number
  /** ICC profile that fits the decoded colors, or null. */
  profile: Uint8Array | null
}

export type ColorMode = 'bitmap' | 'gray' | 'indexed' | 'rgb' | 'cmyk' | 'duotone' | 'lab'

const MODES: Record<number, ColorMode> = { 0: 'bitmap', 1: 'gray', 2: 'indexed', 3: 'rgb', 4: 'cmyk', 8: 'duotone', 9: 'lab' }
const COLOR_CHANNELS: Record<ColorMode, number> = { bitmap: 1, gray: 1, indexed: 1, rgb: 3, cmyk: 4, duotone: 1, lab: 3 }
const DAMAGED = 'This PSD file is damaged or incomplete.'
const NO_MERGED = 'This file has layers only and no merged picture. Open it in Photoshop, turn on Maximize Compatibility under File Handling in the preferences, and save it again.'
const MAX_PIXELS = 268_435_456

class Reader {
  at = 0
  private v: DataView
  readonly bytes: Uint8Array
  constructor(bytes: Uint8Array) {
    this.bytes = bytes
    this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  }
  private step(n: number): number {
    const p = this.at
    if (p + n > this.bytes.length) throw new UserError(DAMAGED)
    this.at += n
    return p
  }
  u8 = () => this.bytes[this.step(1)]
  u16 = () => this.v.getUint16(this.step(2))
  i16 = () => this.v.getInt16(this.step(2))
  u32 = () => this.v.getUint32(this.step(4))
  length = (big: boolean) => (big ? Number(this.v.getBigUint64(this.step(8))) : this.u32())
  take(n: number): Uint8Array {
    const p = this.step(n)
    return this.bytes.subarray(p, p + n)
  }
}

interface Resources {
  profile: Uint8Array | null
  merged: boolean | null
  /** The file names its extra channels, so they are saved selections. */
  namedChannels: boolean
}

function readResources(bytes: Uint8Array): Resources {
  const r = new Reader(bytes)
  const out: Resources = { profile: null, merged: null, namedChannels: false }
  while (r.at + 12 <= bytes.length) {
    if (r.u32() !== 0x3842494d) break
    const id = r.u16()
    const name = r.u8()
    r.take(name + (name % 2 === 0 ? 1 : 0))
    const size = r.u32()
    const body = r.take(size)
    if (size % 2 && r.at < bytes.length) r.take(1)
    if (id === 1039) out.profile = body
    if ((id === 1006 || id === 1045) && size > 0) out.namedChannels = true
    if (id === 1057 && size >= 5) out.merged = body[4] !== 0
  }
  return out
}

/** PackBits: a count byte, then bytes to copy or one byte to repeat. */
function unpackRow(src: Uint8Array, row: Uint8Array): void {
  let p = 0
  let o = 0
  while (p < src.length && o < row.length) {
    const n = src[p++]
    if (n < 128) {
      const count = Math.min(n + 1, row.length - o)
      row.set(src.subarray(p, p + count), o)
      p += n + 1
      o += count
    } else if (n > 128) {
      const count = Math.min(257 - n, row.length - o)
      row.fill(src[p++], o, o + count)
      o += count
    }
  }
}

/** Lab with a D50 white to sRGB. */
function labToRgb(l: number, a: number, b: number): [number, number, number] {
  const fy = (l + 16) / 116
  const f = (t: number) => (t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29))
  const x = 0.9642 * f(fy + a / 500)
  const y = f(fy)
  const z = 0.8249 * f(fy - b / 200)
  const gamma = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
  return [gamma(3.1339 * x - 1.6169 * y - 0.4906 * z), gamma(-0.9788 * x + 1.9161 * y + 0.0335 * z), gamma(0.0719 * x - 0.229 * y + 1.4052 * z)]
}

export function decodePsd(bytes: Uint8Array, report?: (fraction: number) => void): PsdImage {
  const r = new Reader(bytes)
  if (bytes.length < 26 || r.u32() !== 0x38425053) throw new UserError('This is not a PSD or PSB file.')
  const version = r.u16()
  if (version !== 1 && version !== 2) throw new UserError('This version of the PSD format is not known.')
  const big = version === 2
  r.take(6)
  const channels = r.u16()
  const height = r.u32()
  const width = r.u32()
  const depth = r.u16()
  const mode = MODES[r.u16()]
  if (!mode) throw new UserError('This file is in Multichannel mode, which has no fixed colors. Convert it to RGB in Photoshop first.')
  if (depth === 32) throw new UserError('This file has 32 bits per channel (HDR). Convert it to 16 or 8 bits in Photoshop first.')
  if (![1, 8, 16].includes(depth) || width === 0 || height === 0 || channels < COLOR_CHANNELS[mode]) throw new UserError(DAMAGED)
  if (width * height > MAX_PIXELS) throw new UserError('This picture has more than 268 megapixels, which is more than a browser can hold.')

  const palette = r.take(r.u32())
  const resources = readResources(r.take(r.u32()))
  const layerSection = r.take(r.length(big))
  let layers = 0
  let alphaIsTransparency = false
  if (layerSection.length > (big ? 10 : 6)) {
    const l = new Reader(layerSection)
    if (l.length(big) > 0) {
      const count = l.i16()
      layers = Math.abs(count)
      alphaIsTransparency = count < 0
    }
  }
  if (r.at + 2 > bytes.length || (resources.merged === false && layers > 0)) throw new UserError(NO_MERGED)

  const compression = r.u16()
  if (compression > 1) throw new UserError('The merged picture in this file uses ZIP compression, which this page does not read. Save the file again in Photoshop.')
  const rowBytes = depth === 1 ? Math.ceil(width / 8) : (width * depth) / 8
  const colors = COLOR_CHANNELS[mode]
  // A flat file from another program can have one extra channel without a name. That is its transparency.
  const flatAlpha = layers === 0 && channels === colors + 1 && !resources.namedChannels
  const transparent = channels > colors && (alphaIsTransparency || flatAlpha)
  const wanted = colors + (transparent ? 1 : 0)
  const lengths = compression === 1 ? Array.from({ length: channels * height }, () => (big ? r.u32() : r.u16())) : null

  // One plane for each channel, 8 bits. The high byte of a 16-bit value is enough for the output.
  const planes: Uint8Array[] = []
  const row = new Uint8Array(rowBytes)
  for (let c = 0; c < wanted; c++) {
    const plane = new Uint8Array(width * height)
    for (let y = 0; y < height; y++) {
      if (lengths) {
        row.fill(0)
        unpackRow(r.take(lengths[c * height + y]), row)
      } else row.set(r.take(rowBytes))
      const at = y * width
      if (depth === 8) plane.set(row, at)
      else if (depth === 16) for (let x = 0; x < width; x++) plane[at + x] = Math.round(((row[x * 2] << 8) | row[x * 2 + 1]) / 257)
      else for (let x = 0; x < width; x++) plane[at + x] = row[x >> 3] & (0x80 >> (x & 7)) ? 0 : 255
    }
    planes.push(plane)
    report?.((c + 1) / (wanted + 1))
  }

  const n = width * height
  const rgba = new Uint8ClampedArray(n * 4)
  const [p0, p1, p2, p3] = planes
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    if (mode === 'rgb') {
      rgba[o] = p0[i]
      rgba[o + 1] = p1[i]
      rgba[o + 2] = p2[i]
    } else if (mode === 'cmyk') {
      // Stored inverted: 255 is no ink.
      const k = p3[i] / 255
      rgba[o] = p0[i] * k
      rgba[o + 1] = p1[i] * k
      rgba[o + 2] = p2[i] * k
    } else if (mode === 'lab') {
      const [red, green, blue] = labToRgb((p0[i] / 255) * 100, p1[i] - 128, p2[i] - 128)
      rgba[o] = red
      rgba[o + 1] = green
      rgba[o + 2] = blue
    } else if (mode === 'indexed') {
      rgba[o] = palette[p0[i]] ?? 0
      rgba[o + 1] = palette[256 + p0[i]] ?? 0
      rgba[o + 2] = palette[512 + p0[i]] ?? 0
    } else rgba[o] = rgba[o + 1] = rgba[o + 2] = p0[i]
    rgba[o + 3] = 255
  }
  if (transparent) {
    const alpha = planes[colors]
    // Photoshop mixes the merged picture with white where it is transparent, so no channel is
    // darker than the white that shines through. Some programs store the plain color instead.
    let mixed = true
    for (let i = 0, o = 0; i < n && mixed; i++, o += 4) mixed = Math.min(rgba[o], rgba[o + 1], rgba[o + 2]) >= 253 - alpha[i] || alpha[i] === 0
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const a = alpha[i]
      rgba[o + 3] = a
      if (mixed && a > 0 && a < 255) for (let k = 0; k < 3; k++) rgba[o + k] = ((rgba[o + k] + a - 255) * 255) / a
    }
  }
  const keepsProfile = mode === 'rgb' || mode === 'indexed' || mode === 'gray' || mode === 'duotone'
  // A gray profile does not fit an RGB file.
  const isRgbProfile = resources.profile !== null && new TextDecoder().decode(resources.profile.subarray(16, 20)) === 'RGB '
  return { width, height, rgba, transparent, mode, depth, layers, profile: keepsProfile && isRgbProfile ? resources.profile : null }
}
