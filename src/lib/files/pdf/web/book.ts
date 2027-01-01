/** Puts laid out web pages and chapters into one PDF, with links, bookmarks and page numbers. */
import type { PDFDocument, PDFImage, PDFRef } from 'pdf-lib'
import { exifOrientation } from '../../image/orientation'
import { readJpeg } from '../../image/jpeg'
import { cssFont, faceKey, n, rgbOp, TextPainter, Uses, type Face, type PdfLib } from '../paint/text'
import { kindOf, wordsOf } from '../paint/words'
import { collect, type Box, type Item } from './collect'
import { openFrame } from './frame'
import { paginate } from './paginate'
import type { Prepared } from './prepare'
import { resolvePath } from './sources'

export interface Paper {
  /** Points. */
  width: number
  height: number
  margin: number
  /** Lay the page out this wide (CSS pixels) and make it smaller to fit. Without it, the paper decides. */
  layoutWidth?: number
}

export interface Bookmark {
  title: string
  /** 1 is the top level. */
  level: number
  /** "path#id" or "path". */
  target: string
}

interface Place {
  page: number
  /** Points from the bottom. */
  y: number
}

interface PageDraft {
  ref: PDFRef
  ops: string[]
  uses: Uses
  links: { box: Box; href: string; from: string }[]
  states: Map<string, number>
}

const PX = 72 / 96

export class HtmlBook {
  private readonly lib: PdfLib
  readonly doc: PDFDocument
  private readonly paper: Paper
  private readonly painter: TextPainter
  private readonly pages: PageDraft[] = []
  private readonly places = new Map<string, Place>()
  private readonly images = new Map<object | string, PDFImage | null>()
  private readonly ascents = new Map<string, number>()
  private readonly headings: Bookmark[] = []
  private readonly ruler = document.createElement('canvas').getContext('2d')

  constructor(lib: PdfLib, doc: PDFDocument, paper: Paper) {
    this.lib = lib
    this.doc = doc
    this.paper = paper
    this.painter = new TextPainter(lib, doc)
  }

  get pageCount(): number {
    return this.pages.length
  }

  /** The size of the text area in CSS pixels. */
  get area(): { width: number; height: number } {
    const { width, height, margin, layoutWidth } = this.paper
    const space = width - 2 * margin
    const across = Math.round(layoutWidth ?? space / PX)
    return { width: across, height: Math.floor(((height - 2 * margin) * across) / space) }
  }

  private readonly ascent = (face: Face): number => {
    const key = faceKey(face)
    let value = this.ascents.get(key)
    if (value === undefined) {
      value = 0.8
      if (this.ruler) {
        this.ruler.font = cssFont(face, 100)
        const m = this.ruler.measureText('Hg')
        const all = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
        if (all > 0) value = m.fontBoundingBoxAscent / all
      }
      this.ascents.set(key, value)
    }
    return value
  }

  /** Lays out one document and adds its pages. `path` is where links find it. */
  async add(prepared: Prepared, path: string, signal?: AbortSignal): Promise<void> {
    const { width, height } = this.area
    const frame = await openFrame(prepared, width, height, signal)
    try {
      const layout = collect(frame.doc, frame.view, this.ascent, frame, frame.iconFont)
      if (layout.height === 0) return
      // A page that is wider than the paper is made smaller as a whole.
      const scale = (this.paper.width - 2 * this.paper.margin) / frame.width
      const cuts = paginate(layout.height, (this.paper.height - 2 * this.paper.margin) / scale, layout.blocks, layout.breaks)
      const first = this.pages.length
      for (const _ of cuts) this.pages.push({ ref: this.doc.context.nextRef(), ops: [], uses: new Uses(), links: [], states: new Map() })
      const { margin, height: paperHeight } = this.paper
      const toX = (x: number) => margin + x * scale
      const pageAt = (y: number): number => {
        let lo = 0
        let hi = cuts.length - 1
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (y < cuts[mid].bottom - 0.01) hi = mid
          else lo = mid + 1
        }
        return lo
      }
      const place = (y: number): Place => {
        const at = pageAt(y)
        return { page: first + at, y: paperHeight - margin - (y - cuts[at].top) * scale }
      }
      for (const item of layout.items) if (item.type === 'text' && item.kind === 'color') await this.painter.prepareEmoji(item.text)
      const names = new Map<Item, PDFImage | null>()
      for (const item of layout.items) if (item.type === 'image') names.set(item, await this.imageOf(item, prepared, scale))

      for (const item of layout.items) {
        const top = item.type === 'text' ? item.box.y + item.box.h / 2 : item.box.y
        const from = pageAt(top)
        const to = item.type === 'text' ? from : pageAt(item.box.y + Math.max(0, item.box.h - 0.5))
        for (let k = from; k <= to; k++) {
          const cut = cuts[k]
          const toY = (y: number) => paperHeight - margin - (y - cut.top) * scale
          this.draw(this.pages[first + k], item, names.get(item) ?? null, scale, toX, toY, item.type === 'text' ? null : cut)
        }
      }
      for (const link of layout.links) {
        const at = pageAt(link.box.y + link.box.h / 2)
        const y = paperHeight - margin - (link.box.y + link.box.h - cuts[at].top) * scale
        this.pages[first + at].links.push({ box: { x: toX(link.box.x), y, w: link.box.w * scale, h: link.box.h * scale }, href: link.href, from: path })
      }
      if (!this.places.has(path)) this.places.set(path, { page: first, y: paperHeight - margin })
      for (const mark of layout.marks) this.places.set(`${path}#${mark.id}`, place(mark.y))
      layout.headings.forEach((h, i) => {
        if (h.level > 3) return
        const target = `${path}#otd-heading-${i}`
        this.places.set(target, place(h.y))
        this.headings.push({ title: h.text, level: h.level, target })
      })
    } finally {
      frame.close()
    }
  }

  private draw(page: PageDraft, item: Item, image: PDFImage | null, scale: number, toX: (x: number) => number, toY: (y: number) => number, cut: { top: number; bottom: number } | null): void {
    const { ops } = page
    const box = item.box
    const clip = item.clip
    const cuts = cut !== null && (box.y < cut.top - 0.5 || box.y + box.h > cut.bottom + 0.5)
    const outside = clip !== null && (box.x < clip.x - 0.5 || box.y < clip.y - 0.5 || box.x + box.w > clip.x + clip.w + 0.5 || box.y + box.h > clip.y + clip.h + 0.5 || (item.type === 'image' && item.frame !== box))
    const state = item.opacity < 0.99
    const wrap = cuts || outside || state
    if (wrap) ops.push('q')
    if (cuts && cut) ops.push(`${n(toX(-10_000))} ${n(toY(cut.bottom))} ${n(20_000 * scale)} ${n((cut.bottom - cut.top) * scale)} re W n`)
    if (outside && clip) ops.push(`${n(toX(clip.x))} ${n(toY(clip.y + clip.h))} ${n(clip.w * scale)} ${n(clip.h * scale)} re W n`)
    if (state) {
      const value = Math.round(item.opacity * 100)
      page.states.set(`A${value}`, value / 100)
      ops.push(`/A${value} gs`)
    }
    if (item.type === 'fill') {
      const x = toX(box.x)
      const y = toY(box.y + box.h)
      const w = box.w * scale
      const h = box.h * scale
      ops.push(rgbOp(item.color), item.radius > 0.5 ? `${roundRect(x, y, w, h, item.radius * scale)} f` : `${n(x)} ${n(y)} ${n(w)} ${n(h)} re f`)
    } else if (item.type === 'line') {
      const width = item.width * scale
      const dash = item.dash === 'solid' ? '[] 0 d' : item.dash === 'dashed' ? `[${n(width * 3)} ${n(width * 2)}] 0 d` : `[${n(width)} ${n(width)}] 0 d`
      ops.push(`${rgbOp(item.color).replace('rg', 'RG')} ${n(width)} w ${dash} ${n(toX(box.x))} ${n(toY(box.y))} m ${n(toX(item.x2))} ${n(toY(item.y2))} l S`)
    } else if (item.type === 'image') {
      if (image) {
        const f = item.frame
        const name = `I${image.ref.objectNumber}`
        page.uses.images.set(name, image.ref)
        ops.push(`q ${n(f.w * scale)} 0 0 ${n(f.h * scale)} ${n(toX(f.x))} ${n(toY(f.y + f.h))} cm /${name} Do Q`)
      }
    } else {
      ops.push(this.painter.draw(page.uses, item.text, item.kind, { face: item.face, size: item.size * scale, color: item.color, spaced: item.spaced }, toX(box.x), toY(item.baseline), box.w * scale))
    }
    if (wrap) ops.push('Q')
  }

  /** A JPEG goes into the PDF as it is. Everything else is drawn with at most 300 dpi. */
  private async imageOf(item: Item & { type: 'image' }, prepared: Prepared, scale: number): Promise<PDFImage | null> {
    const { source } = item
    const file = 'src' in source ? prepared.pictures.get(source.src) : undefined
    const key = file?.path || source
    const known = this.images.get(key)
    if (known !== undefined) return known
    let image: PDFImage | null = null
    try {
      const jpeg = file ? readJpeg(file.bytes, 0) : null
      if (file && jpeg && exifOrientation(jpeg.exif) === 1) image = await this.doc.embedJpg(file.bytes)
      else {
        const [w, h] = 'naturalWidth' in source ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height]
        const vector = file?.mime === 'image/svg+xml'
        const wanted = (item.frame.w * scale * 300) / 72
        const s = vector ? Math.min(6, wanted / w) : Math.min(1, wanted / w)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(w * s))
        canvas.height = Math.max(1, Math.round(h * s))
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (ctx) {
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
          const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
          let opaque = true
          for (let i = 3; i < data.length && opaque; i += 4) opaque = data[i] === 255
          const save = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92))
          const png = await save('image/png')
          const photo = opaque && png !== null && png.size > 400_000 ? await save('image/jpeg') : null
          if (photo && png && photo.size < png.size * 0.7) image = await this.doc.embedJpg(await photo.arrayBuffer())
          else if (png) image = await this.doc.embedPng(await png.arrayBuffer())
        }
        canvas.width = canvas.height = 0
      }
    } catch {
      // A picture that cannot be read stays out. The text around it is still worth a PDF.
    }
    this.images.set(key, image)
    return image
  }

  /** An empty page would confuse: a document without content gives no page at all. */
  async finish(options: { title: string; author?: string; language?: string; bookmarks?: Bookmark[]; pageNumbers: boolean }): Promise<Uint8Array> {
    const { doc, lib, paper } = this
    const { PDFName, PDFNumber, PDFHexString } = lib
    if (options.pageNumbers) {
      this.pages.forEach((page, i) => {
        const text = String(i + 1)
        const style = { face: { family: 'sans', bold: false, italic: false } as const, size: 9, color: [0.35, 0.35, 0.35] as const }
        page.ops.push(this.painter.draw(page.uses, text, 'plain', style, (paper.width - this.painter.widthOf(text, 'plain', style)) / 2, Math.max(10, paper.margin / 2 - 3)))
      })
    }
    this.painter.finish()
    const { context } = doc
    const tree = doc.catalog.Pages()
    const treeRef = doc.catalog.get(PDFName.of('Pages')) as PDFRef
    for (const page of this.pages) {
      const names = (entries: Iterable<readonly [string, PDFRef]>) => {
        const dict = context.obj({})
        for (const [name, ref] of entries) dict.set(PDFName.of(name), ref)
        return dict
      }
      const states = context.obj({})
      for (const [name, alpha] of page.states) states.set(PDFName.of(name), context.obj({ ca: alpha, CA: alpha }))
      const leaf = lib.PDFPageLeaf.withContextAndParent(context, treeRef)
      leaf.set(PDFName.of('MediaBox'), context.obj([0, 0, paper.width, paper.height]))
      leaf.set(PDFName.of('Contents'), context.register(context.flateStream(page.ops.join('\n'))))
      leaf.set(PDFName.of('Resources'), context.obj({ Font: names(page.uses.fonts), XObject: names(page.uses.images), ExtGState: states }))
      const annots = context.obj([])
      for (const link of page.links) {
        const rect = context.obj([link.box.x, link.box.y, link.box.x + link.box.w, link.box.y + link.box.h])
        const base = { Type: 'Annot', Subtype: 'Link', Rect: rect, Border: [0, 0, 0], F: 4 }
        const place = this.placeOf(link.href, link.from)
        if (place) annots.push(context.register(context.obj({ ...base, Dest: this.destination(place) })))
        else if (/^(?:https?|mailto|tel):/i.test(link.href.trim())) annots.push(context.register(context.obj({ ...base, A: { S: 'URI', URI: lib.PDFString.of(encodeURI(decodeSafe(link.href.trim())).replace(/([()\\])/g, '\\$1')) } })))
      }
      if (annots.size() > 0) leaf.set(PDFName.of('Annots'), annots)
      context.assign(page.ref, leaf)
      tree.Kids().push(page.ref)
    }
    tree.set(PDFName.of('Count'), PDFNumber.of(this.pages.length))

    const marks = (options.bookmarks ?? this.headings).flatMap((b) => {
      const place = this.places.get(b.target) ?? this.places.get(b.target.replace(/#.*$/, ''))
      return place && b.title ? [{ ...b, place }] : []
    })
    if (marks.length > 1) writeOutline(lib, doc, marks.map((m) => ({ title: m.title, level: m.level, dest: this.destination(m.place) })))
    if (options.title) doc.setTitle(options.title, { showInWindowTitleBar: true })
    if (options.author) doc.setAuthor(options.author)
    if (options.language) doc.catalog.set(PDFName.of('Lang'), PDFHexString.fromText(options.language))
    doc.setProducer('onthisdevice.com')
    doc.setCreator('onthisdevice.com')
    return doc.save()
  }

  private destination(place: Place) {
    return this.doc.context.obj([this.pages[place.page].ref, 'XYZ', null, Math.min(this.paper.height, place.y + 8), null])
  }

  private placeOf(href: string, from: string): Place | null {
    const clean = href.trim()
    const [, id = ''] = clean.split('#')
    const path = clean.startsWith('#') ? from : resolvePath(clean, from)
    const key = decodeSafe(id)
    return (id ? (this.places.get(`${path}#${key}`) ?? this.places.get(`${path}#${id}`)) : undefined) ?? (clean.startsWith('#') ? null : (this.places.get(path) ?? null))
  }
}

const decodeSafe = (s: string): string => {
  try {
    return decodeURI(s)
  } catch {
    return s
  }
}

/** A closed path with round corners. */
function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const c = r * 0.4477
  const p = (...v: number[]) => v.map(n).join(' ')
  return [
    `${p(x + r, y)} m ${p(x + w - r, y)} l`,
    `${p(x + w - c, y, x + w, y + c, x + w, y + r)} c ${p(x + w, y + h - r)} l`,
    `${p(x + w, y + h - c, x + w - c, y + h, x + w - r, y + h)} c ${p(x + r, y + h)} l`,
    `${p(x + c, y + h, x, y + h - c, x, y + h - r)} c ${p(x, y + r)} l`,
    `${p(x, y + c, x + c, y, x + r, y)} c h`,
  ].join(' ')
}

interface OutlineEntry {
  title: string
  level: number
  dest: ReturnType<PDFDocument['context']['obj']>
}

function writeOutline(lib: PdfLib, doc: PDFDocument, entries: OutlineEntry[]): void {
  const { context } = doc
  const { PDFName, PDFNumber, PDFHexString } = lib
  interface Node {
    ref: PDFRef
    title: string
    dest: OutlineEntry['dest'] | null
    level: number
    kids: Node[]
  }
  const root: Node = { ref: context.nextRef(), title: '', dest: null, level: 0, kids: [] }
  const open = [root]
  for (const e of entries) {
    while (open.length > 1 && open[open.length - 1].level >= e.level) open.pop()
    const node: Node = { ref: context.nextRef(), title: e.title, dest: e.dest, level: e.level, kids: [] }
    open[open.length - 1].kids.push(node)
    open.push(node)
  }
  const write = (node: Node, parent: Node | null, before?: Node, after?: Node) => {
    const dict = context.obj(node === root ? { Type: 'Outlines' } : {})
    if (node !== root && parent && node.dest) {
      dict.set(PDFName.of('Title'), PDFHexString.fromText(node.title))
      dict.set(PDFName.of('Dest'), node.dest)
      dict.set(PDFName.of('Parent'), parent.ref)
      if (before) dict.set(PDFName.of('Prev'), before.ref)
      if (after) dict.set(PDFName.of('Next'), after.ref)
    }
    if (node.kids.length > 0) {
      dict.set(PDFName.of('First'), node.kids[0].ref)
      dict.set(PDFName.of('Last'), node.kids[node.kids.length - 1].ref)
      // A negative number means that the part is closed when the reader opens the file.
      dict.set(PDFName.of('Count'), PDFNumber.of(node === root ? node.kids.length : -node.kids.length))
    }
    context.assign(node.ref, dict)
    node.kids.forEach((kid, i) => write(kid, node, node.kids[i - 1], node.kids[i + 1]))
  }
  write(root, null)
  doc.catalog.set(PDFName.of('Outlines'), root.ref)
  doc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'))
}

/** Pieces of a one-line text with the way that each is drawn, for headers and page numbers. */
export const piecesOf = (text: string) => wordsOf(text).map((w) => ({ ...w, kind: kindOf(w.text) }))
