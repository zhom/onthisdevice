/** Reads the parts of an e-book (EPUB 2 and 3) that a PDF needs. */
import { UserError } from '../../jobs'
import type { Bookmark } from './book'
import { resolvePath, sourcesFrom, typeOf, type Resource, type Sources } from './sources'

export interface Epub {
  title: string
  author: string
  language: string
  /** The chapters in reading order. */
  chapters: Resource[]
  /** The table of contents. */
  contents: Bookmark[]
  sources: Sources
  /** The book is read from right to left. */
  rtl: boolean
}

/** Font files may be scrambled without a lock on the text. Every other method is copy protection. */
const FONT_ONLY = /^http:\/\/(?:www\.idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC)$/

const text = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)

export function parseMarkup(source: string, path: string): Document {
  const parser = new DOMParser()
  if (/\.html?$/i.test(path) && !/^\s*<\?xml/.test(source)) return parser.parseFromString(source, 'text/html')
  // DOMParser does not know the named signs of HTML in XML.
  const xml = parser.parseFromString(source.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)([a-z][a-z0-9]*);/gi, (all) => entity(all)), 'application/xhtml+xml')
  return xml.querySelector('parsererror') || !xml.querySelector('body') ? parser.parseFromString(source.replace(/^\s*<\?xml[^>]*\?>/, ''), 'text/html') : xml
}

let area: HTMLTextAreaElement | null = null
const entity = (name: string): string => {
  area ??= document.createElement('textarea')
  area.innerHTML = name
  return area.value === name ? name.replace('&', '&amp;') : area.value
}

const xmlOf = (bytes: Uint8Array): Document => new DOMParser().parseFromString(text(bytes), 'application/xml')
/** Elements by name in any namespace. */
const all = (root: Document | Element, name: string): Element[] => [...root.getElementsByTagNameNS('*', name)]
const clean = (el: Element | undefined | null): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()

function fromNav(doc: Document, path: string): Bookmark[] {
  const navs = all(doc, 'nav')
  const nav = navs.find((n) => /\btoc\b/.test(n.getAttribute('epub:type') ?? n.getAttributeNS('http://www.idpf.org/2007/ops', 'type') ?? '')) ?? navs[0]
  const out: Bookmark[] = []
  const walk = (list: Element, level: number) => {
    for (const item of [...list.children].filter((c) => c.localName === 'li')) {
      const link = [...item.children].find((c) => c.localName === 'a' || c.localName === 'span')
      const href = link?.getAttribute('href')
      if (link && href) out.push({ title: clean(link), level, target: targetOf(href, path) })
      for (const sub of [...item.children].filter((c) => c.localName === 'ol')) walk(sub, level + 1)
    }
  }
  const list = nav ? [...nav.children].find((c) => c.localName === 'ol') : undefined
  if (list) walk(list, 1)
  return out
}

function fromNcx(doc: Document, path: string): Bookmark[] {
  const out: Bookmark[] = []
  const walk = (parent: Element, level: number) => {
    for (const point of [...parent.children].filter((c) => c.localName === 'navPoint')) {
      const src = [...point.children].find((c) => c.localName === 'content')?.getAttribute('src')
      const label = clean([...point.children].find((c) => c.localName === 'navLabel'))
      if (src) out.push({ title: label, level, target: targetOf(src, path) })
      walk(point, level + 1)
    }
  }
  const map = all(doc, 'navMap')[0]
  if (map) walk(map, 1)
  return out
}

function targetOf(href: string, from: string): string {
  const [, id] = href.split('#')
  const path = resolvePath(href, from)
  return id ? `${path}#${id}` : path
}

export async function readEpub(file: Blob): Promise<Epub> {
  const { unzipSync } = await import('fflate')
  let entries: Record<string, Uint8Array>
  try {
    entries = unzipSync(new Uint8Array(await file.arrayBuffer()))
  } catch {
    throw new UserError('This file is not an EPUB that can be read. It may be damaged.')
  }
  const get = (path: string): Uint8Array | null => entries[path] ?? null

  const locks = get('META-INF/encryption.xml')
  if (get('META-INF/rights.xml') || get('META-INF/sinf.xml') || (locks && all(xmlOf(locks), 'EncryptionMethod').some((m) => !FONT_ONLY.test(m.getAttribute('Algorithm') ?? '')))) {
    throw new UserError('This book has copy protection (DRM). Only the reading app of its shop can open it.')
  }

  const container = get('META-INF/container.xml')
  const opfPath = (container ? all(xmlOf(container), 'rootfile')[0]?.getAttribute('full-path') : null) ?? Object.keys(entries).find((p) => p.endsWith('.opf'))
  const opfBytes = opfPath ? get(opfPath) : null
  if (!opfPath || !opfBytes) throw new UserError('This file has no book in it. It is not a complete EPUB.')
  const opf = xmlOf(opfBytes)

  const items = new Map<string, { path: string; type: string; properties: string }>()
  for (const item of all(opf, 'item')) {
    const id = item.getAttribute('id')
    const href = item.getAttribute('href')
    if (id && href) items.set(id, { path: resolvePath(href, opfPath), type: item.getAttribute('media-type') ?? '', properties: item.getAttribute('properties') ?? '' })
  }
  const types = new Map([...items.values()].map((i) => [i.path, i.type]))
  const resources = Object.entries(entries).map(([path, bytes]): Resource => ({ path, bytes, mime: types.get(path) || typeOf(path) }))
  const byPath = new Map(resources.map((r) => [r.path, r]))

  const spine = all(opf, 'spine')[0]
  const nav = [...items.values()].find((i) => /\bnav\b/.test(i.properties))
  const chapters: Resource[] = []
  for (const ref of spine ? all(spine, 'itemref') : []) {
    const item = items.get(ref.getAttribute('idref') ?? '')
    const chapter = item && byPath.get(item.path)
    // The list of contents for a reading app is often outside the reading order.
    if (chapter && !(ref.getAttribute('linear') === 'no' && item.path === nav?.path)) chapters.push(chapter)
  }
  if (chapters.length === 0) throw new UserError('This book has no chapters that can be read.')

  const navFile = nav && byPath.get(nav.path)
  const ncxItem = items.get(spine?.getAttribute('toc') ?? '') ?? [...items.values()].find((i) => i.type === 'application/x-dtbncx+xml')
  const ncx = ncxItem && byPath.get(ncxItem.path)
  let contents = navFile ? fromNav(parseMarkup(text(navFile.bytes), navFile.path), navFile.path) : []
  if (contents.length === 0 && ncx) contents = fromNcx(xmlOf(ncx.bytes), ncx.path)

  return {
    title: clean(all(opf, 'title')[0]),
    author: all(opf, 'creator').map(clean).filter(Boolean).join(', '),
    language: clean(all(opf, 'language')[0]),
    chapters,
    contents,
    sources: sourcesFrom(resources),
    rtl: spine?.getAttribute('page-progression-direction') === 'rtl',
  }
}
