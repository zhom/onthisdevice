import type { PDFDocument, PDFFont, PDFImage, PDFPage } from 'pdf-lib'

/** Paper sizes in points (1/72 inch), portrait. */
export const PAPERS = [
  { value: 'letter', label: 'Letter (8.5 × 11 in)', w: 612, h: 792 },
  { value: 'a4', label: 'A4 (210 × 297 mm)', w: 595.28, h: 841.89 },
  { value: 'legal', label: 'Legal (8.5 × 14 in)', w: 612, h: 1008 },
  { value: 'tabloid', label: 'Tabloid (11 × 17 in)', w: 792, h: 1224 },
  { value: 'a3', label: 'A3 (297 × 420 mm)', w: 841.89, h: 1190.55 },
  { value: 'a5', label: 'A5 (148 × 210 mm)', w: 419.53, h: 595.28 },
] as const
export type PaperId = (typeof PAPERS)[number]['value']

export function paperSize(id: PaperId, landscape = false): [number, number] {
  const p = PAPERS.find((x) => x.value === id) ?? PAPERS[0]
  return landscape ? [p.h, p.w] : [p.w, p.h]
}

/** Letter in the countries that use it, A4 everywhere else. */
export const defaultPaper = (language: string): PaperId => (/-(US|CA|MX|PH|CO|CL)\b/i.test(language) || language === 'en' ? 'letter' : 'a4')

export const MM = 72 / 25.4

export interface TextOptions {
  x: number
  /** Baseline, from the bottom of the page. */
  y: number
  size: number
  bold?: boolean
  align?: 'start' | 'center' | 'end'
  /** 0 is black, 1 is white. */
  gray?: number
  /** Make the text smaller until it fits this width. */
  fit?: number
}

const CANVAS_FONT = 'Archivo, "Noto Sans", system-ui, "Segoe UI", "PingFang SC", "Hiragino Sans", "Malgun Gothic", "Noto Sans CJK SC", sans-serif'
/** Pixels per point of a text picture: about 430 dpi. */
const SCALE = 6

/** Spaces that Intl writes but the PDF fonts do not have. */
export const plainSpaces = (s: string): string => s.replace(/[\u00a0\u202f\u2009\u2007]/g, ' ').replace(/[\u200e\u200f\u2066-\u2069]/g, '')

/**
 * Writes text into a PDF. Latin text uses Helvetica. The built-in PDF fonts have no other scripts, so
 * such text is drawn with the fonts of the device and placed as a picture; `pictured` tells the page.
 */
export class Pen {
  pictured = false
  private readonly known: Set<number>
  private readonly images = new Map<string, Promise<PDFImage>>()
  private measure: CanvasRenderingContext2D | null = null

  readonly doc: PDFDocument
  private readonly regular: PDFFont
  private readonly heavy: PDFFont
  private readonly lib: typeof import('pdf-lib')

  private constructor(doc: PDFDocument, regular: PDFFont, heavy: PDFFont, lib: typeof import('pdf-lib')) {
    this.doc = doc
    this.regular = regular
    this.heavy = heavy
    this.lib = lib
    this.known = new Set(regular.getCharacterSet())
  }

  static async create(title: string): Promise<Pen> {
    const lib = await import('pdf-lib')
    const doc = await lib.PDFDocument.create()
    doc.setTitle(title)
    doc.setProducer('onthisdevice.com')
    doc.setCreator('onthisdevice.com')
    return new Pen(doc, await doc.embedFont(lib.StandardFonts.Helvetica), await doc.embedFont(lib.StandardFonts.HelveticaBold), lib)
  }

  gray(level: number) {
    return this.lib.rgb(level, level, level)
  }

  isPlain(text: string): boolean {
    for (const c of text) if (!this.known.has(c.codePointAt(0)!)) return false
    return true
  }

  private canvasFont(size: number, bold: boolean): string {
    return `${bold ? 700 : 400} ${size}px ${CANVAS_FONT}`
  }

  private meter(): CanvasRenderingContext2D {
    this.measure ??= document.createElement('canvas').getContext('2d')!
    return this.measure
  }

  width(input: string, size: number, bold = false): number {
    const text = plainSpaces(input)
    if (this.isPlain(text)) return (bold ? this.heavy : this.regular).widthOfTextAtSize(text, size)
    const m = this.meter()
    m.font = this.canvasFont(100, bold)
    return (m.measureText(text).width * size) / 100
  }

  /** Lines that fit the width. Breaks at spaces, and inside a word that is longer than a line. */
  wrap(input: string, width: number, size: number, bold = false): string[] {
    return wrapText(plainSpaces(input), width, (t) => this.width(t, size, bold))
  }

  async text(page: PDFPage, input: string, o: TextOptions): Promise<number> {
    const text = plainSpaces(input).replace(/[\n\t]/g, ' ')
    if (!text.trim()) return 0
    const bold = o.bold ?? false
    let size = o.size
    let w = this.width(text, size, bold)
    if (o.fit && w > o.fit) {
      size *= o.fit / w
      w = o.fit
    }
    const x = o.x - (o.align === 'center' ? w / 2 : o.align === 'end' ? w : 0)
    const color = this.gray(o.gray ?? 0)
    if (this.isPlain(text)) {
      page.drawText(text, { x, y: o.y, size, font: bold ? this.heavy : this.regular, color })
      return w
    }
    this.pictured = true
    const gray = Math.round((o.gray ?? 0) * 255)
    const key = `${text}|${size.toFixed(2)}|${bold}|${gray}`
    let image = this.images.get(key)
    if (!image) this.images.set(key, (image = this.picture(text, size, bold, gray, w)))
    const png = await image
    // The picture has room for accents above and tails below the baseline.
    page.drawImage(png, { x: x - size * 0.25, y: o.y - size * 0.5, width: w + size * 0.5, height: size * 1.9 })
    return w
  }

  private async picture(text: string, size: number, bold: boolean, gray: number, w: number): Promise<PDFImage> {
    const cv = document.createElement('canvas')
    cv.width = Math.ceil((w + size * 0.5) * SCALE)
    cv.height = Math.ceil(size * 1.9 * SCALE)
    const c = cv.getContext('2d')!
    c.font = this.canvasFont(size * SCALE, bold)
    c.fillStyle = `rgb(${gray} ${gray} ${gray})`
    c.textBaseline = 'alphabetic'
    // The text object starts at its left edge also for right-to-left scripts.
    c.textAlign = 'left'
    c.fillText(text, size * 0.25 * SCALE, size * 1.4 * SCALE)
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'))
    cv.width = 0
    if (!blob) throw new Error('The browser could not draw the text.')
    return this.doc.embedPng(await blob.arrayBuffer())
  }

  save(): Promise<Uint8Array> {
    return this.doc.save()
  }
}

/** Break text into lines with a function that measures it. */
export function wrapText(text: string, width: number, measure: (t: string) => number): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/ +/)) {
      const next = line ? `${line} ${word}` : word
      if (measure(next) <= width) {
        line = next
        continue
      }
      if (line) out.push(line)
      line = word
      while (measure(line) > width && line.length > 1) {
        const chars = [...line]
        let n = chars.length
        while (n > 1 && measure(chars.slice(0, n).join('')) > width) n--
        out.push(chars.slice(0, n).join(''))
        line = chars.slice(n).join('')
      }
    }
    out.push(line)
  }
  return out
}
