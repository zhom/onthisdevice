/** Color math for the image tools: sRGB, linear light and OKLab. */

export type Rgb = readonly [number, number, number]

const TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
})
/** Linear light of an sRGB value from 0 to 255. */
export const linearOf = (value: number): number => TO_LINEAR[value]

const STEPS = 4096
const TO_SRGB = Float32Array.from({ length: STEPS + 1 }, (_, i) => {
  const c = i / STEPS
  return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
})
/** sRGB value from 0 to 255 of linear light from 0 to 1. */
export const srgbOf = (linear: number): number => TO_SRGB[linear <= 0 ? 0 : linear >= 1 ? STEPS : Math.round(linear * STEPS)]

export function toOklab([r, g, b]: Rgb): [number, number, number] {
  const [lr, lg, lb] = [linearOf(r), linearOf(g), linearOf(b)]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

export const hexOf = ([r, g, b]: Rgb): string => `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`

export function rgbOf(hex: string): Rgb {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function hslOf([r, g, b]: Rgb): [number, number, number] {
  const [x, y, z] = [r / 255, g / 255, b / 255]
  const max = Math.max(x, y, z)
  const min = Math.min(x, y, z)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, Math.round(l * 100)]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4
  return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)]
}
