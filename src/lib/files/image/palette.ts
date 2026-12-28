/** Finds the main colors of a picture with k-means in OKLab, where equal distances look equal. */
import { toOklab, type Rgb } from './color'

export interface PaletteColor {
  rgb: Rgb
  /** Part of the picture, 0 to 1. */
  share: number
}

interface Bin {
  lab: [number, number, number]
  rgb: [number, number, number]
  weight: number
}

/** Groups pixels in a coarse RGB grid first, so the search works on some thousand colors. */
function toBins(data: Uint8ClampedArray): Bin[] {
  const sums = new Map<number, [number, number, number, number]>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3)
    const s = sums.get(key)
    if (s) {
      s[0] += data[i]
      s[1] += data[i + 1]
      s[2] += data[i + 2]
      s[3]++
    } else sums.set(key, [data[i], data[i + 1], data[i + 2], 1])
  }
  return [...sums.values()].map(([r, g, b, weight]) => {
    const rgb: [number, number, number] = [Math.round(r / weight), Math.round(g / weight), Math.round(b / weight)]
    return { rgb, lab: toOklab(rgb), weight }
  })
}

const distance = (a: readonly number[], b: readonly number[]): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2

export function extractPalette(data: Uint8ClampedArray, count: number): PaletteColor[] {
  const bins = toBins(data)
  if (bins.length === 0) return []
  const total = bins.reduce((n, b) => n + b.weight, 0)
  // The first center is the most common color. Each next one is far from the others and not rare.
  const centers: number[][] = [bins.reduce((a, b) => (b.weight > a.weight ? b : a)).lab]
  const nearest = bins.map((b) => distance(b.lab, centers[0]))
  while (centers.length < Math.min(count, bins.length)) {
    let best = 0
    let bestScore = -1
    bins.forEach((b, i) => {
      const score = nearest[i] * Math.sqrt(b.weight)
      if (score > bestScore) {
        bestScore = score
        best = i
      }
    })
    if (bestScore <= 1e-6) break
    centers.push(bins[best].lab)
    bins.forEach((b, i) => {
      nearest[i] = Math.min(nearest[i], distance(b.lab, bins[best].lab))
    })
  }
  const group = new Int32Array(bins.length)
  for (let round = 0; round < 24; round++) {
    let moved = false
    bins.forEach((b, i) => {
      let best = 0
      let low = Infinity
      centers.forEach((c, k) => {
        const d = distance(b.lab, c)
        if (d < low) {
          low = d
          best = k
        }
      })
      if (group[i] !== best) {
        group[i] = best
        moved = true
      }
    })
    const sums = centers.map(() => [0, 0, 0, 0])
    bins.forEach((b, i) => {
      const s = sums[group[i]]
      for (let k = 0; k < 3; k++) s[k] += b.lab[k] * b.weight
      s[3] += b.weight
    })
    sums.forEach((s, k) => {
      if (s[3] > 0) centers[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]
    })
    if (!moved && round > 0) break
  }
  // The shown color is one that is in the picture: the common one nearest to the center.
  const colors = centers.map((c, k) => {
    let share = 0
    let best: Bin | null = null
    let low = Infinity
    bins.forEach((b, i) => {
      if (group[i] !== k) return
      share += b.weight
      const d = distance(b.lab, c) / Math.log2(2 + b.weight)
      if (d < low) {
        low = d
        best = b
      }
    })
    return { rgb: (best as Bin | null)?.rgb ?? null, share: share / total }
  })
  return colors.flatMap((c) => (c.rgb ? [{ rgb: c.rgb, share: c.share }] : [])).sort((a, b) => b.share - a.share)
}

/** Adobe Swatch Exchange, which Photoshop, Illustrator, InDesign and Affinity open. */
export function writeAse(colors: readonly Rgb[]): Blob {
  const blocks = colors.map((rgb, i) => {
    const name = `Color ${i + 1}`
    const body = new DataView(new ArrayBuffer(2 + (name.length + 1) * 2 + 4 + 12 + 2))
    body.setUint16(0, name.length + 1)
    ;[...name].forEach((ch, k) => body.setUint16(2 + k * 2, ch.charCodeAt(0)))
    let p = 2 + (name.length + 1) * 2
    ;[...'RGB '].forEach((ch) => body.setUint8(p++, ch.charCodeAt(0)))
    for (const c of rgb) {
      body.setFloat32(p, c / 255)
      p += 4
    }
    const head = new DataView(new ArrayBuffer(6))
    head.setUint16(0, 1)
    head.setUint32(2, body.byteLength)
    return [head.buffer, body.buffer]
  })
  const head = new DataView(new ArrayBuffer(12))
  ;[...'ASEF'].forEach((ch, i) => head.setUint8(i, ch.charCodeAt(0)))
  head.setUint16(4, 1)
  head.setUint32(8, colors.length)
  return new Blob([head.buffer, ...blocks.flat()], { type: 'application/octet-stream' })
}
