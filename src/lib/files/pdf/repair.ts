/**
 * Reads a damaged PDF without its table of contents: every object that is still in the file is
 * looked for byte by byte, and the list of pages is built again from what was found.
 */
import { Inflate, unzlibSync } from 'fflate'
import { UserError } from '../jobs'
import { access, sweep, type PDFContext, type PDFDict, type PDFObject, type PdfLib, type PDFRawStream, type PDFRef, type PDFStream } from './objects'
import { problems } from './problems'

export type Damage = 'start' | 'end' | 'table' | 'catalog' | 'pages'

export interface Repaired {
  bytes: Uint8Array
  pages: number
  /** What was wrong. Empty when the file was in order. */
  damage: Damage[]
  /** Parts that could not be read at all. */
  lost: number
  /** Compressed parts of which only the start was readable. */
  partial: number
  /** Pages, from 1, that have no content left. */
  empty: number[]
}

const LETTER = [0, 0, 612, 792]
const latin = new TextDecoder('latin1')
const isDigit = (c: number): boolean => c >= 48 && c <= 57
const isSpace = (c: number): boolean => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0

interface Found {
  number: number
  generation: number
  /** First byte after "obj". */
  at: number
  /** First byte of the number. */
  start: number
}

/** Every "12 0 obj" in the file. */
function findObjects(b: Uint8Array): Found[] {
  const out: Found[] = []
  for (let i = b.indexOf(0x6f, 3); i >= 0; i = b.indexOf(0x6f, i + 1)) {
    if (b[i + 1] !== 0x62 || b[i + 2] !== 0x6a) continue
    let p = i - 1
    while (p > 0 && isSpace(b[p])) p--
    const genEnd = p
    while (p >= 0 && isDigit(b[p])) p--
    if (p === genEnd || p < 0 || !isSpace(b[p])) continue
    const generation = Number(latin.decode(b.subarray(p + 1, genEnd + 1)))
    while (p > 0 && isSpace(b[p])) p--
    const numEnd = p
    while (p >= 0 && isDigit(b[p])) p--
    if (p === numEnd || numEnd - p > 10) continue
    out.push({ number: Number(latin.decode(b.subarray(p + 1, numEnd + 1))), generation, at: i + 3, start: p + 1 })
  }
  return out
}

function lastIndexOf(b: Uint8Array, word: string): number {
  const first = word.charCodeAt(0)
  for (let i = b.lastIndexOf(first); i >= 0; i = i > 0 ? b.lastIndexOf(first, i - 1) : -1) {
    let k = 1
    while (k < word.length && b[i + k] === word.charCodeAt(k)) k++
    if (k === word.length) return i
  }
  return -1
}

/** Checks that the table at the end leads to the objects. */
function tableWorks(b: Uint8Array, objects: readonly Found[]): boolean {
  const at = lastIndexOf(b, 'startxref')
  const offset = at < 0 ? NaN : parseInt(latin.decode(b.subarray(at + 9, at + 40)).trim(), 10)
  if (!Number.isFinite(offset) || offset >= b.length) return false
  const here = latin.decode(b.subarray(offset, offset + 40))
  if (/^\s*\d+\s+\d+\s+obj/.test(here)) return true
  if (!/^\s*xref/.test(here)) return false
  const starts = new Set(objects.map((o) => `${o.number} ${o.start}`))
  const table = latin.decode(b.subarray(offset, Math.min(b.length, offset + 2_000_000)))
  let number = 0
  let checked = 0
  for (const line of table.split(/\r\n|\r|\n/).slice(1)) {
    const head = /^\s*(\d+)\s+(\d+)\s*$/.exec(line)
    const entry = /^\s*(\d{10})\s+\d{5}\s+([nf])/.exec(line)
    if (entry) {
      if (entry[2] === 'n' && !starts.has(`${number} ${Number(entry[1])}`)) return false
      number++
      checked++
    } else if (head) number = Number(head[1])
    else if (line.trim() !== '') break
  }
  return checked > 0
}

/** The readable start of damaged Deflate data. */
function inflateStart(b: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = []
  const inflate = new Inflate((chunk) => parts.push(chunk.slice()))
  try {
    for (let i = 2; i < b.length; i += 512) inflate.push(b.subarray(i, i + 512), i + 512 >= b.length)
  } catch {
    // The data ends at the damage. The parts before it are in the list.
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export function repairPdf(lib: PdfLib, b: Uint8Array): Repaired {
  const objects = findObjects(b)
  if (objects.length === 0) throw problems.noParts()
  const context = lib.PDFContext.create()
  const a = access(lib, context)
  const key = (name: string) => lib.PDFName.of(name)
  const damage = new Set<Damage>()
  let lost = 0
  let partial = 0

  const header = latin.decode(b.subarray(0, 1024)).indexOf('%PDF-')
  if (header !== 0) damage.add('start')
  const tail = latin.decode(b.subarray(Math.max(0, b.length - 2048)))
  if (!tail.includes('%%EOF')) damage.add('end')
  if (!tableWorks(header > 0 ? b.subarray(header) : b, header > 0 ? objects.map((o) => ({ ...o, start: o.start - header })) : objects)) damage.add('table')

  const order = new Map<string, number>()
  let root: PDFObject | undefined
  let info: PDFObject | undefined
  const readTrailer = (dict: PDFDict) => {
    if (dict.has(key('Encrypt'))) throw problems.repairLocked()
    root = dict.get(key('Root')) ?? root
    info = dict.get(key('Info')) ?? info
  }

  objects.forEach((o, i) => {
    const end = objects[i + 1]?.start ?? b.length
    const ref = lib.PDFRef.of(o.number, o.generation)
    let object: PDFObject | null = null
    try {
      object = lib.PDFObjectParser.forBytes(b.subarray(o.at), context).parseObject()
    } catch {
      object = cutStream(o.at, end)
    }
    if (!object || object === lib.PDFNull) {
      if (!object) lost++
      return
    }
    context.largestObjectNumber = Math.max(context.largestObjectNumber, o.number)
    if (object instanceof lib.PDFRawStream) {
      mend(object)
      const type = a.name(object.dict, 'Type')
      if (type === 'XRef') {
        readTrailer(object.dict)
        return
      }
      if (type === 'ObjStm') {
        try {
          for (const [inner, value] of packedObjects(object)) {
            context.assign(inner, value)
            order.set(inner.tag, order.size)
          }
        } catch {
          lost++
        }
        return
      }
    }
    context.assign(ref, object)
    order.delete(ref.tag)
    order.set(ref.tag, order.size)
  })

  /** The file ends inside a stream: its settings and the data up to the end. */
  function cutStream(at: number, end: number): PDFStream | null {
    const text = latin.decode(b.subarray(at, Math.min(end, at + 20_000)))
    const m = /\bstream\r?\n/.exec(text)
    if (!m) return null
    try {
      const dict = lib.PDFObjectParser.forBytes(new TextEncoder().encode(`${text.slice(0, m.index)} endobj`), context).parseObject()
      if (!(dict instanceof lib.PDFDict)) return null
      return lib.PDFRawStream.of(dict, b.slice(at + m.index + m[0].length, end))
    } catch {
      return null
    }
  }

  /** Data that does not unpack is cut at the damage and packed again. */
  function mend(stream: PDFRawStream): void {
    const filter = stream.dict.get(key('Filter'))
    if (!(filter instanceof lib.PDFName) || filter.decodeText() !== 'FlateDecode') return
    try {
      unzlibSync(stream.contents)
    } catch {
      const start = inflateStart(stream.contents)
      partial++
      const fresh = context.flateStream(start)
      ;(stream as { contents: Uint8Array }).contents = fresh.getContents()
    }
  }

  function* packedObjects(stream: PDFRawStream): Generator<[PDFRef, PDFObject]> {
    const data = lib.decodePDFRawStream(stream).decode()
    const first = a.number(stream.dict, 'First') ?? 0
    const numbers = latin.decode(data.subarray(0, first)).trim().split(/\s+/).map(Number)
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      const from = first + numbers[i + 1]
      const to = i + 3 < numbers.length ? first + numbers[i + 3] : data.length
      if (!(from < data.length)) {
        lost++
        continue
      }
      try {
        const part = new Uint8Array(to - from + 1)
        part.set(data.subarray(from, to))
        part[to - from] = 32
        context.largestObjectNumber = Math.max(context.largestObjectNumber, numbers[i])
        yield [lib.PDFRef.of(numbers[i], 0), lib.PDFObjectParser.forBytes(part, context).parseObject()]
      } catch {
        lost++
      }
    }
  }

  for (let at = findWord(b, 'trailer', 0); at >= 0; at = findWord(b, 'trailer', at + 7)) {
    try {
      const dict = lib.PDFObjectParser.forBytes(b.subarray(at + 7), context).parseObject()
      if (dict instanceof lib.PDFDict) readTrailer(dict)
    } catch (err) {
      if (err instanceof UserError) throw err
    }
  }

  // The catalog, and the pages in it.
  const typed = (type: string): [PDFRef, PDFDict][] => context.enumerateIndirectObjects().filter((e): e is [PDFRef, PDFDict] => e[1] instanceof lib.PDFDict && a.name(e[1], 'Type') === type)
  let catalog = context.lookup(root as PDFRef)
  if (!(catalog instanceof lib.PDFDict) || !catalog.has(key('Pages'))) {
    damage.add('catalog')
    const found = typed('Catalog').pop()
    catalog = found?.[1] ?? context.obj({ Type: 'Catalog' })
    root = found?.[0] ?? context.register(catalog)
  }
  const top = catalog as PDFDict
  const pages: PDFRef[] = []
  const seen = new Set<string>()
  let holes = 0
  const walk = (value: PDFObject | undefined, inherited: Record<string, PDFObject>, depth: number) => {
    const node = context.lookup(value)
    if (!(value instanceof lib.PDFRef) || !(node instanceof lib.PDFDict) || depth > 60) {
      holes++
      return
    }
    if (seen.has(value.tag)) return
    seen.add(value.tag)
    const own = { ...inherited }
    for (const name of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
      const v = node.get(key(name))
      if (v) own[name] = v
    }
    const kids = a.array(node, 'Kids')
    if (kids && a.name(node, 'Type') !== 'Page') for (const kid of kids.asArray()) walk(kid, own, depth + 1)
    else {
      for (const [name, v] of Object.entries(own)) node.set(key(name), v)
      pages.push(value)
    }
  }
  walk(top.get(key('Pages')), {}, 0)
  if (holes > 0 || pages.length === 0) {
    // Pages that no list names any more come in the order of the file.
    const loose = typed('Page').filter(([ref]) => !seen.has(ref.tag)).sort((x, y) => (order.get(x[0].tag) ?? 0) - (order.get(y[0].tag) ?? 0))
    damage.add('pages')
    for (const [ref] of loose) pages.push(ref)
  }
  if (pages.length === 0) throw problems.noPageLeft()

  const sizes = pages.map((ref) => a.array(context.lookup(ref) as PDFDict, 'MediaBox')).find((box) => box?.size() === 4)
  const empty: number[] = []
  const tree = context.nextRef()
  pages.forEach((ref, i) => {
    const page = context.lookup(ref) as PDFDict
    page.set(key('Type'), key('Page'))
    page.set(key('Parent'), tree)
    if (a.array(page, 'MediaBox')?.size() !== 4) page.set(key('MediaBox'), sizes?.clone(context) ?? context.obj(LETTER))
    if (!a.dict(page, 'Resources')) page.set(key('Resources'), context.obj({}))
    const contents = a.get(page, 'Contents')
    const list = contents instanceof lib.PDFArray ? contents.asArray() : [page.get(key('Contents'))]
    const good = list.filter((r): r is PDFRef => r instanceof lib.PDFRef && context.lookup(r) instanceof lib.PDFStream)
    if (good.length !== list.length || contents === undefined) page.set(key('Contents'), context.obj(good))
    if (!good.some((r) => (context.lookup(r) as PDFStream).getContentsSize() > 12)) empty.push(i + 1)
    const notes = a.array(page, 'Annots')
    if (notes) page.set(key('Annots'), context.obj(notes.asArray().filter((n) => context.lookup(n) instanceof lib.PDFDict) as PDFRef[]))
  })
  context.assign(tree, context.obj({ Type: 'Pages', Kids: pages, Count: pages.length }))
  top.set(key('Type'), key('Catalog'))
  top.set(key('Pages'), tree)
  context.trailerInfo.Root = root
  if (context.lookup(info as PDFRef) instanceof lib.PDFDict) context.trailerInfo.Info = info

  sweep(lib, context)
  return { bytes: write(lib, context), pages: pages.length, damage: [...damage], lost, partial, empty }
}

function findWord(b: Uint8Array, word: string, from: number): number {
  const first = word.charCodeAt(0)
  for (let i = b.indexOf(first, from); i >= 0; i = b.indexOf(first, i + 1)) {
    let k = 1
    while (k < word.length && b[i + k] === word.charCodeAt(k)) k++
    if (k === word.length) return i
  }
  return -1
}

function write(lib: PdfLib, context: PDFContext): Uint8Array {
  const chunks: Uint8Array[] = []
  const encoder = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff)
  let at = 0
  const put = (part: Uint8Array) => {
    chunks.push(part)
    at += part.length
  }
  put(encoder('%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n'))
  const entries = context.enumerateIndirectObjects().sort((x, y) => x[0].objectNumber - y[0].objectNumber)
  const offsets = new Map<number, { at: number; generation: number }>()
  for (const [ref, object] of entries) {
    offsets.set(ref.objectNumber, { at, generation: ref.generationNumber })
    if (object instanceof lib.PDFStream) object.dict.set(lib.PDFName.of('Length'), context.obj(object.getContentsSize()))
    const body = new Uint8Array(object.sizeInBytes())
    object.copyBytesInto(body, 0)
    put(encoder(`${ref.objectNumber} ${ref.generationNumber} obj\n`))
    put(body)
    put(encoder('\nendobj\n\n'))
  }
  const table = at
  const count = Math.max(...offsets.keys()) + 1
  const lines = ['0000000000 65535 f ']
  for (let i = 1; i < count; i++) {
    const o = offsets.get(i)
    lines.push(o ? `${String(o.at).padStart(10, '0')} ${String(o.generation).padStart(5, '0')} n ` : '0000000000 65535 f ')
  }
  const trailer = context.obj({ Size: count })
  if (context.trailerInfo.Root) trailer.set(lib.PDFName.of('Root'), context.trailerInfo.Root)
  if (context.trailerInfo.Info) trailer.set(lib.PDFName.of('Info'), context.trailerInfo.Info)
  put(encoder(`xref\n0 ${count}\n${lines.join('\n')}\ntrailer\n${trailer.toString()}\nstartxref\n${table}\n%%EOF\n`))
  const out = new Uint8Array(at)
  let p = 0
  for (const c of chunks) {
    out.set(c, p)
    p += c.length
  }
  return out
}
