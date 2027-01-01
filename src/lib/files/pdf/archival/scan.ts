/** Follows the drawing commands of a page through all its parts and notes what an archive PDF cares about. */
import { access, pageContent, unpacked, type Access, type PDFDict, type PDFDocument, type PdfLib, type PDFStream } from '../objects'
import { bytesOf, commands, nameOf, type Token } from './content'
import type { FontUse, Part } from './fonts'

/** Why a page cannot stay as it is. */
export type Reason = 'transparency' | 'picture' | 'layers' | 'annotation' | 'color' | 'content'

export interface PageScan {
  reasons: Set<Reason>
  fonts: Map<PDFDict, FontUse>
  /** The page has colors for four printing inks. */
  cmyk: boolean
  /** Resource lists that were in use. */
  resources: Set<PDFDict>
  /** The command streams of the page, each with its resources. null is the page itself. */
  contents: { stream: PDFStream | null; resources: PDFDict | null }[]
}

/** The largest number that PDF/A-1 allows in a command. */
const LARGEST = 32767
const PROCESS = new Set(['Cyan', 'Magenta', 'Yellow', 'Black', 'None', 'All'])

export class Scanner {
  private readonly lib: PdfLib
  private readonly doc: PDFDocument
  private readonly a: Access
  private readonly part: Part

  constructor(lib: PdfLib, doc: PDFDocument, part: Part) {
    this.lib = lib
    this.doc = doc
    this.a = access(lib, doc.context)
    this.part = part
  }

  page(index: number): PageScan {
    const out: PageScan = { reasons: new Set(), fonts: new Map(), cmyk: false, resources: new Set(), contents: [] }
    const { node } = this.doc.getPage(index)
    const seen = new Set<unknown>()
    out.contents.push({ stream: null, resources: node.Resources() ?? null })
    this.content(pageContent(this.lib, this.doc, index), node.Resources() ?? null, out, seen, 0)
    for (const ref of node.Annots()?.asArray() ?? []) {
      const annotation = this.doc.context.lookup(ref)
      if (!(annotation instanceof this.lib.PDFDict)) continue
      const looks = this.a.get(this.a.dict(annotation, 'AP') ?? this.doc.context.obj({}), 'N')
      const forms = looks instanceof this.lib.PDFStream ? [looks] : looks instanceof this.lib.PDFDict ? looks.values().map((v) => this.doc.context.lookup(v)) : []
      for (const form of forms) if (form instanceof this.lib.PDFStream) this.form(form, null, out, seen, 0)
    }
    return out
  }

  private form(stream: PDFStream, outer: PDFDict | null, out: PageScan, seen: Set<unknown>, depth: number): void {
    if (seen.has(stream) || depth > 20) return
    seen.add(stream)
    const bytes = unpacked(this.lib, stream)
    if (!bytes) {
      out.reasons.add('content')
      return
    }
    const resources = this.a.dict(stream.dict, 'Resources') ?? outer
    out.contents.push({ stream, resources })
    this.content(bytes, resources, out, seen, depth + 1)
  }

  private colorSpace(value: unknown, out: PageScan, depth = 0): void {
    const { lib, a, doc } = this
    const v = doc.context.lookup(value as Parameters<typeof doc.context.lookup>[0])
    if (v instanceof lib.PDFName) {
      if (v.decodeText() === 'DeviceCMYK') out.cmyk = true
      return
    }
    if (!(v instanceof lib.PDFArray) || depth > 6) return
    const items = v.asArray()
    const kind = doc.context.lookup(items[0])
    const name = kind instanceof lib.PDFName ? kind.decodeText() : ''
    if (name === 'DeviceCMYK') out.cmyk = true
    else if (name === 'Indexed' || name === 'Pattern') this.colorSpace(items[1], out, depth + 1)
    else if (name === 'Separation') this.colorSpace(items[2], out, depth + 1)
    else if (name === 'DeviceN') {
      this.colorSpace(items[2], out, depth + 1)
      const inks = doc.context.lookup(items[1])
      const attributes = doc.context.lookup(items[4])
      const known = attributes instanceof lib.PDFDict ? a.dict(attributes, 'Colorants') : null
      if (this.part !== 1 && inks instanceof lib.PDFArray) {
        for (const ink of inks.asArray()) {
          const n = doc.context.lookup(ink)
          if (n instanceof lib.PDFName && !PROCESS.has(n.decodeText()) && !known?.has(n)) out.reasons.add('color')
        }
      }
    }
  }

  private image(dict: PDFDict, out: PageScan): void {
    const { a } = this
    this.colorSpace(dict.get(this.lib.PDFName.of('ColorSpace')), out)
    const filters = String(a.get(dict, 'Filter') ?? '')
    if (filters.includes('JPXDecode') && this.part === 1) out.reasons.add('picture')
    if (this.part === 1 && (a.stream(dict, 'SMask') || (a.number(dict, 'SMaskInData') ?? 0) > 0)) out.reasons.add('transparency')
    const mask = a.stream(dict, 'SMask')
    if (mask && mask.dict !== dict) this.image(mask.dict, out)
  }

  private state(dict: PDFDict, out: PageScan, seen: Set<unknown>, resources: PDFDict | null, depth: number): void {
    const { a, lib } = this
    const alpha = Math.min(a.number(dict, 'ca') ?? 1, a.number(dict, 'CA') ?? 1)
    const mask = a.get(dict, 'SMask')
    const blend = a.get(dict, 'BM')
    const mode = blend instanceof lib.PDFName ? blend.decodeText() : blend instanceof lib.PDFArray ? 'list' : 'Normal'
    if (this.part === 1 && (alpha < 1 || (mask instanceof lib.PDFDict) || (mode !== 'Normal' && mode !== 'Compatible'))) out.reasons.add('transparency')
    if (mask instanceof lib.PDFDict) {
      const group = a.stream(mask, 'G')
      if (group) this.form(group, resources, out, seen, depth)
    }
  }

  private content(bytes: Uint8Array, resources: PDFDict | null, out: PageScan, seen: Set<unknown>, depth: number): void {
    const { a, lib, doc } = this
    if (resources) out.resources.add(resources)
    const entry = (group: string, name: string | null) => {
      const list = resources && name !== null ? a.dict(resources, group) : null
      return list && name !== null ? doc.context.lookup(list.get(lib.PDFName.of(name))) : undefined
    }
    let font: PDFDict | null = null
    let wide = false
    let mode = 0
    const stack: { font: PDFDict | null; wide: boolean; mode: number }[] = []
    const setFont = (value: unknown) => {
      font = value instanceof lib.PDFDict ? value : null
      wide = font !== null && a.name(font, 'Subtype') === 'Type0'
      if (font && a.name(font, 'Subtype') === 'Type3' && !seen.has(font)) {
        seen.add(font)
        const own = a.dict(font, 'Resources') ?? resources
        for (const [, proc] of a.dict(font, 'CharProcs')?.entries() ?? []) {
          const stream = doc.context.lookup(proc)
          if (stream instanceof lib.PDFStream) this.form(stream, own, out, seen, depth)
        }
      }
    }
    const show = (token: Token | undefined) => {
      const text = bytesOf(token)
      if (!text) return
      // Text in mode 3 is not drawn: that is the text layer of a scan.
      if (mode === 3 || mode === 7) return
      if (!font) {
        if (text.length > 0) out.reasons.add('content')
        return
      }
      let use = out.fonts.get(font)
      if (!use) out.fonts.set(font, (use = { dict: font, codes: new Set() }))
      if (wide) for (let i = 0; i + 1 < text.length; i += 2) use.codes.add((text[i] << 8) | text[i + 1])
      else for (const c of text) use.codes.add(c)
    }

    const tooLarge = (t: Token): boolean => (typeof t === 'number' ? Math.abs(t) > LARGEST : Array.isArray(t) && t.some(tooLarge))
    for (const { op, args, inline } of commands(bytes)) {
      if (this.part === 1 && args.some(tooLarge)) out.reasons.add('content')
      switch (op) {
        case 'q':
          stack.push({ font, wide, mode })
          if (stack.length > 28) out.reasons.add('content')
          break
        case 'Q': {
          const last = stack.pop()
          if (last) ({ font, wide, mode } = last)
          break
        }
        case 'Tf':
          setFont(entry('Font', nameOf(args[0])))
          break
        case 'Tr':
          mode = Number(args[0]) || 0
          break
        case 'Tj':
        case "'":
          show(args[0])
          break
        case '"':
          show(args[2])
          break
        case 'TJ':
          for (const part of Array.isArray(args[0]) ? args[0] : []) show(part)
          break
        case 'k':
        case 'K':
          out.cmyk = true
          break
        case 'cs':
        case 'CS': {
          const name = nameOf(args[0])
          if (name === 'DeviceCMYK') out.cmyk = true
          else this.colorSpace(entry('ColorSpace', name), out)
          break
        }
        case 'scn':
        case 'SCN': {
          const pattern = entry('Pattern', nameOf(args[args.length - 1]))
          if (pattern instanceof lib.PDFStream) this.form(pattern, resources, out, seen, depth)
          else if (pattern instanceof lib.PDFDict) {
            const shading = a.dict(pattern, 'Shading')
            if (shading) this.colorSpace(shading.get(lib.PDFName.of('ColorSpace')), out)
          }
          break
        }
        case 'sh': {
          const shading = entry('Shading', nameOf(args[0]))
          const dict = shading instanceof lib.PDFStream ? shading.dict : shading
          if (dict instanceof lib.PDFDict) this.colorSpace(dict.get(lib.PDFName.of('ColorSpace')), out)
          break
        }
        case 'gs': {
          const state = entry('ExtGState', nameOf(args[0]))
          if (state instanceof lib.PDFDict) {
            this.state(state, out, seen, resources, depth)
            const chosen = a.array(state, 'Font')
            if (chosen) setFont(doc.context.lookup(chosen.asArray()[0]))
          }
          break
        }
        case 'Do': {
          const x = entry('XObject', nameOf(args[0]))
          if (!(x instanceof lib.PDFStream)) break
          const kind = a.name(x.dict, 'Subtype')
          if (kind === 'Form') this.form(x, resources, out, seen, depth)
          else if (kind === 'Image') this.image(x.dict, out)
          break
        }
        case 'BI': {
          const space = nameOf(inline?.get('CS') ?? inline?.get('ColorSpace'))
          if (space === 'CMYK' || space === 'DeviceCMYK') out.cmyk = true
          else if (space !== null) this.colorSpace(entry('ColorSpace', space), out)
          const filter = JSON.stringify([inline?.get('F') ?? inline?.get('Filter') ?? null])
          if (/LZW/.test(filter) || (inline?.get('I') ?? inline?.get('Interpolate')) === true) out.reasons.add('content')
          break
        }
      }
    }
  }
}
