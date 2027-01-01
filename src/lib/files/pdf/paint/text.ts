/**
 * Draws text into a PDF in every alphabet. Western European text uses the standard PDF fonts,
 * which need no font data. For all other text, the browser draws each character once with its own
 * fonts, and the picture becomes a character of a font inside the PDF (a Type 3 font). The text
 * stays selectable and searchable, and no font has to be downloaded.
 */
import type { PDFDocument, PDFFont, PDFImage, PDFRef } from 'pdf-lib'
import { graphemes, type WordKind } from './words'

export type PdfLib = typeof import('pdf-lib')
export type Family = 'sans' | 'serif' | 'mono'

export interface Face {
  family: Family
  bold: boolean
  italic: boolean
  /** A font of the page itself, for icons. The CSS font-family. */
  own?: string
}

export type Rgb = readonly [number, number, number]

export interface TextStyle {
  face: Face
  /** Points. */
  size: number
  color: Rgb
  /** The text has letter spacing, so extra space goes between the letters. */
  spaced?: boolean
}

/** Fonts with the same widths as the standard PDF fonts come first, so lines break at the same place. */
export const CSS_FAMILY: Record<Family, string> = {
  sans: 'Helvetica, Arial, "Liberation Sans", Arimo, sans-serif',
  serif: '"Times New Roman", Times, "Liberation Serif", Tinos, serif',
  mono: '"Courier New", Courier, "Liberation Mono", Cousine, monospace',
}

const STANDARD: Record<Family, [string, string, string, string]> = {
  sans: ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique'],
  serif: ['Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic'],
  mono: ['Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'],
}

export const faceKey = (f: Face): string => `${f.own ?? f.family}${f.bold ? ' b' : ''}${f.italic ? ' i' : ''}`
export const cssFont = (f: Face, px: number): string => `${f.italic ? 'italic ' : ''}${f.bold ? '700 ' : ''}${px}px ${f.own ?? CSS_FAMILY[f.family]}`

/** A number for a content stream. */
export const n = (v: number): string => {
  const s = v.toFixed(3)
  return s.includes('.') ? s.replace(/\.?0+$/, '') || '0' : s
}
export const rgbOp = (c: Rgb): string => `${n(c[0])} ${n(c[1])} ${n(c[2])} rg`

/** Pixels of one em in a drawn character: enough for print at body size, and more for headings. */
const SMALL = 112
const LARGE = 288
const LARGE_FROM = 17
/** Codes of one Type 3 font. Code 32 is the space. */
const LAST_CODE = 255

interface Glyph {
  font: GlyphFont
  code: number
  /** Thousandths of an em. */
  width: number
}

interface GlyphFont {
  ref: PDFRef
  name: string
  procs: { code: number; ref: PDFRef; width: number; text: string }[]
}

const hex = (value: number, digits: number): string => value.toString(16).toUpperCase().padStart(digits, '0')
const utf16 = (text: string): string => Array.from({ length: text.length }, (_, i) => hex(text.charCodeAt(i), 4)).join('')

/** Fonts and pictures that one page uses. */
export class Uses {
  readonly fonts = new Map<string, PDFRef>()
  readonly images = new Map<string, PDFRef>()
}

export class TextPainter {
  private readonly lib: PdfLib
  private readonly doc: PDFDocument
  private readonly prefix: string
  private readonly standard = new Map<string, { font: PDFFont; widths: Map<string, number> }>()
  private readonly glyphs = new Map<string, Glyph>()
  private readonly fonts: GlyphFont[] = []
  private readonly emoji = new Map<string, { name: string; image: PDFImage; width: number; height: number; left: number; below: number }>()
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D

  /** `prefix` keeps the names apart from those that a page already has. */
  constructor(lib: PdfLib, doc: PDFDocument, prefix = '') {
    this.lib = lib
    this.doc = doc
    this.prefix = prefix
    this.canvas = document.createElement('canvas')
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Your browser blocked canvas drawing, so the text cannot be drawn.')
    this.ctx = ctx
  }

  private standardFont(face: Face): { font: PDFFont; widths: Map<string, number> } {
    const key = faceKey(face)
    let entry = this.standard.get(key)
    if (!entry) {
      const name = STANDARD[face.family][(face.bold ? 1 : 0) + (face.italic ? 2 : 0)] as Parameters<PDFDocument['embedStandardFont']>[0]
      entry = { font: this.doc.embedStandardFont(name), widths: new Map() }
      this.standard.set(key, entry)
    }
    return entry
  }

  /** Ems. Summed by character, because the PDF draws the letters without kerning. */
  private plainWidth(face: Face, text: string): number {
    const { font, widths } = this.standardFont(face)
    let sum = 0
    for (const ch of text) {
      let w = widths.get(ch)
      if (w === undefined) widths.set(ch, (w = font.widthOfTextAtSize(ch, 1)))
      sum += w
    }
    return sum
  }

  private newFont(): GlyphFont {
    const font = { ref: this.doc.context.nextRef(), name: `${this.prefix}G${this.fonts.length}`, procs: [] }
    this.fonts.push(font)
    return font
  }

  /** Draws `text` once as a black and white picture and gives its place in a font. */
  private glyph(face: Face, text: string, size: number): Glyph {
    const em = size >= LARGE_FROM ? LARGE : SMALL
    const key = `${em} ${faceKey(face)} ${text}`
    const known = this.glyphs.get(key)
    if (known) return known
    const { ctx, canvas } = this
    ctx.font = cssFont(face, em)
    const m = ctx.measureText(text)
    const left = Math.ceil(Math.max(0, m.actualBoundingBoxLeft)) + 2
    const up = Math.ceil(Math.max(0, m.actualBoundingBoxAscent)) + 2
    const w = Math.max(1, left + Math.ceil(Math.max(0, m.actualBoundingBoxRight)) + 2)
    const h = Math.max(1, up + Math.ceil(Math.max(0, m.actualBoundingBoxDescent)) + 2)
    canvas.width = w
    canvas.height = h
    ctx.font = cssFont(face, em)
    ctx.textAlign = 'left'
    ctx.fillText(text, left, up)
    const { data } = ctx.getImageData(0, 0, w, h)
    const rowBytes = Math.ceil(w / 8)
    let bits = ''
    for (let y = 0; y < h; y++) {
      for (let b = 0; b < rowBytes; b++) {
        let byte = 0
        for (let k = 0; k < 8; k++) if (b * 8 + k < w && data[(y * w + b * 8 + k) * 4 + 3] >= 128) byte |= 0x80 >> k
        bits += hex(byte, 2)
      }
    }
    const unit = 1000 / em
    const width = m.width * unit
    const box = [-left * unit, (up - h) * unit, (w - left) * unit, up * unit]
    const proc = `${n(width)} 0 ${box.map(n).join(' ')} d1 q ${n(w * unit)} 0 0 ${n(h * unit)} ${n(box[0])} ${n(box[1])} cm BI /W ${w} /H ${h} /IM true /BPC 1 /D [1 0] /F /AHx ID ${bits}> EI Q`
    const last = this.fonts[this.fonts.length - 1]
    const font = last && last.procs.length < LAST_CODE - 32 ? last : this.newFont()
    const code = 33 + font.procs.length
    font.procs.push({ code, ref: this.doc.context.register(this.doc.context.flateStream(proc)), width, text })
    const glyph = { font, code, width }
    this.glyphs.set(key, glyph)
    return glyph
  }

  /**
   * Operators that draw `text` with its baseline at x, y. `width` is the space that it has on the
   * page, and the text is stretched to it. `spaces` spreads the rest over the spaces.
   */
  draw(uses: Uses, text: string, kind: WordKind, style: TextStyle, x: number, y: number, width?: number, rotate = 0): string {
    if (kind === 'color') return this.drawEmoji(uses, text, style, x, y, width, rotate)
    const cos = Math.cos(rotate)
    const sin = Math.sin(rotate)
    const at = `${rgbOp(style.color)} ${n(cos)} ${n(sin)} ${n(-sin)} ${n(cos)} ${n(x)} ${n(y)} Tm`
    if (kind === 'plain') {
      const { font } = this.standardFont(style.face)
      const name = `${this.prefix}S${faceKey(style.face).replace(/ /g, '')}`
      uses.fonts.set(name, font.ref)
      const natural = this.plainWidth(style.face, text) * style.size
      let fit = ''
      if (width !== undefined && style.spaced) fit = `0 Tw 100 Tz ${n((width - natural) / [...text].length)} Tc `
      else if (width !== undefined && natural > 0) {
        const spaces = text.split(' ').length - 1
        const extra = width - natural
        fit = spaces > 0 && extra > -0.1 * spaces * style.size ? `${n(extra / spaces)} Tw 100 Tz ` : `0 Tw ${n((width / natural) * 100)} Tz `
      }
      return `BT ${at} /${name} ${n(style.size)} Tf ${fit}${font.encodeText(text).toString()} Tj${style.spaced ? ' 0 Tc' : ''} ET`
    }
    const parts = (kind === 'joined' ? [text] : graphemes(text)).map((g) => this.glyph(style.face, g, style.size))
    const natural = (parts.reduce((sum, g) => sum + g.width, 0) * style.size) / 1000
    const squeeze = width !== undefined && natural > 0 ? (width / natural) * 100 : 100
    let ops = `BT ${at} 0 Tw ${n(squeeze)} Tz`
    let run = ''
    let font: GlyphFont | null = null
    const flush = () => {
      if (run) ops += ` <${run}> Tj`
      run = ''
    }
    for (const g of parts) {
      if (g.font !== font) {
        flush()
        font = g.font
        uses.fonts.set(font.name, font.ref)
        ops += ` /${font.name} ${n(style.size)} Tf`
      }
      run += hex(g.code, 2)
    }
    // The space keeps words apart when somebody copies the text.
    run += '20'
    flush()
    return `${ops} ET`
  }

  /** The width of a text in points. */
  widthOf(text: string, kind: WordKind, style: TextStyle): number {
    if (kind === 'plain') return this.plainWidth(style.face, text) * style.size
    this.ctx.font = cssFont(style.face, 100)
    return (this.ctx.measureText(text).width * style.size) / 100
  }

  /** Emoji have colors, so they are normal pictures. Call `prepare` for them first. */
  private drawEmoji(uses: Uses, text: string, style: TextStyle, x: number, y: number, width: number | undefined, rotate: number): string {
    const e = this.emoji.get(text)
    if (!e) return ''
    uses.images.set(e.name, e.image.ref)
    const s = width !== undefined && e.width > 0 ? width / e.width : style.size
    const cos = Math.cos(rotate)
    const sin = Math.sin(rotate)
    return `q ${n(cos)} ${n(sin)} ${n(-sin)} ${n(cos)} ${n(x)} ${n(y)} cm ${n(e.image.width * (s / LARGE))} 0 0 ${n(e.image.height * (s / LARGE))} ${n(-e.left * s)} ${n(-e.below * s)} cm /${e.name} Do Q`
  }

  async prepareEmoji(text: string): Promise<void> {
    if (this.emoji.has(text)) return
    const { ctx, canvas } = this
    const font = `${LARGE}px ${CSS_FAMILY.sans}`
    ctx.font = font
    const m = ctx.measureText(text)
    const left = Math.ceil(Math.max(0, m.actualBoundingBoxLeft))
    const up = Math.ceil(m.actualBoundingBoxAscent)
    const down = Math.ceil(Math.max(0, m.actualBoundingBoxDescent))
    canvas.width = Math.max(1, left + Math.ceil(m.actualBoundingBoxRight))
    canvas.height = Math.max(1, up + down)
    ctx.font = font
    ctx.fillText(text, left, up)
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!png) return
    const image = await this.doc.embedPng(await png.arrayBuffer())
    this.emoji.set(text, { name: `${this.prefix}E${this.emoji.size}`, image, width: m.width / LARGE, height: 1, left: left / LARGE, below: down / LARGE })
  }

  /** Writes the drawn fonts. Call it once, before the document is saved. */
  finish(): void {
    const { context } = this.doc
    const { PDFName, PDFNumber } = this.lib
    for (const font of this.fonts) {
      const procs = context.obj({})
      const names: (string | number)[] = [33]
      for (const p of font.procs) {
        procs.set(PDFName.of(`c${p.code}`), p.ref)
        names.push(`c${p.code}`)
      }
      procs.set(PDFName.of('space'), context.register(context.stream('250 0 d0')))
      const map = [
        '/CIDInit /ProcSet findresource begin 12 dict begin begincmap',
        '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
        '/CMapName /Adobe-Identity-UCS def /CMapType 2 def',
        '1 begincodespacerange <00> <FF> endcodespacerange',
      ]
      const entries = [{ code: 32, text: ' ' }, ...font.procs].map((p) => `<${hex(p.code, 2)}> <${utf16(p.text)}>`)
      for (let i = 0; i < entries.length; i += 100) {
        const part = entries.slice(i, i + 100)
        map.push(`${part.length} beginbfchar`, ...part, 'endbfchar')
      }
      map.push('endcmap CMapName currentdict /CMap defineresource pop end end')
      const dict = context.obj({
        Type: 'Font',
        Subtype: 'Type3',
        FontBBox: [0, 0, 0, 0],
        FontMatrix: [0.001, 0, 0, 0.001, 0, 0],
        FirstChar: 32,
        LastChar: 32 + font.procs.length,
        Resources: {},
        CharProcs: procs,
        ToUnicode: context.register(context.flateStream(map.join('\n'))),
      })
      const widths = context.obj([250])
      for (const p of font.procs) widths.push(PDFNumber.of(Math.round(p.width * 100) / 100))
      dict.set(PDFName.of('Widths'), widths)
      const differences = context.obj([32, 'space'])
      for (const name of names) differences.push(typeof name === 'number' ? PDFNumber.of(name) : PDFName.of(name))
      dict.set(PDFName.of('Encoding'), context.obj({ Type: 'Encoding', Differences: differences }))
      context.assign(font.ref, dict)
    }
  }
}
