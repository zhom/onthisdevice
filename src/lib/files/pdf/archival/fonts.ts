/**
 * Makes the fonts of a PDF fit for an archive: a standard font that the file only names gets its
 * data, and settings that contradict the font data are corrected. A font that cannot be corrected
 * gives a reason, and the pages that use it become pictures.
 */
import { access, unpacked, type Access, type PDFContext, type PDFDict, type PDFDocument, type PdfLib, type PDFRef } from '../objects'
import { ENCODING_NAMES, NAME_TO_UNICODE, SERIF_WIDTHS, SIGNS } from './names'
import { readSfnt, withWidths, type Sfnt } from './sfnt'
import { cffHasSpace, type1HasSpace, type Blanks } from './space'

export type Part = 1 | 2 | 3

/** What the pages do with a font. */
export interface FontUse {
  dict: PDFDict
  /** Codes that are drawn. For fonts with two bytes for each character, both bytes in one number. */
  codes: Set<number>
}

export type StandardFile = 'sans' | 'sans-bold' | 'sans-italic' | 'sans-bold-italic' | 'serif' | 'serif-bold' | 'serif-italic' | 'serif-bold-italic' | 'mono' | 'mono-bold' | 'mono-italic' | 'mono-bold-italic' | 'symbol' | 'dingbats'
export type LoadFont = (file: StandardFile) => Promise<Uint8Array>

const PREDEFINED = /^(?:Identity-[HV]|(?:GB|GBK|GBKp|GBK2K|UniGB|B5|HKscs|ETen|ETenms|CNS|UniCNS|83pv|90ms|90msp|90pv|Add|EUC|Ext|UniJIS|KSC|KSCms|KSCpc|UniKS)[\w-]*|H|V)$/

const SYMBOLIC = 4
const NONSYMBOLIC = 32

/** Which built-in font a font name stands for. */
export function standardFile(name: string): StandardFile | null {
  const clean = name.replace(/^[A-Z]{6}\+/, '').replace(/[\s_]/g, '')
  if (/^Symbol(?:MT)?$/i.test(clean)) return 'symbol'
  if (/^(?:ITC)?ZapfDingbats$/i.test(clean)) return 'dingbats'
  const m = /^(Helvetica|Arial|LiberationSans|Times(?:New)?(?:Roman)?|LiberationSerif|Courier(?:New)?|LiberationMono)(?:PS|Std)?(?:MT)?(?:[-,]?(Roman|Regular|Bold|Italic|Oblique|BoldItalic|BoldOblique))?(?:MT)?$/i.exec(clean)
  if (!m) return null
  const family = /^(?:H|A|LiberationSa)/i.test(m[1]) ? 'sans' : /^(?:T|LiberationSe)/i.test(m[1]) ? 'serif' : 'mono'
  const style = m[2] ?? ''
  const suffix = `${/bold/i.test(style) ? '-bold' : ''}${/italic|oblique/i.test(style) ? '-italic' : ''}`
  return `${family}${suffix}` as StandardFile
}

const METRICS: Record<'sans' | 'serif' | 'mono' | 'symbol' | 'dingbats', { ascent: number; descent: number; cap: number; box: number[] }> = {
  sans: { ascent: 905, descent: -212, cap: 729, box: [-544, -303, 1302, 980] },
  serif: { ascent: 683, descent: -217, cap: 662, box: [-200, -250, 1000, 889] },
  mono: { ascent: 629, descent: -157, cap: 562, box: [-118, -249, 713, 811] },
  symbol: { ascent: 1010, descent: -294, cap: 700, box: [-180, -294, 1090, 1010] },
  dingbats: { ascent: 826, descent: -164, cap: 700, box: [-1, -164, 981, 826] },
}
/** The names inside the font files, which the PDF has to repeat. */
const FILE_NAMES: Record<StandardFile, string> = {
  sans: 'LiberationSans', 'sans-bold': 'LiberationSans-Bold', 'sans-italic': 'LiberationSans-Italic', 'sans-bold-italic': 'LiberationSans-BoldItalic',
  serif: 'ChromSerifOTF', 'serif-bold': 'ChromSerifOTF-Bold', 'serif-italic': 'ChromSerifOTF-Italic', 'serif-bold-italic': 'ChromSerifOTF-BoldItalic',
  mono: 'ChromFixedOTF', 'mono-bold': 'ChromFixedOTF-Bold', 'mono-italic': 'ChromFixedOTF-Italic', 'mono-bold-italic': 'ChromFixedOTF-BoldItalic',
  symbol: 'ChromSymbolOTF', dingbats: 'ChromDingbatsOTF',
}

type BaseName = keyof typeof ENCODING_NAMES
const isBase = (s: string | null): s is BaseName => s !== null && s in ENCODING_NAMES

export class FontFixer {
  private readonly lib: PdfLib
  private readonly context: PDFContext
  private readonly a: Access
  private readonly load: LoadFont
  private readonly part: Part
  private readonly files = new Map<StandardFile, { ref: PDFRef; sfnt: Sfnt | null }>()
  /** Fonts that got their data from this page. */
  added = 0
  /** Spaces that the pages use and the font data does not have. */
  readonly blanks = new Map<PDFDict, Blanks>()

  constructor(lib: PdfLib, doc: PDFDocument, part: Part, load: LoadFont) {
    this.lib = lib
    this.context = doc.context
    this.a = access(lib, doc.context)
    this.part = part
    this.load = load
  }

  /** Null when the font is right now, else the reason why it cannot be. */
  async fix({ dict, codes }: FontUse): Promise<string | null> {
    const { a } = this
    const kind = a.name(dict, 'Subtype')
    if (kind === 'Type3') return null
    if (kind === 'Type0') return this.composite(dict, codes)
    const descriptor = a.dict(dict, 'FontDescriptor')
    const name = a.name(dict, 'BaseFont') ?? ''
    if (!descriptor || !(a.stream(descriptor, 'FontFile') || a.stream(descriptor, 'FontFile2') || a.stream(descriptor, 'FontFile3'))) return this.embed(dict, descriptor, codes, name)
    if (!a.array(dict, 'Widths') || a.number(dict, 'FirstChar') === null) return name
    this.tidy(descriptor)
    // PDF/A-1 wants a list of the characters in a part of a font. A name with a control sign breaks the list.
    if (this.part === 1 && /^[A-Z]{6}\+/.test(name) && !a.stream(descriptor, 'FontFile2') && !/^\([^\\]+\)$/.test(String(a.get(descriptor, 'CharSet') ?? ''))) return name
    if (a.stream(descriptor, 'FontFile3') && this.part === 1 && a.name(a.stream(descriptor, 'FontFile3')!.dict, 'Subtype') === 'OpenType') return name
    if (kind === 'TrueType' && a.stream(descriptor, 'FontFile2')) return this.trueType(dict, descriptor, codes, name)
    const compact = a.stream(descriptor, 'FontFile3')
    const data = compact ?? a.stream(descriptor, 'FontFile')
    const bytes = data && unpacked(this.lib, data)
    if (bytes && (compact ? cffHasSpace(bytes) : type1HasSpace(bytes)) === false) {
      const { base, differences } = this.encodingOf(dict)
      const isSpace = (code: number) => /^(?:space|nbspace|nonbreakingspace)$/.test(differences.get(code) ?? (base && code >= 32 ? ENCODING_NAMES[base][code - 32] : code === 32 ? 'space' : ''))
      this.leaveOut(dict, [...codes].filter(isSpace))
    }
    return null
  }

  private leaveOut(dict: PDFDict, codes: number[]): void {
    if (codes.length === 0) return
    const widths = this.a.array(dict, 'Widths')?.asArray() ?? []
    const first = this.a.number(dict, 'FirstChar') ?? 0
    this.blanks.set(dict, {
      codes: new Set(codes),
      width: (code) => {
        const w = this.context.lookup(widths[code - first])
        return w instanceof this.lib.PDFNumber ? w.asNumber() : 0
      },
    })
  }

  private key(name: string) {
    return this.lib.PDFName.of(name)
  }

  /** These lists are optional in later parts, and wrong lists are a common fault. */
  private tidy(descriptor: PDFDict): void {
    if (this.part === 1) return
    descriptor.delete(this.key('CharSet'))
    descriptor.delete(this.key('CIDSet'))
  }

  /** Character names by code, and whether the font says which table it starts from. */
  private encodingOf(dict: PDFDict): { base: BaseName | null; differences: Map<number, string> } {
    const { a, lib, context } = this
    const direct = a.name(dict, 'Encoding')
    if (direct !== null) return { base: isBase(direct) ? direct : null, differences: new Map() }
    const encoding = a.dict(dict, 'Encoding')
    const differences = new Map<number, string>()
    if (!encoding) return { base: null, differences }
    let code = 0
    for (const item of a.array(encoding, 'Differences')?.asArray() ?? []) {
      const v = context.lookup(item)
      if (v instanceof lib.PDFNumber) code = v.asNumber()
      else if (v instanceof lib.PDFName) differences.set(code++, v.decodeText())
    }
    const base = a.name(encoding, 'BaseEncoding')
    return { base: isBase(base) ? base : null, differences }
  }

  private async file(which: StandardFile): Promise<{ ref: PDFRef; sfnt: Sfnt | null }> {
    let known = this.files.get(which)
    if (!known) {
      const bytes = await this.load(which)
      const truetype = which.startsWith('sans')
      const stream = this.context.flateStream(bytes, truetype ? { Length1: bytes.length } : { Subtype: 'Type1C' })
      known = { ref: this.context.register(stream), sfnt: truetype ? readSfnt(bytes) : null }
      this.files.set(which, known)
    }
    return known
  }

  private async embed(dict: PDFDict, descriptor: PDFDict | null, codes: Set<number>, name: string): Promise<string | null> {
    const which = standardFile(name)
    if (!which) return name
    const { a, context } = this
    const family = which.split('-')[0] as keyof typeof METRICS
    const { ref, sfnt } = await this.file(which)
    const { base, differences } = this.encodingOf(dict)
    const table = ENCODING_NAMES[base ?? (a.name(dict, 'Subtype') === 'TrueType' ? 'WinAnsiEncoding' : 'StandardEncoding')]
    const style = (which.includes('bold') ? 1 : 0) + (which.includes('italic') ? 2 : 0)
    const signs = family === 'symbol' ? SIGNS.Symbol : family === 'dingbats' ? SIGNS.ZapfDingbats : null
    const nameOf = (code: number): string => differences.get(code) ?? (code < 32 ? '.notdef' : signs ? (signs[code - 32]?.[0] ?? '.notdef') : table[code - 32])
    const bySign = new Map(signs ?? [])
    const widthOf = (code: number): number | null => {
      const n = nameOf(code)
      if (signs) return bySign.get(n) ?? null
      if (sfnt) {
        const glyph = sfnt.glyph('3.1', NAME_TO_UNICODE.get(n) ?? 0)
        return glyph === 0 ? null : (sfnt.widths[glyph] * 1000) / sfnt.unitsPerEm
      }
      const widths = SERIF_WIDTHS.get(n)
      return !widths ? null : family === 'mono' ? 600 : widths[style]
    }

    // The page was laid out with the widths in the file. Other widths would move the text.
    const given = a.array(dict, 'Widths')
    const first = a.number(dict, 'FirstChar') ?? 0
    for (const code of codes) {
      const width = widthOf(code)
      if (width === null || nameOf(code) === '.notdef') return name
      const wanted = given ? this.context.lookup(given.asArray()[code - first]) : undefined
      if (wanted instanceof this.lib.PDFNumber && Math.abs(wanted.asNumber() - width) > 2) return name
    }

    const m = METRICS[family]
    const psName = FILE_NAMES[which]
    const from = Math.min(32, ...codes)
    const to = Math.max(126, ...codes)
    const flags = signs ? SYMBOLIC : NONSYMBOLIC + (family === 'mono' ? 1 : 0) + (family === 'serif' ? 2 : 0) + (which.includes('italic') ? 64 : 0)
    const made = context.obj({
      Type: 'FontDescriptor',
      FontName: psName,
      Flags: flags,
      FontBBox: m.box,
      ItalicAngle: which.includes('italic') ? -12 : 0,
      Ascent: m.ascent,
      Descent: m.descent,
      CapHeight: m.cap,
      StemV: which.includes('bold') ? 140 : 80,
      [sfnt ? 'FontFile2' : 'FontFile3']: ref,
    })
    void descriptor
    dict.set(this.key('Type'), this.key('Font'))
    dict.set(this.key('Subtype'), this.key(sfnt ? 'TrueType' : 'Type1'))
    dict.set(this.key('BaseFont'), this.key(psName))
    dict.set(this.key('FontDescriptor'), context.register(made))
    dict.set(this.key('FirstChar'), context.obj(from))
    dict.set(this.key('LastChar'), context.obj(to))
    dict.set(this.key('Widths'), context.obj(Array.from({ length: to - from + 1 }, (_, i) => Math.round((widthOf(from + i) ?? 0) * 100) / 100)))
    // Every drawn character is named, so no reader has to guess.
    const changes: (number | string)[] = []
    const win = ENCODING_NAMES.WinAnsiEncoding
    for (const code of [...codes].sort((x, y) => x - y)) if (signs || nameOf(code) !== win[code - 32]) changes.push(code, nameOf(code))
    dict.set(this.key('Encoding'), signs ? context.obj({ Type: 'Encoding', Differences: changes }) : changes.length > 0 ? context.obj({ Type: 'Encoding', BaseEncoding: 'WinAnsiEncoding', Differences: changes }) : this.key('WinAnsiEncoding'))
    this.added++
    return null
  }

  private trueType(dict: PDFDict, descriptor: PDFDict, codes: Set<number>, name: string): string | null {
    const { a, lib, context } = this
    const stream = a.stream(descriptor, 'FontFile2')
    const bytes = stream && unpacked(lib, stream)
    const sfnt = bytes && readSfnt(bytes)
    if (!stream || !bytes || !sfnt) return name
    const flags = a.number(descriptor, 'Flags') ?? 0
    const { base, differences } = this.encodingOf(dict)
    const has = (t: string) => sfnt.tables.has(t)
    const symbolic = () => {
      descriptor.set(this.key('Flags'), context.obj((flags | SYMBOLIC) & ~NONSYMBOLIC))
      dict.delete(this.key('Encoding'))
    }
    let glyphOf: (code: number) => number
    const bySymbol = (code: number): number => {
      if (has('3.0')) return sfnt.glyph('3.0', 0xf000 + code) || sfnt.glyph('3.0', code) || sfnt.glyph('3.0', 0xf100 + code)
      return sfnt.glyph('1.0', code)
    }
    if ((base === 'WinAnsiEncoding' || base === 'MacRomanEncoding') && (has('3.1') || (has('1.0') && !has('3.0') && differences.size === 0))) {
      const names = ENCODING_NAMES[base]
      const mac = ENCODING_NAMES.MacRomanEncoding
      glyphOf = (code) => {
        const n = differences.get(code) ?? (code < 32 ? '.notdef' : names[code - 32])
        if (has('3.1')) {
          const g = sfnt.glyph('3.1', NAME_TO_UNICODE.get(n) ?? 0)
          if (g !== 0) return g
        }
        const at = mac.indexOf(n)
        return at < 0 ? 0 : sfnt.glyph('1.0', at + 32)
      }
      if ([...differences.values()].some((n) => !NAME_TO_UNICODE.has(n) && n !== '.notdef')) return name
      descriptor.set(this.key('Flags'), context.obj((flags | NONSYMBOLIC) & ~SYMBOLIC))
    } else {
      if (!has('3.0') && !(has('1.0') && sfnt.tables.size === 1)) return name
      if (differences.size > 0) return name
      glyphOf = bySymbol
      symbolic()
    }

    const widths = a.array(dict, 'Widths')?.asArray() ?? []
    const first = a.number(dict, 'FirstChar') ?? 0
    const wrong = new Map<number, number>()
    const blank = [...codes].filter((code) => (code === 32 || code === 160) && glyphOf(code) === 0)
    this.leaveOut(dict, blank)
    for (const code of codes) {
      if (blank.includes(code)) continue
      const glyph = glyphOf(code)
      if (glyph === 0 && this.part !== 1) return name
      const w = context.lookup(widths[code - first])
      if (!(w instanceof lib.PDFNumber)) return name
      this.compare(sfnt, glyph, w.asNumber(), wrong)
    }
    return this.correct(stream, descriptor, bytes, wrong) ? null : name
  }

  private compare(sfnt: Sfnt, glyph: number, wanted: number, wrong: Map<number, number>): void {
    if (glyph < sfnt.glyphs && Math.abs((sfnt.widths[glyph] * 1000) / sfnt.unitsPerEm - wanted) > 0.9) wrong.set(glyph, Math.round((wanted * sfnt.unitsPerEm) / 1000))
  }

  /** The PDF places letters by its own widths. The font data gets the same, so nothing moves. */
  private correct(_stream: unknown, descriptor: PDFDict, bytes: Uint8Array, wrong: Map<number, number>): boolean {
    if (wrong.size === 0) return true
    const fixed = withWidths(bytes, wrong)
    if (!fixed) return false
    descriptor.set(this.key('FontFile2'), this.context.register(this.context.flateStream(fixed, { Length1: fixed.length })))
    return true
  }

  private composite(dict: PDFDict, codes: Set<number>): string | null {
    const { a, lib, context } = this
    const name = a.name(dict, 'BaseFont') ?? ''
    const child = context.lookup(a.array(dict, 'DescendantFonts')?.asArray()[0])
    const descriptor = child instanceof lib.PDFDict ? a.dict(child, 'FontDescriptor') : null
    if (!(child instanceof lib.PDFDict) || !descriptor) return name
    const truetype = a.stream(descriptor, 'FontFile2')
    const other = a.stream(descriptor, 'FontFile3')
    if (!truetype && !other && !a.stream(descriptor, 'FontFile')) return name
    if (this.part === 1 && (!a.stream(descriptor, 'CIDSet') || (other && a.name(other.dict, 'Subtype') === 'OpenType'))) return name
    const encoding = a.name(dict, 'Encoding')
    if (encoding !== null && !PREDEFINED.test(encoding)) return name
    this.tidy(descriptor)
    if (a.name(child, 'Subtype') !== 'CIDFontType2' || !truetype) return null
    if (!a.get(child, 'CIDToGIDMap')) child.set(this.key('CIDToGIDMap'), this.key('Identity'))
    if (encoding !== 'Identity-H' && encoding !== 'Identity-V') return null
    const bytes = unpacked(lib, truetype)
    const sfnt = bytes && readSfnt(bytes)
    if (!bytes || !sfnt) return name
    const map = a.stream(child, 'CIDToGIDMap')
    const gids = map && unpacked(lib, map)
    const widths = this.cidWidths(child)
    const usual = a.number(child, 'DW') ?? 1000
    const wrong = new Map<number, number>()
    for (const cid of codes) {
      const glyph = gids ? ((gids[cid * 2] ?? 0) << 8) | (gids[cid * 2 + 1] ?? 0) : cid
      if (glyph === 0 && this.part !== 1) return name
      this.compare(sfnt, glyph, widths.get(cid) ?? usual, wrong)
    }
    return this.correct(truetype, descriptor, bytes, wrong) ? null : name
  }

  private cidWidths(font: PDFDict): Map<number, number> {
    const { a, lib, context } = this
    const out = new Map<number, number>()
    const list = (a.array(font, 'W')?.asArray() ?? []).map((v) => context.lookup(v))
    const num = (v: unknown): number => (v instanceof lib.PDFNumber ? v.asNumber() : 0)
    for (let i = 0; i + 1 < list.length; ) {
      const start = num(list[i])
      const next = list[i + 1]
      if (next instanceof lib.PDFArray) {
        next.asArray().forEach((w, k) => out.set(start + k, num(context.lookup(w))))
        i += 2
      } else {
        for (let c = start; c <= Math.min(num(next), start + 65535); c++) out.set(c, num(list[i + 2]))
        i += 3
      }
    }
    return out
  }
}
