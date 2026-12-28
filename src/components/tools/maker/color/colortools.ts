import type { Rgba } from '../../dev/colorlib'
import { contrastRatio, oklchToRgb, rgbToOklch } from '../../dev/colorlib'

/* ── sRGB gamut ─────────────────────────────────────────────── */

/** True when an OKLCH color exists in sRGB. */
export function inGamut(l: number, c: number, h: number): boolean {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S].every((v) => v > -0.0005 && v < 1.0005)
}

/** An OKLCH color as sRGB. A color that is too vivid loses chroma and keeps its lightness and hue. */
export function fitRgb(l: number, c: number, h: number): Rgba {
  const light = Math.min(1, Math.max(0, l))
  let chroma = c
  if (!inGamut(light, c, h)) {
    let lo = 0
    let hi = c
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2
      if (inGamut(light, mid, h)) lo = mid
      else hi = mid
    }
    chroma = lo
  }
  const rgb = oklchToRgb(light, chroma, h)
  // A gray stays a pure gray: rounding must not give it a tint.
  if (chroma < 0.0005) return { r: rgb.g, g: rgb.g, b: rgb.g, a: 1 }
  return { ...rgb, a: 1 }
}

export const hexOf = (c: { r: number; g: number; b: number }): string => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/* ── contrast ───────────────────────────────────────────────── */

export interface Rule {
  id: string
  label: string
  detail: string
  level: 'AA' | 'AAA'
  ratio: number
}
/** WCAG 2.2, success criteria 1.4.3, 1.4.6 and 1.4.11. */
export const RULES: Rule[] = [
  { id: 'aa', level: 'AA', label: 'Normal text', detail: '1.4.3, at least 4.5:1', ratio: 4.5 },
  { id: 'aa-large', level: 'AA', label: 'Large text', detail: '1.4.3, at least 3:1', ratio: 3 },
  { id: 'aa-ui', level: 'AA', label: 'Icons, borders of fields, charts', detail: '1.4.11, at least 3:1', ratio: 3 },
  { id: 'aaa', level: 'AAA', label: 'Normal text', detail: '1.4.6, at least 7:1', ratio: 7 },
  { id: 'aaa-large', level: 'AAA', label: 'Large text', detail: '1.4.6, at least 4.5:1', ratio: 4.5 },
]

/** The ratio cut to two decimals, never rounded up: 4.499 is not 4.5. */
export const showRatio = (r: number): string => (Math.floor(r * 100 + 1e-9) / 100).toFixed(2)

/**
 * The color nearest to `color` that reaches `ratio` against `other`. Only the lightness changes; the hue
 * stays. Null when neither lighter nor darker is enough.
 */
export function fixContrast(color: Rgba, other: Rgba, ratio: number): Rgba | null {
  const enough = (c: Rgba) => contrastRatio(c, other) >= ratio
  if (enough(color)) return color
  const { l, c, h } = rgbToOklch(color)
  let best: { d: number; rgb: Rgba } | null = null
  for (const end of [0, 1]) {
    if (!enough(fitRgb(end, 0, h))) continue
    let near = 0
    let far = 1
    for (let i = 0; i < 24; i++) {
      const mid = (near + far) / 2
      if (enough(fitRgb(l + (end - l) * mid, c, h))) far = mid
      else near = mid
    }
    const rgb = fitRgb(l + (end - l) * far, c, h)
    const d = Math.abs(end - l) * far
    if (enough(rgb) && (!best || d < best.d)) best = { d, rgb }
  }
  return best?.rgb ?? null
}

/* ── color vision ───────────────────────────────────────────── */

export type VisionId = 'protan' | 'deutan' | 'tritan' | 'achroma'

/** Matrices for linear RGB at full strength: Machado, Oliveira and Fernandes, 2009. */
const VISION: Record<VisionId, readonly number[]> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  achroma: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
}

export function visionMatrix(id: VisionId, strength = 1): number[] {
  const unit = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  return VISION[id].map((v, i) => unit[i] + (v - unit[i]) * strength)
}

const TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const x = i / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
})
const STEPS = 4096
const TO_SRGB = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => {
  const x = i / STEPS
  return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055))
})
const back = (v: number) => TO_SRGB[v <= 0 ? 0 : v >= 1 ? STEPS : Math.round(v * STEPS)]

/** Changes RGBA bytes in place. */
export function simulatePixels(data: Uint8ClampedArray, m: readonly number[], from = 0, to = data.length): void {
  const [a, b, c, d, e, f, g, h, k] = m
  for (let i = from; i < to; i += 4) {
    const r = TO_LINEAR[data[i]]
    const n = TO_LINEAR[data[i + 1]]
    const u = TO_LINEAR[data[i + 2]]
    data[i] = back(a * r + b * n + c * u)
    data[i + 1] = back(d * r + e * n + f * u)
    data[i + 2] = back(g * r + h * n + k * u)
  }
}
export function simulateColor(c: Rgba, m: readonly number[]): Rgba {
  const px = Uint8ClampedArray.of(c.r, c.g, c.b, 255)
  simulatePixels(px, m)
  return { r: px[0], g: px[1], b: px[2], a: c.a }
}

/** Distance in OKLab. Below about 0.05 two areas side by side look alike. */
export function colorDistance(x: Rgba, y: Rgba): number {
  const p = rgbToOklch(x)
  const q = rgbToOklch(y)
  const rad = Math.PI / 180
  return Math.hypot(p.l - q.l, p.c * Math.cos(p.h * rad) - q.c * Math.cos(q.h * rad), p.c * Math.sin(p.h * rad) - q.c * Math.sin(q.h * rad))
}

/** Pairs that are clear in normal vision and hard to tell apart in the simulation. */
export function confusedPairs(colors: readonly Rgba[], m: readonly number[]): [number, number][] {
  const seen = colors.map((c) => simulateColor(c, m))
  const out: [number, number][] = []
  for (let i = 0; i < colors.length; i++) for (let j = i + 1; j < colors.length; j++) if (colorDistance(colors[i], colors[j]) > 0.08 && colorDistance(seen[i], seen[j]) < 0.05) out.push([i, j])
  return out
}

/* ── shades ─────────────────────────────────────────────────── */

export const STEP_NAMES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
/** Lightness of each step in OKLCH: even to the eye, with a small step at both ends. */
const STEP_LIGHT = [0.975, 0.94, 0.885, 0.81, 0.715, 0.625, 0.54, 0.46, 0.385, 0.32, 0.245]

export interface Shade {
  name: number
  rgb: Rgba
  /** This step is the color that was entered. */
  base: boolean
}

/** Eleven steps from 50 to 950. The base keeps its exact value at the step with the nearest lightness. */
export function shadeScale(base: Rgba): Shade[] {
  const { l, c, h } = rgbToOklch(base)
  let at = 0
  STEP_LIGHT.forEach((v, i) => {
    if (Math.abs(v - l) < Math.abs(STEP_LIGHT[at] - l)) at = i
  })
  const shift = l - STEP_LIGHT[at]
  const peak = Math.min(0.75, Math.max(0.4, l))
  return STEP_NAMES.map((name, i) => {
    if (i === at) return { name, rgb: { ...base, a: 1 }, base: true }
    // The shift of the base fades out toward both ends, so the steps stay in order.
    const span = i < at ? at : STEP_LIGHT.length - 1 - at
    const light = STEP_LIGHT[i] + shift * (1 - Math.abs(i - at) / (span + 1))
    // Very light and very dark steps hold less color, or they look like neon or mud.
    const fade = (x: number) => (x > peak ? 1 - 0.82 * ((x - peak) / (1 - peak)) ** 1.4 : 1 - 0.55 * ((peak - x) / peak) ** 1.6)
    return { name, rgb: fitRgb(light, (c * fade(light)) / fade(l), h), base: false }
  })
}

export type MixKind = 'tints' | 'shades' | 'tones'

/** The base mixed with white, black or gray in equal steps, the base first. */
export function mixSteps(base: Rgba, kind: MixKind, steps: number): Rgba[] {
  const to = kind === 'tints' ? 255 : kind === 'shades' ? 0 : 128
  return Array.from({ length: steps }, (_, i) => {
    const t = i / steps
    return { r: Math.round(base.r + (to - base.r) * t), g: Math.round(base.g + (to - base.g) * t), b: Math.round(base.b + (to - base.b) * t), a: 1 }
  })
}

export type ExportId = 'css' | 'tailwind' | 'scss' | 'json'
export function exportShades(name: string, list: readonly { name: string | number; hex: string }[], kind: ExportId): string {
  const id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand'
  switch (kind) {
    case 'css':
      return `:root {\n${list.map((s) => `  --${id}-${s.name}: ${s.hex};`).join('\n')}\n}`
    case 'tailwind':
      return `@theme {\n${list.map((s) => `  --color-${id}-${s.name}: ${s.hex};`).join('\n')}\n}`
    case 'scss':
      return list.map((s) => `$${id}-${s.name}: ${s.hex};`).join('\n')
    case 'json':
      return JSON.stringify({ [id]: Object.fromEntries(list.map((s) => [String(s.name), s.hex])) }, null, 2)
  }
}

/* ── curves ─────────────────────────────────────────────────── */

export type Curve = [x1: number, y1: number, x2: number, y2: number]

/** Value of a CSS cubic-bezier() at time `x`, 0 to 1. */
export function bezierAt([x1, y1, x2, y2]: Curve, x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const f = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (f(mid, x1, x2) < x) lo = mid
    else hi = mid
  }
  return f((lo + hi) / 2, y1, y2)
}

export function parseCurve(text: string): Curve | null {
  const m = /^\s*(?:cubic-bezier\s*\()?\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)?\s*;?\s*$/i.exec(text)
  if (!m) return null
  const v = m.slice(1).map(Number) as Curve
  return v.every(Number.isFinite) && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1 && Math.abs(v[1]) <= 10 && Math.abs(v[3]) <= 10 ? v : null
}

export const num = (v: number, places = 2): string => String(Number(v.toFixed(places)))
export const curveCss = (c: Curve): string => `cubic-bezier(${c.map((v) => num(v)).join(', ')})`

/* ── shapes ─────────────────────────────────────────────────── */

export type Point = [x: number, y: number]

export function polygonCss(points: readonly Point[]): string {
  return `polygon(${points.map(([x, y]) => `${num(x, 1)}% ${num(y, 1)}%`).join(', ')})`
}
/** Corners of a regular polygon or, with `inner` below 1, of a star. The first corner is at the top. */
export function regular(n: number, inner = 1): Point[] {
  const m = inner < 1 ? n * 2 : n
  return Array.from({ length: m }, (_, i) => {
    const a = (i / m) * 2 * Math.PI - Math.PI / 2
    const r = 50 * (inner < 1 && i % 2 ? inner : 1)
    return [Number((50 + r * Math.cos(a)).toFixed(1)), Number((50 + r * Math.sin(a)).toFixed(1))]
  })
}

/** Eight radii in percent: horizontal for the corners from top left clockwise, then vertical. */
export type Radii = [number, number, number, number, number, number, number, number]

const four = (v: readonly number[], unit: string): string => {
  const s = v.map((x) => (x === 0 ? '0' : `${num(x, 1)}${unit}`))
  if (s[1] === s[3]) return s[0] === s[2] ? (s[0] === s[1] ? s[0] : `${s[0]} ${s[1]}`) : `${s[0]} ${s[1]} ${s[2]}`
  return s.join(' ')
}
export function radiusCss(r: Radii, unit: '%' | 'px'): string {
  const h = four(r.slice(0, 4), unit)
  const v = four(r.slice(4), unit)
  // One value for both directions when they are equal.
  return r.slice(0, 4).every((x, i) => x === r[i + 4]) ? h : `${h} / ${v}`
}
