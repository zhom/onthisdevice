/** Helpers for the objects of a PDF that pdf-lib has read. */
import type { PDFArray, PDFContext, PDFDict, PDFDocument, PDFObject, PDFRawStream, PDFRef, PDFStream } from 'pdf-lib'

export type PdfLib = typeof import('pdf-lib')

/** All objects that can be reached from the start of the document. */
export function reachable(lib: PdfLib, context: PDFContext, from: Iterable<PDFObject | undefined>): Set<string> {
  const seen = new Set<string>()
  const todo: (PDFObject | undefined)[] = [...from]
  while (todo.length > 0) {
    const o = todo.pop()
    if (o instanceof lib.PDFRef) {
      if (seen.has(o.tag)) continue
      seen.add(o.tag)
      todo.push(context.lookup(o))
    } else if (o instanceof lib.PDFDict) for (const [, v] of o.entries()) todo.push(v)
    else if (o instanceof lib.PDFArray) todo.push(...o.asArray())
    else if (o instanceof lib.PDFStream) todo.push(o.dict)
  }
  return seen
}

/** Removes the objects that nothing in the document uses. */
export function sweep(lib: PdfLib, context: PDFContext): number {
  const used = reachable(lib, context, [context.trailerInfo.Root, context.trailerInfo.Info])
  let removed = 0
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (used.has(ref.tag)) continue
    context.delete(ref)
    removed++
  }
  return removed
}

/** Every dictionary of the document, also those inside others and of streams. */
export function* dictionaries(lib: PdfLib, context: PDFContext): Generator<{ dict: PDFDict; stream: PDFStream | null }> {
  const inside = function* (o: PDFObject): Generator<{ dict: PDFDict; stream: PDFStream | null }> {
    if (o instanceof lib.PDFStream) {
      yield { dict: o.dict, stream: o }
      for (const [, v] of o.dict.entries()) yield* inside(v)
    } else if (o instanceof lib.PDFDict) {
      yield { dict: o, stream: null }
      for (const [, v] of o.entries()) yield* inside(v)
    } else if (o instanceof lib.PDFArray) for (const v of o.asArray()) yield* inside(v)
  }
  for (const [, o] of context.enumerateIndirectObjects()) yield* inside(o)
}

/** Typed look-ups that give null in place of an error for a wrong or missing entry. */
export function access(lib: PdfLib, context: PDFContext) {
  const get = (dict: PDFDict, key: string): PDFObject | undefined => context.lookup(dict.get(lib.PDFName.of(key)))
  return {
    get,
    dict: (d: PDFDict, key: string): PDFDict | null => {
      const v = get(d, key)
      return v instanceof lib.PDFDict ? v : v instanceof lib.PDFStream ? v.dict : null
    },
    stream: (d: PDFDict, key: string): PDFStream | null => {
      const v = get(d, key)
      return v instanceof lib.PDFStream ? v : null
    },
    array: (d: PDFDict, key: string): PDFArray | null => {
      const v = get(d, key)
      return v instanceof lib.PDFArray ? v : null
    },
    name: (d: PDFDict, key: string): string | null => {
      const v = get(d, key)
      return v instanceof lib.PDFName ? v.decodeText() : null
    },
    number: (d: PDFDict, key: string): number | null => {
      const v = get(d, key)
      return v instanceof lib.PDFNumber ? v.asNumber() : null
    },
    bool: (d: PDFDict, key: string): boolean | null => {
      const v = get(d, key)
      return v instanceof lib.PDFBool ? v.asBoolean() : null
    },
  }
}
export type Access = ReturnType<typeof access>

/** The bytes of a stream without its compression. Null for pictures and damaged data. */
export function unpacked(lib: PdfLib, stream: PDFStream): Uint8Array | null {
  try {
    if (stream instanceof lib.PDFRawStream) return lib.decodePDFRawStream(stream).decode()
    // A stream that pdf-lib made in this session keeps its text until the file is written.
    return stream instanceof lib.PDFFlateStream ? stream.getUnencodedContents() : stream.getContents()
  } catch {
    return null
  }
}

/** The drawing commands of a page: its content streams, one after the other. */
export function pageContent(lib: PdfLib, doc: PDFDocument, index: number): Uint8Array {
  const contents = doc.context.lookup(doc.getPage(index).node.get(lib.PDFName.of('Contents')))
  const streams = contents instanceof lib.PDFArray ? contents.asArray().map((r) => doc.context.lookup(r)) : [contents]
  const parts = streams.filter((s): s is PDFStream => s instanceof lib.PDFStream).map((s) => unpacked(lib, s) ?? new Uint8Array(0))
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
    out[at++] = 10
  }
  return out
}

export type { PDFArray, PDFContext, PDFDict, PDFDocument, PDFObject, PDFRawStream, PDFRef, PDFStream }
