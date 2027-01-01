/** Writes a header and a footer on the pages of a PDF, in any alphabet. */
import { displayPointToPdf, displaySize, geomOf } from '@/components/tools/pdf/pdf-pages-core'
import type { PdfLib } from './objects'
import { TextPainter, Uses, type Family, type Rgb, type TextStyle } from './paint/text'
import { wordsOf } from './paint/words'

export const PLACES = ['topLeft', 'topCenter', 'topRight', 'bottomLeft', 'bottomCenter', 'bottomRight'] as const
export type Place = (typeof PLACES)[number]

export interface RunningText {
  texts: Record<Place, string>
  family: Family
  bold: boolean
  italic: boolean
  /** Points. */
  size: number
  color: Rgb
  /** Distance from the edges in points. */
  sideMargin: number
  topMargin: number
  /** Left and right change places on even pages, for double-sided print. */
  mirror: boolean
  /** A thin line between the text and the page. */
  rule: boolean
}

export interface NumberedPage {
  /** Place in the file, from 0. */
  index: number
  /** The number that is printed. */
  number: number
  /** Lies on the left when the document is printed on both sides. */
  even: boolean
}

export interface TextValues {
  page: number
  total: number
  date: string
  file: string
  title: string
}

/** Puts values in place of {page}, {total}, {date}, {file} and {title}. */
export const fill = (text: string, values: TextValues): string => text.replace(/\{(page|total|date|file|title)\}/gi, (_, name: string) => String(values[name.toLowerCase() as keyof TextValues]))

export async function addRunningText(lib: PdfLib, source: Uint8Array, pages: readonly NumberedPage[], text: RunningText, values: Omit<TextValues, 'page' | 'title'> & { title?: string }, onProgress?: (fraction: number) => void): Promise<Uint8Array> {
  const doc = await lib.PDFDocument.load(source, { updateMetadata: false })
  const painter = new TextPainter(lib, doc, 'Run')
  const { family, bold, italic, size, color } = text
  const style: TextStyle = { face: { family, bold, italic }, size, color }
  const title = values.title ?? doc.getTitle() ?? ''
  for (const t of Object.values(text.texts)) for (const w of wordsOf(t)) if (w.kind === 'color') await painter.prepareEmoji(w.text)
  for (const [i, { index, number, even }] of pages.entries()) {
    const page = doc.getPage(index)
    const geom = geomOf(page)
    const shown = displaySize(geom)
    const turn = (geom.rotation * Math.PI) / 180
    const uses = new Uses()
    const ops: string[] = ['q']
    const swap = text.mirror && even
    const lines = { top: false, bottom: false }
    for (const place of PLACES) {
      const value = fill(text.texts[place], { ...values, title, page: number }).replace(/\s+/g, ' ').trim()
      if (!value) continue
      const top = place.startsWith('top')
      lines[top ? 'top' : 'bottom'] = true
      const words = wordsOf(value)
      const space = painter.widthOf(' ', 'plain', style)
      const widths = words.map((w) => painter.widthOf(w.text, w.kind, style))
      const gaps = words.map((w, k) => (k > 0 && w.start > words[k - 1].start + words[k - 1].text.length ? space : 0))
      const width = widths.reduce((s, w) => s + w, 0) + gaps.reduce((s, g) => s + g, 0)
      const side = place.endsWith('Center') ? 'center' : place.endsWith('Left') !== swap ? 'left' : 'right'
      let x = side === 'left' ? text.sideMargin : side === 'right' ? shown.w - text.sideMargin - width : (shown.w - width) / 2
      const y = top ? text.topMargin + size * 0.8 : shown.h - text.topMargin - size * 0.2
      const rtl = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(value)
      const order = words.map((_, k) => k)
      if (rtl) order.reverse()
      order.forEach((k, at) => {
        if (at > 0) x += rtl ? gaps[order[at - 1]] : gaps[k]
        const spot = displayPointToPdf(geom, x, y)
        ops.push(painter.draw(uses, words[k].text, words[k].kind, style, spot.x, spot.y, undefined, turn))
        x += widths[k]
      })
    }
    if (text.rule) for (const [where, wanted] of Object.entries(lines)) {
      if (!wanted) continue
      const y = where === 'top' ? text.topMargin + size * 1.35 : shown.h - text.topMargin - size * 1.35
      const a = displayPointToPdf(geom, text.sideMargin, y)
      const b = displayPointToPdf(geom, shown.w - text.sideMargin, y)
      ops.push(`${color.map((v) => v.toFixed(3)).join(' ')} RG 0.5 w ${a.x.toFixed(2)} ${a.y.toFixed(2)} m ${b.x.toFixed(2)} ${b.y.toFixed(2)} l S`)
    }
    ops.push('Q')
    page.node.normalize()
    for (const [name, ref] of uses.fonts) page.node.setFontDictionary(lib.PDFName.of(name), ref)
    for (const [name, ref] of uses.images) page.node.setXObject(lib.PDFName.of(name), ref)
    page.node.addContentStream(doc.context.register(doc.context.flateStream(ops.join('\n'))))
    if (i % 25 === 24) {
      onProgress?.((i + 1) / pages.length)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }
  painter.finish()
  doc.setProducer('onthisdevice.com')
  return doc.save()
}
