/**
 * Makes a PDF/A file: a PDF that has all it needs inside and nothing that can change how it looks
 * later (ISO 19005, conformance level B). Whatever can be corrected keeps its text and its lines.
 * A page that cannot be corrected becomes a picture with the text behind it.
 */
import { access, dictionaries, pageContent, sweep, unpacked, type Access, type PDFDict, type PDFDocument, type PdfLib, type PDFRef } from '../objects'
import { problems } from '../problems'
import { FontFixer, type LoadFont, type Part } from './fonts'
import { cmykProfile, grayProfile, srgbProfile, validProfile } from './icc'
import { Scanner, type PageScan, type Reason } from './scan'
import { withGaps } from './space'

export type { Part } from './fonts'

export interface PagePicture {
  jpeg: Uint8Array
  /** Text of the page with its place: points from the bottom left corner of the shown page. */
  text: { text: string; x: number; y: number; width: number; size: number; angle: number }[]
  /** Size of the shown page in points. */
  width: number
  height: number
}

export interface ArchiveOptions {
  part: Part
  loadFont: LoadFont
  /** Draws a page of the original file. `index` starts at 0. */
  picture: (index: number) => Promise<PagePicture>
  onProgress?: (fraction: number) => void
  signal?: AbortSignal
}

export interface ArchiveResult {
  bytes: Uint8Array
  pages: number
  /** Pages that became pictures, with the reason. */
  pictures: { page: number; reason: Reason | 'font'; font?: string }[]
  /** Standard fonts whose data was added. */
  fonts: number
  removed: { scripts: number; attachments: number; media: number; signatures: number }
}

const ACTIONS = new Set(['GoTo', 'GoToR', 'GoToE', 'Thread', 'URI', 'Named', 'SubmitForm'])
const NAMED = new Set(['NextPage', 'PrevPage', 'FirstPage', 'LastPage'])
const ANNOTATIONS_1 = new Set(['Text', 'Link', 'FreeText', 'Line', 'Square', 'Circle', 'Highlight', 'Underline', 'Squiggly', 'StrikeOut', 'Stamp', 'Ink', 'Popup', 'Widget', 'PrinterMark', 'TrapNet'])
const ANNOTATIONS_2 = new Set([...ANNOTATIONS_1, 'Polygon', 'PolyLine', 'Caret', 'FileAttachment', 'Watermark', 'Redact'])
const INTENTS = new Set(['RelativeColorimetric', 'AbsoluteColorimetric', 'Perceptual', 'Saturation'])

const xml = (s: string): string => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] ?? c).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')

export async function toArchive(lib: PdfLib, source: Uint8Array, options: ArchiveOptions): Promise<ArchiveResult> {
  let doc: PDFDocument
  try {
    doc = await lib.PDFDocument.load(source, { updateMetadata: false })
  } catch (err) {
    // The error classes of pdf-lib do not work with instanceof.
    if (err instanceof Error && /is encrypted/.test(err.message)) throw problems.archiveLocked()
    throw problems.archiveUnreadable()
  }
  const job = new Job(lib, doc, options)
  return job.run()
}

class Job {
  private readonly lib: PdfLib
  private readonly doc: PDFDocument
  private readonly o: ArchiveOptions
  private readonly a: Access
  private readonly removed = { scripts: 0, attachments: 0, media: 0, signatures: 0 }
  private hiddenText: PDFRef | null = null
  private cmyk: PDFRef | null = null

  constructor(lib: PdfLib, doc: PDFDocument, options: ArchiveOptions) {
    this.lib = lib
    this.doc = doc
    this.o = options
    this.a = access(lib, doc.context)
  }

  private key(name: string) {
    return this.lib.PDFName.of(name)
  }

  async run(): Promise<ArchiveResult> {
    const { doc, lib, o } = this
    const count = doc.getPageCount()
    if (count === 0) throw problems.noPages()
    this.catalog()
    // Writes the fonts of new field pictures, so the scan finds them.
    await doc.flush()
    const early = new Map<number, Reason>()
    for (let i = 0; i < count; i++) {
      const reason = this.annotations(i)
      if (reason) early.set(i, reason)
    }
    this.objects()

    const scanner = new Scanner(lib, doc, o.part)
    const scans: PageScan[] = []
    const layers = o.part === 1 && doc.catalog.has(this.key('OCProperties'))
    for (let i = 0; i < count; i++) {
      const scan = scanner.page(i)
      const first = early.get(i)
      if (first) scan.reasons.add(first)
      if (layers) scan.reasons.add('layers')
      scans.push(scan)
      o.onProgress?.((0.3 * (i + 1)) / count)
      if (i % 20 === 19) await pause(o.signal)
    }

    // A font can be on many pages, so it is corrected for all the characters that they need.
    const uses = new Map<PDFDict, Set<number>>()
    for (const scan of scans) if (scan.reasons.size === 0) for (const [dict, use] of scan.fonts) {
      const codes = uses.get(dict) ?? new Set()
      for (const c of use.codes) codes.add(c)
      uses.set(dict, codes)
    }
    const fixer = new FontFixer(lib, doc, o.part, o.loadFont)
    const bad = new Map<PDFDict, string>()
    for (const [dict, codes] of uses) {
      const problem = await fixer.fix({ dict, codes })
      if (problem !== null) bad.set(dict, problem)
    }

    const pictures: ArchiveResult['pictures'] = []
    for (const [i, scan] of scans.entries()) {
      const font = [...scan.fonts.keys()].find((f) => bad.has(f))
      const [reason] = scan.reasons
      if (reason || font) {
        await this.replace(i, await o.picture(i))
        pictures.push(reason || !font ? { page: i + 1, reason } : { page: i + 1, reason: 'font', font: (bad.get(font) ?? '').replace(/^[A-Z]{6}\+/, '') })
        await pause(o.signal)
      } else {
        if (scan.cmyk) for (const r of scan.resources) this.inkColors(r)
        if ([...scan.fonts.keys()].some((f) => fixer.blanks.has(f))) this.gaps(i, scan, fixer)
      }
      o.onProgress?.(0.3 + (0.6 * (i + 1)) / count)
    }
    if (o.part === 1) doc.catalog.delete(this.key('OCProperties'))

    this.finish()
    sweep(lib, doc.context)
    const bytes = await doc.save({ useObjectStreams: o.part !== 1, updateFieldAppearances: false, addDefaultPage: false })
    o.onProgress?.(1)
    return { bytes, pages: count, pictures, fonts: fixer.added, removed: this.removed }
  }

  /** Scripts, attached files and settings of the document. */
  private catalog(): void {
    const { doc, a, lib } = this
    const { catalog, context } = doc
    for (const name of ['AA', 'Perms', 'Requirements', 'Extensions', 'Version', 'NeedsRendering', 'Legal', 'Collection']) catalog.delete(this.key(name))
    const open = a.dict(catalog, 'OpenAction')
    if (open && a.name(open, 'S') === 'JavaScript') this.removed.scripts++
    if (open && !this.allowed(open)) catalog.delete(this.key('OpenAction'))
    const names = a.dict(catalog, 'Names')
    if (names) {
      if (names.has(this.key('JavaScript'))) this.removed.scripts++
      names.delete(this.key('JavaScript'))
      for (const extra of ['AlternatePresentations', 'Renditions']) names.delete(this.key(extra))
      if (names.has(this.key('EmbeddedFiles'))) {
        if (this.o.part === 3) this.attachments()
        else {
          names.delete(this.key('EmbeddedFiles'))
          catalog.delete(this.key('AF'))
          this.removed.attachments++
        }
      }
    }
    const form = a.dict(catalog, 'AcroForm')
    if (form) {
      if (a.bool(form, 'NeedAppearances') || form.has(this.key('XFA'))) {
        form.delete(this.key('XFA'))
        try {
          doc.getForm().updateFieldAppearances()
        } catch {
          // Fields without a picture are found with the annotations, and their page becomes a picture.
        }
      }
      form.delete(this.key('NeedAppearances'))
      form.delete(this.key('SigFlags'))
    }
    const layers = a.dict(catalog, 'OCProperties')
    if (layers) {
      const all = [a.dict(layers, 'D'), ...(a.array(layers, 'Configs')?.asArray() ?? []).map((c) => context.lookup(c))]
      all.forEach((c, i) => {
        if (!(c instanceof lib.PDFDict)) return
        c.delete(this.key('AS'))
        c.delete(this.key('Order'))
        c.set(this.key('Name'), lib.PDFString.of(`Layers ${i + 1}`))
      })
    }
  }

  /** PDF/A-3 may carry files of any kind, when it says how they belong to the document. */
  private attachments(): void {
    const { a, doc, lib } = this
    const specs: PDFRef[] = []
    for (const [ref, o] of doc.context.enumerateIndirectObjects()) {
      if (!(o instanceof lib.PDFDict) || !o.has(this.key('EF'))) continue
      specs.push(ref)
      if (!o.has(this.key('AFRelationship'))) o.set(this.key('AFRelationship'), this.key('Unspecified'))
      const name = a.get(o, 'UF') ?? a.get(o, 'F')
      if (name) {
        o.set(this.key('F'), name)
        o.set(this.key('UF'), name)
      }
      const file = a.stream(a.dict(o, 'EF') ?? doc.context.obj({}), 'F')
      if (file && !a.name(file.dict, 'Subtype')) file.dict.set(this.key('Subtype'), this.key('application/octet-stream'))
      if (file && !a.dict(file.dict, 'Params')) file.dict.set(this.key('Params'), doc.context.obj({ ModDate: lib.PDFString.fromDate(new Date()) }))
    }
    if (specs.length > 0) doc.catalog.set(this.key('AF'), doc.context.obj(specs))
  }

  private allowed(action: PDFDict): boolean {
    const kind = this.a.name(action, 'S') ?? 'GoTo'
    return ACTIONS.has(kind) && (kind !== 'Named' || NAMED.has(this.a.name(action, 'N') ?? ''))
  }

  /** Cleans the notes, links and fields of a page. Gives a reason when one has no stored look. */
  private annotations(index: number): Reason | null {
    const { a, doc, lib, o } = this
    const { node } = doc.getPage(index)
    node.delete(this.key('AA'))
    node.delete(this.key('PresSteps'))
    if (o.part === 1) node.delete(this.key('Group'))
    const list = node.Annots()
    if (!list) return null
    let reason: Reason | null = null
    const kept: PDFRef[] = []
    for (const item of list.asArray()) {
      const dict = doc.context.lookup(item)
      if (!(dict instanceof lib.PDFDict)) continue
      const kind = a.name(dict, 'Subtype') ?? ''
      const flags = a.number(dict, 'F') ?? 0
      const hidden = (flags & (1 | 2 | 32)) !== 0 && kind !== 'Popup'
      if (!(o.part === 1 ? ANNOTATIONS_1 : ANNOTATIONS_2).has(kind) || (kind === 'FileAttachment' && o.part !== 3)) {
        if (kind === 'FileAttachment') this.removed.attachments++
        else if (kind !== '') this.removed.media++
        continue
      }
      if (hidden) {
        if (kind !== 'Widget') continue
        // A hidden field stays in the form, but the page does not show it.
        continue
      }
      const action = a.dict(dict, 'A')
      if (action && !this.allowed(action)) {
        if (a.name(action, 'S') === 'JavaScript') this.removed.scripts++
        dict.delete(this.key('A'))
      }
      if (a.dict(dict, 'AA')) this.removed.scripts++
      dict.delete(this.key('AA'))
      if (kind !== 'Popup') dict.set(this.key('F'), doc.context.obj((flags | 4) & ~(1 | 2 | 32 | 256)))
      if (o.part === 1) dict.delete(this.key('CA'))
      if (a.name(dict, 'FT') === 'Sig' && dict.has(this.key('V'))) {
        dict.delete(this.key('V'))
        this.removed.signatures++
      }
      const looks = a.dict(dict, 'AP')
      looks?.delete(this.key('D'))
      looks?.delete(this.key('R'))
      if (o.part !== 1 && a.name(dict, 'FT') === 'Btn' && looks) {
        // A button has a list of looks, also when there is only one.
        const only = looks.get(this.key('N'))
        if (only && a.stream(looks, 'N')) {
          looks.set(this.key('N'), doc.context.obj({ Off: only }))
          dict.set(this.key('AS'), this.key('Off'))
        }
      }
      const rect = a.array(dict, 'Rect')?.asArray().map((v) => doc.context.lookup(v)) ?? []
      const side = (k: number): number => {
        const v = rect[k]
        return v instanceof lib.PDFNumber ? v.asNumber() : 0
      }
      const empty = side(0) === side(2) && side(1) === side(3)
      if (kind !== 'Popup' && kind !== 'Link' && !empty && !(looks && a.get(looks, 'N'))) {
        if (kind === 'Widget' && !this.valueOf(dict)) {
          const look = doc.context.register(this.emptyLook(side(2) - side(0), side(3) - side(1)))
          const button = o.part !== 1 && a.name(dict, 'FT') === 'Btn'
          dict.set(this.key('AP'), doc.context.obj({ N: button ? { Off: look } : look }))
          if (button) dict.set(this.key('AS'), this.key('Off'))
        } else reason = 'annotation'
      }
      // A button with several looks needs the name of the one that shows.
      if (kind === 'Widget' && looks && !a.stream(looks, 'N') && a.dict(looks, 'N') && !dict.has(this.key('AS'))) dict.set(this.key('AS'), this.key('Off'))
      kept.push(item instanceof lib.PDFRef ? item : doc.context.register(dict))
    }
    node.set(this.key('Annots'), doc.context.obj(kept))
    return reason
  }

  private valueOf(dict: PDFDict): boolean {
    return dict.has(this.key('V')) || Boolean(this.a.dict(dict, 'Parent')?.has(this.key('V')))
  }

  private emptyLook(width: number, height: number) {
    return this.doc.context.stream('', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, Math.abs(width), Math.abs(height)] })
  }

  /** Settings that the standard does not allow, wherever they are. */
  private objects(): void {
    const { a, doc, lib, o } = this
    const { context, catalog } = doc
    const replaced = new Map<number, PDFRef>()
    const profileFor = (parts: number): PDFRef => {
      let ref = replaced.get(parts)
      if (!ref) {
        ref = context.register(context.flateStream(parts === 1 ? grayProfile() : parts === 4 ? cmykProfile() : srgbProfile(), { N: parts }))
        replaced.set(parts, ref)
      }
      return ref
    }
    for (const [ref, object] of context.enumerateIndirectObjects()) {
      if (!(object instanceof lib.PDFRawStream) || !String(a.get(object.dict, 'Filter') ?? '').includes('LZWDecode')) continue
      const bytes = unpacked(lib, object)
      if (!bytes) continue
      object.dict.delete(this.key('Filter'))
      object.dict.delete(this.key('DecodeParms'))
      const fresh = context.flateStream(bytes)
      for (const [k, v] of object.dict.entries()) if (!fresh.dict.has(k)) fresh.dict.set(k, v)
      context.assign(ref, fresh)
    }
    for (const { dict, stream } of [...dictionaries(lib, context)]) {
      if (dict !== catalog) dict.delete(this.key('Metadata'))
      const type = a.name(dict, 'Type')
      const kind = a.name(dict, 'Subtype')
      if (stream) {
        for (const name of ['FFilter', 'FDecodeParms']) dict.delete(this.key(name))
        if (type !== 'EmbeddedFile') dict.delete(this.key('F'))
        if (kind === 'Image' || kind === 'Form') {
          for (const name of ['OPI', 'Alternates', 'PS', 'Subtype2', 'Ref']) dict.delete(this.key(name))
          if (a.bool(dict, 'Interpolate')) dict.set(this.key('Interpolate'), lib.PDFBool.False)
          if (o.part === 1 && kind === 'Form') dict.delete(this.key('Group'))
        }
        const parts = a.number(dict, 'N')
        if (parts !== null && !type && !kind && (parts === 1 || parts === 3 || parts === 4) && !dict.has(this.key('FunctionType'))) {
          const bytes = unpacked(lib, stream)
          if (bytes && String.fromCharCode(...bytes.subarray(36, 40)) === 'acsp' && !validProfile(bytes, parts, o.part === 1 ? 2 : 4)) {
            const at = context.getObjectRef(stream)
            const other = context.lookup(profileFor(parts))
            if (at && other) context.assign(at, other)
          }
        }
      }
      if (type === 'ExtGState' || dict.has(this.key('TR')) || dict.has(this.key('TR2'))) {
        for (const name of ['TR', 'TR2', 'HTP', 'HTO', 'HT', 'BG', 'UCR']) dict.delete(this.key(name))
        if (a.number(dict, 'OPM') === 1) dict.set(this.key('OPM'), context.obj(0))
      }
      for (const name of ['RI', 'Intent']) {
        const intent = a.name(dict, name)
        if (intent !== null && !INTENTS.has(intent) && (type === 'ExtGState' || kind === 'Image')) dict.delete(this.key(name))
      }
      if (a.name(dict, 'S') === 'Transparency' && a.name(dict, 'CS') === 'DeviceCMYK') dict.set(this.key('CS'), this.inkSpace())
      if (a.name(dict, 'FT') && dict.has(this.key('AA'))) dict.delete(this.key('AA'))
      const next = a.dict(dict, 'Next')
      if (next && dict.has(this.key('S')) && !this.allowed(next)) dict.delete(this.key('Next'))
    }
    // Bookmarks can start scripts too.
    for (const { dict } of dictionaries(lib, context)) {
      const action = dict.has(this.key('Title')) ? a.dict(dict, 'A') : null
      if (action && !this.allowed(action)) dict.delete(this.key('A'))
    }
  }

  private inkSpace() {
    this.cmyk ??= this.doc.context.register(this.doc.context.flateStream(cmykProfile(), { N: 4 }))
    return this.doc.context.obj(['ICCBased', this.cmyk])
  }

  /** Says how the printing inks look, for each list of resources that a page with inks uses. */
  private inkColors(resources: PDFDict): void {
    let spaces = this.a.dict(resources, 'ColorSpace')
    if (!spaces) {
      spaces = this.doc.context.obj({})
      resources.set(this.key('ColorSpace'), spaces)
    }
    if (!spaces.has(this.key('DefaultCMYK'))) spaces.set(this.key('DefaultCMYK'), this.inkSpace())
  }

  /** Writes gaps in place of spaces that the font does not have. */
  private gaps(index: number, scan: PageScan, fixer: FontFixer): void {
    const { a, doc, lib } = this
    const { context } = doc
    for (const { stream, resources } of scan.contents) {
      const fonts = resources && a.dict(resources, 'Font')
      const source = stream ? unpacked(lib, stream) : pageContent(lib, doc, index)
      if (!fonts || !source) continue
      const bytes = withGaps(source, (name) => {
        const font = a.dict(fonts, name)
        return (font && fixer.blanks.get(font)) ?? null
      })
      if (!bytes) continue
      const fresh = context.flateStream(bytes)
      if (!stream) {
        doc.getPage(index).node.set(this.key('Contents'), context.register(fresh))
        continue
      }
      const ref = context.getObjectRef(stream)
      if (!ref) continue
      for (const [k, v] of stream.dict.entries()) if (!fresh.dict.has(k) && k !== this.key('DecodeParms')) fresh.dict.set(k, v)
      context.assign(ref, fresh)
    }
  }

  /** Puts a picture and invisible text in place of the content of a page. */
  private async replace(index: number, picture: PagePicture): Promise<void> {
    const { doc, lib, a } = this
    const { context } = doc
    const { node } = doc.getPage(index)
    const box = node.CropBox() ?? node.MediaBox()
    const corner = box.asArray().slice(0, 2).map((v) => context.lookup(v))
    const moved = corner.some((v) => v instanceof lib.PDFNumber && Math.abs(v.asNumber()) > 0.5) || (node.Rotate()?.asNumber() ?? 0) % 360 !== 0
    const image = await doc.embedJpg(picture.jpeg)
    await image.embed()
    const ops = [`q ${picture.width.toFixed(3)} 0 0 ${picture.height.toFixed(3)} 0 0 cm /Page Do Q`]
    for (const t of picture.text) {
      const codes = Array.from({ length: t.text.length }, (_, i) => t.text.charCodeAt(i).toString(16).padStart(4, '0')).join('')
      if (!codes || !(t.size > 0)) continue
      const natural = (t.text.length * t.size) / 2
      const cos = Math.cos(t.angle)
      const sin = Math.sin(t.angle)
      ops.push(`BT 3 Tr /Text ${t.size.toFixed(2)} Tf ${((t.width / natural) * 100 || 100).toFixed(2)} Tz ${[cos, sin, -sin, cos, t.x, t.y].map((v) => v.toFixed(3)).join(' ')} Tm <${codes}> Tj ET`)
    }
    node.set(this.key('Contents'), context.register(context.flateStream(ops.join('\n'))))
    node.set(this.key('Resources'), context.obj({ XObject: { Page: image.ref }, Font: { Text: this.textFont() } }))
    node.set(this.key('MediaBox'), context.obj([0, 0, picture.width, picture.height]))
    for (const name of ['CropBox', 'BleedBox', 'TrimBox', 'ArtBox', 'Rotate', 'Group', 'UserUnit', 'Thumb', 'B', 'SeparationInfo']) node.delete(this.key(name))
    node.set(this.key('Rotate'), context.obj(0))
    // Notes and fields are in the picture now. Links stay, unless the page was turned or cut.
    const rest = node.Annots()?.asArray() ?? []
    const links = moved ? [] : rest.filter((r) => {
      const d = context.lookup(r)
      return d instanceof lib.PDFDict && a.name(d, 'Subtype') === 'Link'
    })
    node.set(this.key('Annots'), context.obj(links as PDFRef[]))
  }

  /** A font without shapes, for text that is only there to be searched and copied. */
  private textFont(): PDFRef {
    if (this.hiddenText) return this.hiddenText
    const { context } = this.doc
    const ranges = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0')).filter((h) => h < 'd8' || h > 'df')
    const map = ['/CIDInit /ProcSet findresource begin 12 dict begin begincmap', '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def', '/CMapName /Adobe-Identity-UCS def /CMapType 2 def', '1 begincodespacerange <0000> <FFFF> endcodespacerange']
    for (let i = 0; i < ranges.length; i += 100) {
      const part = ranges.slice(i, i + 100)
      map.push(`${part.length} beginbfrange`, ...part.map((h) => `<${h}00> <${h}ff> <${h}00>`), 'endbfrange')
    }
    map.push('endcmap CMapName currentdict /CMap defineresource pop end end')
    const descriptor = context.obj({ Type: 'FontDescriptor', FontName: 'HiddenText', Flags: 4, FontBBox: [0, -200, 500, 800], ItalicAngle: 0, Ascent: 800, Descent: -200, CapHeight: 700, StemV: 80 })
    const child = context.obj({ Type: 'Font', Subtype: 'CIDFontType2', BaseFont: 'HiddenText', CIDToGIDMap: 'Identity', DW: 500, FontDescriptor: context.register(descriptor) })
    child.set(this.key('CIDSystemInfo'), context.obj({ Registry: this.lib.PDFString.of('Adobe'), Ordering: this.lib.PDFString.of('Identity'), Supplement: 0 }))
    this.hiddenText = context.register(context.obj({ Type: 'Font', Subtype: 'Type0', BaseFont: 'HiddenText', Encoding: 'Identity-H', DescendantFonts: [context.register(child)], ToUnicode: context.register(context.flateStream(map.join('\n'))) }))
    return this.hiddenText
  }

  /** Color meaning, description of the file and its number. */
  private finish(): void {
    const { doc, lib, o } = this
    const { context, catalog } = doc
    const profile = context.register(context.flateStream(srgbProfile(), { N: 3 }))
    const intent = context.obj({ Type: 'OutputIntent', S: 'GTS_PDFA1', DestOutputProfile: profile })
    intent.set(this.key('OutputConditionIdentifier'), lib.PDFString.of('sRGB'))
    intent.set(this.key('Info'), lib.PDFString.of('sRGB IEC61966-2.1'))
    catalog.set(this.key('OutputIntents'), context.obj([context.register(intent)]))

    const read = (f: () => string | undefined): string => {
      try {
        return (f() ?? '').replace(/[\s\0]+/g, ' ').trim()
      } catch {
        return ''
      }
    }
    const now = new Date()
    now.setMilliseconds(0)
    const made = (() => {
      try {
        const d = doc.getCreationDate()
        return d && Number.isFinite(d.getTime()) && d <= now ? d : now
      } catch {
        return now
      }
    })()
    made.setMilliseconds(0)
    const title = read(() => doc.getTitle())
    const author = read(() => doc.getAuthor())
    const subject = read(() => doc.getSubject())
    const keywords = read(() => doc.getKeywords())
    const creator = read(() => doc.getCreator())
    context.trailerInfo.Info = context.register(context.obj({}))
    const info = context.lookup(context.trailerInfo.Info) as PDFDict
    const put = (name: string, value: string) => value && info.set(this.key(name), lib.PDFHexString.fromText(value))
    put('Title', title)
    put('Author', author)
    put('Subject', subject)
    put('Keywords', keywords)
    put('Creator', creator)
    put('Producer', 'onthisdevice.com')
    info.set(this.key('CreationDate'), lib.PDFString.fromDate(made))
    info.set(this.key('ModDate'), lib.PDFString.fromDate(now))
    const iso = (d: Date) => d.toISOString().replace(/\.\d+Z$/, 'Z')
    const alt = (tag: string, value: string) => (value ? `<dc:${tag}><rdf:Alt><rdf:li xml:lang="x-default">${xml(value)}</rdf:li></rdf:Alt></dc:${tag}>` : '')
    const packet = `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
<pdfaid:part>${o.part}</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>
${alt('title', title)}${alt('description', subject)}${author ? `<dc:creator><rdf:Seq><rdf:li>${xml(author)}</rdf:li></rdf:Seq></dc:creator>` : ''}
<xmp:CreateDate>${iso(made)}</xmp:CreateDate><xmp:ModifyDate>${iso(now)}</xmp:ModifyDate>${creator ? `<xmp:CreatorTool>${xml(creator)}</xmp:CreatorTool>` : ''}
<pdf:Producer>onthisdevice.com</pdf:Producer>${keywords ? `<pdf:Keywords>${xml(keywords)}</pdf:Keywords>` : ''}
</rdf:Description></rdf:RDF></x:xmpmeta>
${' '.repeat(200)}
<?xpacket end="w"?>`
    catalog.set(this.key('Metadata'), context.register(context.stream(new TextEncoder().encode(packet), { Type: 'Metadata', Subtype: 'XML' })))

    const id = lib.PDFHexString.of(Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''))
    context.trailerInfo.ID = context.obj([id, id] as unknown as Parameters<typeof context.obj>[0])
    context.header = lib.PDFHeader.forVersion(1, o.part === 1 ? 4 : 7)
  }
}

/** Lets the page draw its progress. */
async function pause(signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted()
  await new Promise((resolve) => setTimeout(resolve, 0))
}
