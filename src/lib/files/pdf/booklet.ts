/** Puts pages on sheets so that the folded stack of paper is a booklet in the right order. */
import { drawEmbeddedRotated, embeddedDisplaySize, geomOf } from '@/components/tools/pdf/pdf-pages-core'
import type { PdfLib } from './objects'
import { problems } from './problems'

/** Page numbers from 1 on one side of a sheet. null is an empty half. */
export type Side = readonly [left: number | null, right: number | null]

export interface Sheet {
  front: Side
  back: Side
  /** Number of the fold-together part, from 1. */
  part: number
}

/** `sheetsPerPart` is how many sheets are folded into each other. 0 folds all of them together. */
export function imposition(pages: number, sheetsPerPart: number, rightToLeft: boolean): Sheet[] {
  const total = Math.ceil(pages / 4)
  const per = sheetsPerPart > 0 ? sheetsPerPart : total
  const sheets: Sheet[] = []
  const page = (n: number): number | null => (n <= pages ? n : null)
  const side = (left: number, right: number): Side => (rightToLeft ? [page(right), page(left)] : [page(left), page(right)])
  for (let done = 0, part = 1; done < total; done += per, part++) {
    const count = Math.min(per, total - done)
    const first = done * 4 + 1
    const last = first + count * 4 - 1
    for (let i = 0; i < count; i++) sheets.push({ front: side(last - 2 * i, first + 2 * i), back: side(first + 2 * i + 1, last - 2 * i - 1), part })
  }
  return sheets
}

export interface BookletOptions {
  /** Size of the paper in points, higher than wide. Each page gets half of it. */
  paper: { w: number; h: number }
  sheetsPerPart: number
  rightToLeft: boolean
  /** Empty space around each page and at the fold, in points. */
  margin: number
  fold: number
  /** The printer turns the paper over at its long edge, so the back has to stand on its head. */
  longEdge: boolean
  /** Front and back sides in two files, for a printer that prints on one side. */
  separate: boolean
}

export interface Booklet {
  files: { kind: 'all' | 'fronts' | 'backs'; bytes: Uint8Array }[]
  sheets: Sheet[]
  blank: number
  pages: number
}

export async function makeBooklet(lib: PdfLib, source: Uint8Array, options: BookletOptions, onProgress?: (fraction: number) => void): Promise<Booklet> {
  const src = await lib.PDFDocument.load(source, { updateMetadata: false })
  const pages = src.getPages()
  const sheets = imposition(pages.length, options.sheetsPerPart, options.rightToLeft)
  const width = options.paper.h
  const height = options.paper.w
  const kinds = options.separate ? (['fronts', 'backs'] as const) : (['all'] as const)
  const files: Booklet['files'] = []
  for (const [f, kind] of kinds.entries()) {
    const out = await lib.PDFDocument.create()
    const title = src.getTitle()
    if (title) out.setTitle(title)
    out.setProducer('onthisdevice.com')
    const boxes = pages.map((p) => {
      const g = geomOf(p)
      return { left: g.x, bottom: g.y, right: g.x + g.w, top: g.y + g.h }
    })
    const embedded = await out.embedPages(pages, boxes)
    const cellW = width / 2 - options.margin - options.fold
    const cellH = height - 2 * options.margin
    if (cellW < 10 || cellH < 10) throw problems.bookletMargins()
    const draw = (side: Side, turned: boolean) => {
      const sheet = out.addPage([width, height])
      if (turned) sheet.setRotation(lib.degrees(180))
      side.forEach((n, half) => {
        if (n === null) return
        const page = embedded[n - 1]
        const rotation = geomOf(pages[n - 1]).rotation
        const size = embeddedDisplaySize(page, rotation)
        const scale = Math.min(cellW / size.w, cellH / size.h)
        // Pages lie against the fold, so the space for the thumb is on the outside.
        const free = cellW - size.w * scale
        const x = half === 0 ? options.margin + free / 2 : width / 2 + options.fold + free / 2
        drawEmbeddedRotated(lib, sheet, page, rotation, x, options.margin + (cellH - size.h * scale) / 2, scale)
      })
    }
    sheets.forEach((s, i) => {
      if (kind !== 'backs') draw(s.front, false)
      if (kind !== 'fronts') draw(s.back, options.longEdge)
      onProgress?.((f + (i + 1) / sheets.length) / (kinds.length + 0.2))
    })
    files.push({ kind, bytes: await out.save() })
  }
  return { files, sheets, blank: sheets.length * 4 - pages.length, pages: pages.length }
}
