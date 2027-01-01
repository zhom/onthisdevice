/** Finds how far the lines of a scanned page lean, and turns the page content back. */
import type { PDFDocument, PdfLib } from './objects'

export interface Gray {
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface Skew {
  /** Degrees. A positive angle means that the lines fall to the right. */
  angle: number
  /** False when the page has no lines that show an angle. */
  sure: boolean
}

const MAX_POINTS = 40_000

/** The gray level that best separates ink from paper. */
function inkLevel(histogram: Uint32Array, total: number): number {
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * histogram[i]
  let below = 0
  let belowSum = 0
  let best = 0
  let level = 128
  for (let i = 0; i < 256; i++) {
    below += histogram[i]
    if (below === 0) continue
    const above = total - below
    if (above === 0) break
    belowSum += i * histogram[i]
    const gap = belowSum / below - (sum - belowSum) / above
    const between = below * above * gap * gap
    if (between > best) {
      best = between
      level = i
    }
  }
  return level
}

/** `image` is RGBA. Angles up to `range` degrees to both sides are looked at. */
export function findSkew(image: Gray, range = 15): Skew {
  const { data, width, height } = image
  const gray = new Uint8Array(width * height)
  const histogram = new Uint32Array(256)
  for (let i = 0; i < gray.length; i++) {
    const v = (data[i * 4] * 77 + data[i * 4 + 1] * 151 + data[i * 4 + 2] * 28) >> 8
    gray[i] = v
    histogram[v]++
  }
  const level = inkLevel(histogram, gray.length)
  // Dark edges of the scanner are straight in another way than the text, so the rim is left out.
  const rimX = Math.round(width * 0.04)
  const rimY = Math.round(height * 0.04)
  const xs: number[] = []
  const ys: number[] = []
  // The lower edge of ink: letters stand on their line, and solid pictures count less.
  for (let y = rimY; y < height - rimY - 1; y++) for (let x = rimX; x < width - rimX; x++) {
    const i = y * width + x
    if (gray[i] <= level && gray[i + width] > level) {
      xs.push(x)
      ys.push(y)
    }
  }
  if (xs.length < 200) return { angle: 0, sure: false }
  const step = Math.max(1, Math.floor(xs.length / MAX_POINTS))
  const bins = new Float64Array(Math.ceil(Math.hypot(width, height)) * 2 + 4)
  const middle = bins.length >> 1
  const score = (degrees: number): number => {
    const t = (degrees * Math.PI) / 180
    const cos = Math.cos(t)
    const sin = Math.sin(t)
    bins.fill(0)
    for (let i = 0; i < xs.length; i += step) {
      const p = ys[i] * cos - (xs[i] - width / 2) * sin + middle - height / 2
      const at = Math.floor(p)
      bins[at] += 1 - (p - at)
      bins[at + 1] += p - at
    }
    let sum = 0
    for (let i = 0; i < bins.length; i++) sum += bins[i] * bins[i]
    return sum
  }
  const scores: number[] = []
  let best = { angle: 0, score: score(0) }
  const look = (from: number, to: number, by: number, keep: boolean) => {
    for (let a = from; a <= to + 1e-9; a += by) {
      const s = score(a)
      if (keep) scores.push(s)
      if (s > best.score) best = { angle: a, score: s }
    }
  }
  look(-range, range, 0.5, true)
  look(best.angle - 0.5, best.angle + 0.5, 0.1, false)
  look(best.angle - 0.1, best.angle + 0.1, 0.02, false)
  const usual = scores.sort((a, b) => a - b)[scores.length >> 1]
  const sure = best.score > usual * 1.25 && Math.abs(best.angle) < range - 0.25
  return { angle: sure ? Math.round(best.angle * 100) / 100 : 0, sure }
}

/** Turns the content of pages about their middle. Text and pictures stay as they are, only their place changes. */
export function straighten(lib: PdfLib, doc: PDFDocument, angles: ReadonlyMap<number, number>): void {
  for (const [index, degrees] of angles) {
    if (Math.abs(degrees) < 0.01) continue
    const page = doc.getPage(index)
    const box = page.getCropBox()
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    // A PDF counts upwards, so lines that fall to the right turn back with a positive angle.
    const t = (degrees * Math.PI) / 180
    const cos = Math.cos(t)
    const sin = Math.sin(t)
    const matrix = [cos, sin, -sin, cos, cx - cx * cos + cy * sin, cy - cx * sin - cy * cos].map((v) => v.toFixed(6)).join(' ')
    page.node.normalize()
    const start = doc.context.register(doc.context.stream(`q ${matrix} cm\n`))
    const end = doc.context.register(doc.context.stream('\nQ\n'))
    page.node.wrapContentStreams(start, end)
    for (const ref of page.node.Annots()?.asArray() ?? []) {
      const note = doc.context.lookup(ref)
      const rect = note instanceof lib.PDFDict ? note.lookupMaybe(lib.PDFName.of('Rect'), lib.PDFArray) : undefined
      if (!(note instanceof lib.PDFDict) || rect?.size() !== 4) continue
      const [x0, y0, x1, y1] = rect.asArray().map((v) => doc.context.lookup(v, lib.PDFNumber).asNumber())
      const mx = (x0 + x1) / 2 - cx
      const my = (y0 + y1) / 2 - cy
      const dx = mx * cos - my * sin - mx
      const dy = mx * sin + my * cos - my
      note.set(lib.PDFName.of('Rect'), doc.context.obj([x0 + dx, y0 + dy, x1 + dx, y1 + dy]))
    }
  }
}
