/** Cuts a PDF into files that are not larger than a limit, with as many pages in each as fit. */
import { access, type PDFDocument, type PDFObject, type PdfLib } from './objects'

export interface SizedPart {
  /** Page numbers from 1. */
  from: number
  to: number
  bytes: Uint8Array
  /** One page alone is larger than the limit. */
  over: boolean
}

/** Bytes of the objects that each page needs. Pages can share fonts and pictures. */
function pageNeeds(lib: PdfLib, doc: PDFDocument): Map<string, number>[] {
  const { context } = doc
  const a = access(lib, context)
  const sizes = new Map<string, number>()
  return doc.getPages().map((page) => {
    const need = new Map<string, number>()
    const todo: (PDFObject | undefined)[] = [page.ref]
    while (todo.length > 0) {
      const o = todo.pop()
      if (o instanceof lib.PDFRef) {
        if (need.has(o.tag)) continue
        const target = context.lookup(o)
        // Links to other pages do not bring those pages along.
        if (target instanceof lib.PDFDict && o !== page.ref && /^Pages?$/.test(a.name(target, 'Type') ?? '')) continue
        let size = sizes.get(o.tag)
        if (size === undefined) sizes.set(o.tag, (size = (target?.sizeInBytes() ?? 0) + 24))
        need.set(o.tag, size)
        todo.push(target)
      } else if (o instanceof lib.PDFDict) for (const [k, v] of o.entries()) {
        if (k !== lib.PDFName.of('Parent') && k !== lib.PDFName.of('P')) todo.push(v)
      } else if (o instanceof lib.PDFArray) todo.push(...o.asArray())
      else if (o instanceof lib.PDFStream) todo.push(o.dict)
    }
    return need
  })
}

export async function splitBySize(lib: PdfLib, source: Uint8Array, limit: number, onProgress?: (fraction: number) => void, signal?: AbortSignal): Promise<SizedPart[]> {
  const doc = await lib.PDFDocument.load(source, { updateMetadata: false })
  const needs = pageNeeds(lib, doc)
  const count = needs.length
  const write = async (from: number, to: number): Promise<Uint8Array> => {
    const out = await lib.PDFDocument.create()
    const copied = await out.copyPages(doc, Array.from({ length: to - from + 1 }, (_, i) => from + i - 1))
    for (const page of copied) out.addPage(page)
    out.setProducer('onthisdevice.com')
    return out.save({ useObjectStreams: true })
  }

  const parts: SizedPart[] = []
  let from = 1
  while (from <= count) {
    const have = new Set<string>()
    let total = 1500
    let to = from - 1
    while (to < count) {
      let extra = 0
      for (const [tag, size] of needs[to]) if (!have.has(tag)) extra += size
      if (to >= from && total + extra > limit) break
      for (const tag of needs[to].keys()) have.add(tag)
      total += extra
      to++
    }
    let bytes = await write(from, to)
    // The sum is an estimate. The written file decides.
    while (bytes.length > limit && to > from) {
      const share = limit / bytes.length
      to = Math.max(from, Math.min(to - 1, from + Math.floor((to - from + 1) * share) - 1))
      bytes = await write(from, to)
    }
    while (to < count && bytes.length < limit * 0.9) {
      const more = await write(from, to + 1)
      if (more.length > limit) break
      bytes = more
      to++
    }
    parts.push({ from, to, bytes, over: bytes.length > limit })
    from = to + 1
    onProgress?.(to / count)
    signal?.throwIfAborted()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return parts
}
