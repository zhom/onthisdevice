/**
 * Dithering to a small palette. Error diffusion works in linear light, so a gray area keeps its
 * brightness when it turns into black and white dots.
 */
import { linearOf, srgbOf, type Rgb } from './color'

export type DitherMethod = 'floyd-steinberg' | 'atkinson' | 'stucki' | 'bayer4' | 'bayer8' | 'none'

/** [dx, dy, weight] of the pixels that get a part of the error. */
type Kernel = readonly (readonly [number, number, number])[]
const KERNELS: Partial<Record<DitherMethod, Kernel>> = {
  'floyd-steinberg': [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]],
  // Atkinson passes on only 6 of 8 parts, which gives clean bright and dark areas.
  atkinson: [[1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8]],
  stucki: [[1, 0, 8 / 42], [2, 0, 4 / 42], [-2, 1, 2 / 42], [-1, 1, 4 / 42], [0, 1, 8 / 42], [1, 1, 4 / 42], [2, 1, 2 / 42], [-2, 2, 1 / 42], [-1, 2, 2 / 42], [0, 2, 4 / 42], [1, 2, 2 / 42], [2, 2, 1 / 42]],
}

function bayer(size: number): Float32Array {
  let m = [0]
  for (let n = 1; n < size; n *= 2) {
    const next = Array<number>(n * n * 4)
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = m[y * n + x] * 4
        next[y * n * 2 + x] = v
        next[y * n * 2 + x + n] = v + 2
        next[(y + n) * n * 2 + x] = v + 3
        next[(y + n) * n * 2 + x + n] = v + 1
      }
    }
    m = next
  }
  return Float32Array.from(m, (v) => (v + 0.5) / (size * size))
}

export interface DitherWish {
  method: DitherMethod
  palette: readonly Rgb[]
  /** -100 to 100. */
  brightness: number
  contrast: number
}

export interface Dithered {
  /** Palette number of each pixel. Transparent pixels have `palette.length`. */
  indexes: Uint8Array
  hasTransparency: boolean
}

export function dither(data: Uint8ClampedArray, width: number, height: number, wish: DitherWish): Dithered {
  const { palette, method } = wish
  const n = width * height
  const indexes = new Uint8Array(n)
  let hasTransparency = false
  const gray = palette.every(([r, g, b]) => r === g && g === b)
  const contrast = wish.contrast >= 0 ? 1 + wish.contrast / 50 : 1 + wish.contrast / 100
  const tone = Uint8Array.from({ length: 256 }, (_, v) => Math.max(0, Math.min(255, Math.round((v - 128) * contrast + 128 + wish.brightness * 1.27))))

  // Linear light, one plane for grays and three for colors.
  const planes = gray ? 1 : 3
  const light = new Float32Array(n * planes)
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = linearOf(tone[data[p]])
    const g = linearOf(tone[data[p + 1]])
    const b = linearOf(tone[data[p + 2]])
    if (gray) light[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b
    else {
      light[i * 3] = r
      light[i * 3 + 1] = g
      light[i * 3 + 2] = b
    }
  }
  const linearPalette = palette.map((c) => c.map((v) => linearOf(v)))
  const nearest = (r: number, g: number, b: number): number => {
    let best = 0
    let low = Infinity
    for (let k = 0; k < palette.length; k++) {
      const c = palette[k]
      const dr = r - c[0]
      const dg = g - c[1]
      const db = b - c[2]
      // Weights close to how bright the eye sees each color.
      const d = gray ? dr * dr : 2 * dr * dr + 4 * dg * dg + 3 * db * db
      if (d < low) {
        low = d
        best = k
      }
    }
    return best
  }

  const kernel = KERNELS[method]
  if (kernel) {
    for (let y = 0; y < height; y++) {
      // Every second row runs backwards, which prevents worm-like lines.
      const back = y % 2 === 1
      for (let s = 0; s < width; s++) {
        const x = back ? width - 1 - s : s
        const i = y * width + x
        if (data[i * 4 + 3] < 128) {
          indexes[i] = palette.length
          hasTransparency = true
          continue
        }
        const o = i * planes
        const k = twoTone(light[o], planes) ?? nearest(srgbOf(light[o]), srgbOf(light[gray ? o : o + 1]), srgbOf(light[gray ? o : o + 2]))
        indexes[i] = k
        for (let c = 0; c < planes; c++) {
          const error = Math.max(-1, Math.min(1, light[o + c] - linearPalette[k][c]))
          for (const [dx, dy, w] of kernel) {
            const nx = x + (back ? -dx : dx)
            const ny = y + dy
            if (nx >= 0 && nx < width && ny < height) light[(ny * width + nx) * planes + c] += error * w
          }
        }
      }
    }
    return { indexes, hasTransparency }
  }

  const size = method === 'bayer8' ? 8 : 4
  const map = method === 'none' ? null : bayer(size)
  // The step between two neighbors of the palette, for the strength of the pattern.
  const spread = map ? 255 / Math.max(1, gray ? palette.length - 1 : Math.cbrt(palette.length)) : 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (data[i * 4 + 3] < 128) {
        indexes[i] = palette.length
        hasTransparency = true
        continue
      }
      const o = i * planes
      const t = map ? map[(y % size) * size + (x % size)] : 0.5
      if (map && gray && palette.length === 2) {
        const [a, b] = [linearPalette[0][0], linearPalette[1][0]]
        const [dark, bright] = a < b ? [0, 1] : [1, 0]
        const low = Math.min(a, b)
        indexes[i] = (light[i] - low) / Math.max(1e-6, Math.abs(b - a)) > t ? bright : dark
        continue
      }
      const shift = (t - 0.5) * spread
      indexes[i] = nearest(srgbOf(light[o]) + shift, srgbOf(light[gray ? o : o + 1]) + shift, srgbOf(light[gray ? o : o + 2]) + shift)
    }
  }
  return { indexes, hasTransparency }

  /** With two grays, the middle in linear light decides, so an even gray gives half the dots. */
  function twoTone(value: number, count: number): number | null {
    if (count !== 1 || palette.length !== 2) return null
    const [a, b] = [linearPalette[0][0], linearPalette[1][0]]
    return Math.abs(value - a) <= Math.abs(value - b) ? 0 : 1
  }
}
