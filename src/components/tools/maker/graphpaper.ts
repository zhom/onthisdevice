import type { PDFPage } from 'pdf-lib'
import type { PaperId } from './paper'
import { MM, Pen, paperSize } from './paper'

export type Pattern = 'grid' | 'engineering' | 'dots' | 'lines' | 'iso' | 'hex' | 'music' | 'polar' | 'semilog' | 'loglog'

export interface GraphOptions {
  pattern: Pattern
  paper: PaperId
  landscape: boolean
  /** Distance between lines in mm. */
  step: number
  /** Margin in mm. */
  margin: number
  /** Darkness of the lines, 0.1 (faint) to 1 (black). */
  ink: number
  /** Width of the thin lines in points. */
  weight: number
  pages: number
}

/** Lines in points: [x1, y1, x2, y2, heavy]. Dots and circles are separate lists. */
export interface Drawing {
  lines: [number, number, number, number, boolean][]
  dots: [number, number][]
  circles: [number, number, number, boolean][]
}

/** A pattern as pure geometry inside the box from (x0, y0) to (x1, y1). */
export function patternOf(o: Pick<GraphOptions, 'pattern' | 'step'>, x0: number, y0: number, x1: number, y1: number): Drawing {
  const d: Drawing = { lines: [], dots: [], circles: [] }
  const s = o.step * MM
  const w = x1 - x0
  const h = y1 - y0
  const eps = 0.01
  // Whole cells only, centered, so no half square is left at an edge.
  const nx = Math.max(1, Math.floor(w / s + eps))
  const ny = Math.max(1, Math.floor(h / s + eps))
  const ax = x0 + (w - nx * s) / 2
  const ay = y0 + (h - ny * s) / 2
  const line = (a: number, b: number, c: number, e: number, heavy = false) => d.lines.push([a, b, c, e, heavy])

  switch (o.pattern) {
    case 'grid':
    case 'engineering': {
      const every = o.pattern === 'grid' ? 0 : 5
      const mx = every ? nx - (nx % every) || nx : nx
      const my = every ? ny - (ny % every) || ny : ny
      const bx = x0 + (w - mx * s) / 2
      const by = y0 + (h - my * s) / 2
      for (let i = 0; i <= mx; i++) line(bx + i * s, by, bx + i * s, by + my * s, every > 0 && i % every === 0)
      for (let i = 0; i <= my; i++) line(bx, by + i * s, bx + mx * s, by + i * s, every > 0 && i % every === 0)
      break
    }
    case 'dots':
      for (let i = 0; i <= nx; i++) for (let k = 0; k <= ny; k++) d.dots.push([ax + i * s, ay + k * s])
      break
    case 'lines':
      for (let i = 0; i <= ny; i++) line(x0, ay + i * s, x1, ay + i * s)
      break
    case 'music': {
      // Five lines per staff, and room for notes between the staffs.
      const staff = 4 * s
      const pitch = staff + 5.5 * s
      const n = Math.max(1, Math.floor((h + pitch - staff) / pitch))
      const top = y1 - (h - (n * pitch - (pitch - staff))) / 2
      for (let k = 0; k < n; k++) for (let i = 0; i < 5; i++) line(x0, top - k * pitch - i * s, x1, top - k * pitch - i * s)
      break
    }
    case 'iso': {
      // Triangles with one side vertical; `s` is the side.
      const cw = (s * Math.sqrt(3)) / 2
      const n = Math.floor(w / cw + eps)
      const bx = x0 + (w - n * cw) / 2
      for (let i = 0; i <= n; i++) line(bx + i * cw, y0, bx + i * cw, y1)
      const rise = n * cw * Math.tan(Math.PI / 6)
      for (const dir of [1, -1]) {
        const low = dir > 0 ? y0 - Math.ceil(rise / s) * s : y0
        for (let y = low; y < y1 + rise + s; y += s) {
          // Clip the slanted line to the box.
          let a = bx
          let ya = dir > 0 ? y : y
          let b = bx + n * cw
          let yb = ya + dir * rise
          const slope = (yb - ya) / (b - a)
          const cut = (x: number, yy: number, limit: number) => x + (limit - yy) / slope
          if (ya < y0) {
            if (yb <= y0) continue
            a = cut(a, ya, y0)
            ya = y0
          } else if (ya > y1) {
            if (yb >= y1) continue
            a = cut(a, ya, y1)
            ya = y1
          }
          if (yb > y1) {
            b = cut(a, ya, y1)
            yb = y1
          } else if (yb < y0) {
            b = cut(a, ya, y0)
            yb = y0
          }
          if (b - a > 0.05) line(a, ya, b, yb)
        }
      }
      break
    }
    case 'hex': {
      // Flat sides left and right; `s` is the width of a hexagon.
      const r = s / Math.sqrt(3)
      const cols = Math.floor(w / s - 0.5 + eps)
      const rows = Math.floor((h / r - 0.5) / 1.5 + eps)
      const bx = x0 + (w - (cols + 0.5) * s) / 2
      const by = y0 + (h - (rows * 1.5 + 0.5) * r) / 2
      const seen = new Set<string>()
      for (let k = 0; k < rows; k++)
        for (let i = 0; i < cols; i++) {
          const cx = bx + (i + 0.5 + (k % 2) * 0.5) * s
          const cy = by + r + k * 1.5 * r
          const pts = Array.from({ length: 6 }, (_, q) => [cx + r * Math.sin((q * Math.PI) / 3), cy + r * Math.cos((q * Math.PI) / 3)])
          for (let q = 0; q < 6; q++) {
            const [ax2, ay2] = pts[q]
            const [bx2, by2] = pts[(q + 1) % 6]
            // Neighbors share a side: draw it once.
            const id = `${Math.round(ax2 + bx2)},${Math.round(ay2 + by2)}`
            if (seen.has(id)) continue
            seen.add(id)
            line(ax2, ay2, bx2, by2)
          }
        }
      break
    }
    case 'polar': {
      const cx = (x0 + x1) / 2
      const cy = (y0 + y1) / 2
      const n = Math.max(1, Math.floor(Math.min(w, h) / 2 / s + eps))
      for (let i = 1; i <= n; i++) d.circles.push([cx, cy, i * s, i % 5 === 0])
      for (let deg = 0; deg < 360; deg += 15) {
        const a = (deg * Math.PI) / 180
        const from = deg % 45 === 0 ? 0 : s
        line(cx + Math.cos(a) * from, cy + Math.sin(a) * from, cx + Math.cos(a) * n * s, cy + Math.sin(a) * n * s, deg % 45 === 0)
      }
      break
    }
    case 'semilog':
    case 'loglog': {
      const decade = (from: number, size: number, count: number, put: (at: number, heavy: boolean) => void) => {
        for (let k = 0; k < count; k++) for (let i = 1; i < 10; i++) put(from + ((k + Math.log10(i)) / count) * size, i === 1)
        put(from + size, true)
      }
      const cy = h > w ? 4 : 3
      decade(y0, h, cy, (y, heavy) => line(x0, y, x1, y, heavy))
      if (o.pattern === 'loglog') decade(x0, w, h > w ? 3 : 4, (x, heavy) => line(x, y0, x, y1, heavy))
      else for (let i = 0; i <= nx; i++) line(ax + i * s, y0, ax + i * s, y1, i % 5 === 0)
      break
    }
  }
  return d
}

export async function graphPdf(o: GraphOptions): Promise<{ bytes: Uint8Array; pictured: boolean }> {
  const pen = await Pen.create('Graph paper')
  const [W, H] = paperSize(o.paper, o.landscape)
  const m = o.margin * MM
  const d = patternOf(o, m, m, W - m, H - m)
  if (d.lines.length + d.dots.length + d.circles.length > 60_000) throw new Error('That is too fine for this paper. Choose a larger spacing.')
  const color = pen.gray(1 - o.ink)
  const first: PDFPage = pen.doc.addPage([W, H])
  for (const [x1, y1, x2, y2, heavy] of d.lines) first.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: heavy ? o.weight * 2.6 : o.weight, color })
  for (const [x, y] of d.dots) first.drawCircle({ x, y, size: Math.max(0.5, o.weight * 1.4), color })
  for (const [x, y, r, heavy] of d.circles) first.drawCircle({ x, y, size: r, borderColor: color, borderWidth: heavy ? o.weight * 2.6 : o.weight })
  // The other pages are copies of the first one, so the file stays small.
  if (o.pages > 1) {
    const { PDFDocument } = await import('pdf-lib')
    const src = await PDFDocument.load(await pen.save())
    const sheet = await pen.doc.embedPage(src.getPage(0))
    for (let i = 1; i < o.pages; i++) pen.doc.addPage([W, H]).drawPage(sheet, { x: 0, y: 0 })
  }
  return { bytes: await pen.save(), pictured: false }
}
