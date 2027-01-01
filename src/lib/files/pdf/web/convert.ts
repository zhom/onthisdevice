/** HTML pages and e-books to PDF: reads the files, lays out each part and writes the document. */
import { UserError } from '../../jobs'
import { decodeText } from '../../text/encoding'
import { CSS_FAMILY } from '../paint/text'
import { HtmlBook, type Bookmark, type Paper } from './book'
import { parseMarkup, readEpub } from './epub'
import { readMhtml } from './mhtml'
import { prepare, type PrepareOptions } from './prepare'
import { sourcesFrom, typeOf, type Resource, type Sources } from './sources'

export interface WebOptions {
  paper: Paper
  /** Use the print styles of the page. */
  print: boolean
  pageNumbers: boolean
}

export interface BookOptions {
  paper: Paper
  /** Points. */
  textSize: number
  font: 'book' | 'serif' | 'sans'
  /** Leave out the styles of the book. */
  plain: boolean
  pageNumbers: boolean
}

export interface PdfOut {
  blob: Blob
  pages: number
  title: string
  missing: string[]
}

export type Progress = (fraction: number) => void

const ALWAYS = `
*, *::before, *::after { animation: none !important; transition: none !important; hyphens: manual !important; font-kerning: none !important; font-variant-ligatures: none !important; writing-mode: horizontal-tb !important; caret-color: transparent !important; }
html { height: auto !important; overflow: visible !important; }
body { height: auto !important; overflow: visible !important; min-height: 0 !important; }
img, svg { max-width: 100%; }
.otd-no-before::before, .otd-no-after::after { content: none !important; }
.otd-field { display: inline-block; min-width: 8em; padding: 1px 4px; border: 1px solid #767676; }`

const WEB_BASE = 'html { background: transparent; } body { margin: 0; }'

const bookBase = (o: BookOptions): string => `
html { font-size: ${(o.textSize * 96) / 72}px; }
body { margin: 0; line-height: 1.45; font-family: ${CSS_FAMILY[o.font === 'sans' ? 'sans' : 'serif']}; }
h1, h2, h3 { line-height: 1.2; text-align: start; }
pre, code { font-family: ${CSS_FAMILY.mono}; font-size: 0.88em; }
pre { white-space: pre-wrap; }
table { border-collapse: collapse; } td, th { padding: 0.2em 0.5em; vertical-align: top; }
${o.plain ? 'p { margin: 0 0 0.6em; } blockquote { margin: 0.6em 1.5em; } h1, h2, h3 { margin: 1em 0 0.5em; } th, td { border: 1px solid #999; }' : ''}`

const bookAfter = (o: BookOptions): string => `${ALWAYS}
html, body { width: auto !important; max-width: none !important; margin: 0 !important; padding: 0 !important; columns: auto !important; background-color: transparent; }
body { font-size: 1rem !important; }
img { max-width: 100% !important; max-height: 98vh !important; object-fit: contain; }
.otd-cover { display: block; margin: 0 auto; height: 98vh; width: auto; }
${o.font === 'book' ? '' : `body, body * { font-family: ${CSS_FAMILY[o.font]} !important; } body pre, body code, body pre *, body code * { font-family: ${CSS_FAMILY.mono} !important; }`}`

const NOTHING = 'There is nothing to print in this file: no text and no picture.'

async function newBook(paper: Paper): Promise<HtmlBook> {
  const lib = await import('pdf-lib')
  return new HtmlBook(lib, await lib.PDFDocument.create(), paper)
}

const pdf = (bytes: Uint8Array): Blob => new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })

export interface WebPage {
  name: string
  document: Document
  path: string
  sources: Sources
}

const isPage = (name: string): boolean => /\.(?:x?html?|mht(?:ml)?)$/i.test(name)

const decodeHtml = (bytes: Uint8Array): string => {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 2048))
  const named = /<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i.exec(head)?.[1] ?? /^<\?xml[^>]+encoding\s*=\s*["']([\w-]+)/i.exec(head)?.[1]
  if (named && !(bytes[0] === 0xef && bytes[1] === 0xbb)) {
    try {
      return new TextDecoder(named).decode(bytes)
    } catch {
      // An unknown name: the text is looked at instead.
    }
  }
  return decodeText(bytes).text
}

/** The pages among the chosen files. The other files are their styles and pictures. */
export async function readPages(files: readonly { path: string; file: Blob }[]): Promise<WebPage[]> {
  const resources: Resource[] = []
  for (const { path, file } of files) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (/\.zip$/i.test(path)) {
      const { unzipSync } = await import('fflate')
      try {
        for (const [name, data] of Object.entries(unzipSync(bytes))) if (!name.endsWith('/') && !name.startsWith('__MACOSX/')) resources.push({ path: name, bytes: data, mime: typeOf(name) })
      } catch {
        throw new UserError('This ZIP file cannot be read. It may be damaged or have a password.')
      }
    } else resources.push({ path, bytes, mime: typeOf(path) })
  }
  const shared = sourcesFrom(resources)
  const pages: WebPage[] = []
  for (const r of resources.filter((x) => isPage(x.path)).sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }))) {
    const name = r.path.split('/').pop() ?? r.path
    if (/\.mht(?:ml)?$/i.test(r.path)) {
      const saved = readMhtml(r.bytes)
      if (!saved) throw new UserError('This web archive has no page in it. Save the page again.')
      const html = saved.charset ? new TextDecoder(saved.charset).decode(saved.page.bytes) : decodeHtml(saved.page.bytes)
      pages.push({ name, document: new DOMParser().parseFromString(html, 'text/html'), path: saved.page.path || name, sources: sourcesFrom(saved.files) })
    } else pages.push({ name, document: parseMarkup(decodeHtml(r.bytes), r.path), path: r.path, sources: shared })
  }
  return pages
}

/** All pages go into one PDF, each from a new sheet. */
export async function pagesToPdf(pages: readonly WebPage[], options: WebOptions, onProgress?: Progress, signal?: AbortSignal): Promise<PdfOut> {
  const book = await newBook(options.paper)
  const missing = new Set<string>()
  const rules: PrepareOptions = { print: options.print, plain: false, before: WEB_BASE, after: ALWAYS }
  let title = ''
  for (const [i, page] of pages.entries()) {
    const ready = prepare(page.document, page.path, page.sources, rules)
    title ||= ready.title
    for (const m of ready.missing) missing.add(m)
    try {
      await book.add(ready, page.path, signal)
    } finally {
      ready.release()
    }
    onProgress?.((i + 1) / (pages.length + 1))
  }
  if (book.pageCount === 0) throw new UserError(NOTHING)
  title ||= pages[0].name.replace(/\.[^.]+$/, '')
  const bytes = await book.finish({ title, language: pages[0].document.documentElement.lang, pageNumbers: options.pageNumbers })
  return { blob: pdf(bytes), pages: book.pageCount, title, missing: [...missing] }
}

export async function epubToPdf(file: Blob, options: BookOptions, onProgress?: Progress, signal?: AbortSignal): Promise<PdfOut & { author: string; chapters: number }> {
  const epub = await readEpub(file)
  const book = await newBook(options.paper)
  const missing = new Set<string>()
  const rules: PrepareOptions = { print: false, plain: options.plain, before: bookBase(options), after: bookAfter(options) }
  for (const [i, chapter] of epub.chapters.entries()) {
    signal?.throwIfAborted()
    const source = /svg/.test(chapter.mime) ? svgPage(chapter) : parseMarkup(new TextDecoder().decode(chapter.bytes), chapter.path)
    if (epub.rtl && !source.documentElement.dir && /^(?:ar|he|fa|ur)\b/i.test(epub.language)) source.documentElement.dir = 'rtl'
    const ready = prepare(source, chapter.path, epub.sources, rules)
    for (const m of ready.missing) missing.add(m)
    try {
      await book.add(ready, chapter.path, signal)
    } finally {
      ready.release()
    }
    onProgress?.((i + 1) / (epub.chapters.length + 1))
  }
  if (book.pageCount === 0) throw new UserError(NOTHING)
  const bookmarks: Bookmark[] | undefined = epub.contents.length > 1 ? epub.contents : undefined
  const bytes = await book.finish({ title: epub.title, author: epub.author, language: epub.language, bookmarks, pageNumbers: options.pageNumbers })
  return { blob: pdf(bytes), pages: book.pageCount, title: epub.title, author: epub.author, chapters: epub.chapters.length, missing: [...missing] }
}

/** A page of a book can be one SVG file. */
function svgPage(file: Resource): Document {
  const doc = document.implementation.createHTMLDocument('')
  const img = doc.createElement('img')
  img.setAttribute('src', `/${file.path}`)
  img.className = 'otd-cover'
  doc.body.append(img)
  return doc
}
