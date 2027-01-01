/**
 * Makes a web page or a book chapter ready to be laid out in a frame without scripts and without
 * the network: styles and pictures go into the document, and everything that would ask another
 * server is taken out and counted.
 */
import type { Resource, Sources } from './sources'
import { resolvePath } from './sources'

export interface Prepared {
  /** A full HTML document. */
  html: string
  /** The bytes of each picture, by the address that it has in `html`. */
  pictures: Map<string, Resource>
  /** Files that the page names and that were not given. */
  missing: Set<string>
  title: string
  release: () => void
}

export interface PrepareOptions {
  /** Use the styles that the page has for printing. */
  print: boolean
  /** Leave out the styles of the page. */
  plain: boolean
  /** CSS before and after the styles of the page. */
  before: string
  after: string
}

const NEVER = 'script, noscript, template, iframe, frame, frameset, object, embed, applet, audio, video, base, meta[http-equiv], link:not([rel~="stylesheet" i]), dialog:not([open])'
const URL_IN_CSS = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/gi

/** Turns a media query for a printer into one for the frame, and drops those for a screen. */
export function printMedia(query: string): string {
  const kept = query
    .split(',')
    .map((q) => q.trim())
    .filter((q) => q !== '' && !/^(?:only\s+)?(?:screen|speech|tv|handheld|projection)\b/i.test(q) && !/^not\s+(?:print|all)\b/i.test(q))
    .map((q) => q.replace(/^(?:only\s+)?print\b/i, 'all').replace(/^not\s+(?:screen|speech)\b/i, 'all'))
  return query.trim() === '' ? 'all' : kept.length > 0 ? kept.join(', ') : 'not all'
}

const base64 = (bytes: Uint8Array): string => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

const looksLikeSvg = (r: Resource): boolean => r.mime === 'image/svg+xml' || /<svg[\s>]/.test(new TextDecoder().decode(r.bytes.subarray(0, 600)))

export function prepare(source: Document, path: string, sources: Sources, options: PrepareOptions): Prepared {
  const pictures = new Map<string, Resource>()
  const missing = new Set<string>()
  const urls = new Map<string, string>()

  const lost = (reference: string) => {
    if (reference.trim() !== '' && !/^(?:data|about|javascript|#)/i.test(reference.trim())) missing.add(resolvePath(reference, path))
  }
  const pictureUrl = (reference: string, from: string): string | null => {
    const r = sources.find(reference, from)
    if (!r) return null
    const key = r.path || reference
    let url = urls.get(key)
    if (!url) {
      const mime = looksLikeSvg(r) ? 'image/svg+xml' : r.mime
      url = URL.createObjectURL(new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: mime }))
      urls.set(key, url)
      pictures.set(url, { ...r, mime })
    }
    return url
  }

  const css = (text: string, from: string, depth = 0): string => {
    const rules = options.print ? text.replace(/@media\s*([^{;]+)\{/gi, (_, query: string) => `@media ${printMedia(query)} {`) : text
    const joined = rules.replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?\s*([^;]*);/gi, (_, reference: string, media: string) => {
      const r = depth < 5 ? sources.find(reference, from) : null
      if (!r) {
        lost(reference)
        return ''
      }
      const inner = css(new TextDecoder().decode(r.bytes), r.path, depth + 1)
      return media.trim() ? `@media ${media.trim()} {${inner}}` : inner
    })
    // Fonts have to be data: addresses, as the site lets no other font source through.
    return joined.replace(URL_IN_CSS, (all, a?: string, b?: string, c?: string) => {
      const reference = (a ?? b ?? c ?? '').trim()
      if (reference.startsWith('#') || reference.startsWith('blob:')) return all
      if (/\.(?:woff2?|ttf|otf|eot)(?:[?#]|$)/i.test(reference) || /^data:(?:font|application)/i.test(reference)) {
        const r = sources.find(reference, from)
        return r && !/\.eot/i.test(reference) ? `url("data:font/opentype;base64,${base64(r.bytes)}")` : 'url("data:,")'
      }
      const url = pictureUrl(reference, from)
      // Styles of a site name many pictures that this page does not use. Only own files count as missing.
      if (!url && !/^(?:https?:)?\/\//i.test(reference) && !/^(?:https?|cid):/i.test(from)) lost(reference)
      return `url("${url ?? 'data:,'}")`
    })
  }

  // XHTML nodes keep their names in an HTML document, so both kinds are written the same way.
  const doc = document.implementation.createHTMLDocument('')
  const root = doc.importNode(source.documentElement, true)
  doc.replaceChild(root, doc.documentElement)
  if (!doc.head) root.prepend(doc.createElement('head'))
  const title = (source.querySelector('title')?.textContent ?? '').replace(/\s+/g, ' ').trim()

  for (const el of doc.querySelectorAll(NEVER)) el.remove()

  const media = (value: string | null): string => (options.print ? printMedia(value ?? '') : (value ?? ''))
  for (const el of doc.querySelectorAll('link, style')) {
    if (options.plain || /alternate/i.test(el.getAttribute('rel') ?? '')) {
      el.remove()
      continue
    }
    const style = doc.createElement('style')
    if (el.localName === 'link') {
      const reference = el.getAttribute('href') ?? ''
      const r = sources.find(reference, path)
      if (!r) {
        lost(reference)
        el.remove()
        continue
      }
      style.textContent = css(new TextDecoder().decode(r.bytes), r.path)
    } else style.textContent = css(el.textContent ?? '', path)
    const query = media(el.getAttribute('media'))
    if (query && query !== 'all') style.media = query
    el.replaceWith(style)
  }

  for (const el of doc.querySelectorAll('*')) {
    for (const name of el.getAttributeNames()) if (/^on/i.test(name)) el.removeAttribute(name)
    const own = el.getAttribute('style')
    if (options.plain) el.removeAttribute('style')
    else if (own && /url\(/i.test(own)) el.setAttribute('style', css(own, path))
  }
  for (const el of doc.querySelectorAll('picture > source')) el.remove()

  for (const image of doc.querySelectorAll('image')) {
    const reference = image.getAttribute('href') ?? image.getAttribute('xlink:href') ?? image.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? ''
    const r = sources.find(reference, path)
    if (!r) lost(reference)
    const svg = image.closest('svg')
    // Covers of books are often one picture inside an SVG. As a normal picture they stay sharp.
    if (r && svg && svg.querySelectorAll('*').length === 1) {
      const img = doc.createElement('img')
      img.src = pictureUrl(reference, path) ?? ''
      img.className = 'otd-cover'
      svg.replaceWith(img)
      continue
    }
    image.removeAttribute('xlink:href')
    image.removeAttributeNS('http://www.w3.org/1999/xlink', 'href')
    if (r) image.setAttribute('href', `data:${r.mime};base64,${base64(r.bytes)}`)
    else image.removeAttribute('href')
  }

  for (const img of doc.querySelectorAll('img:not(.otd-cover)')) {
    const sets = (img.getAttribute('srcset') ?? img.getAttribute('data-srcset') ?? '').split(',').map((s) => s.trim().split(/\s+/)[0])
    const references = [img.getAttribute('src'), img.getAttribute('data-src'), ...sets].filter((s): s is string => Boolean(s))
    let url: string | null = null
    // Pages that load pictures late have a tiny stand-in in src and the picture in data-src.
    const late = img.getAttribute('data-src')
    for (const reference of late ? [late, ...references] : references) if ((url = pictureUrl(reference, path))) break
    if (!url && references.length > 0) lost(references[0])
    for (const name of ['srcset', 'data-srcset', 'sizes', 'loading', 'src']) img.removeAttribute(name)
    if (url) img.setAttribute('src', url)
  }

  // Form fields draw their text themselves. As normal boxes, their text goes into the PDF.
  for (const field of doc.querySelectorAll('input, textarea, select')) {
    const type = field.getAttribute('type')?.toLowerCase() ?? 'text'
    if (field.localName === 'input' && (type === 'hidden' || type === 'image' || type === 'file')) {
      field.remove()
      continue
    }
    const span = doc.createElement('span')
    span.className = field.className
    const own = field.getAttribute('style')
    if (own) span.setAttribute('style', own)
    if (type === 'checkbox' || type === 'radio') {
      span.textContent = field.hasAttribute('checked') ? (type === 'radio' ? '●' : '☑') : type === 'radio' ? '○' : '☐'
    } else {
      span.classList.add('otd-field')
      const chosen = field.localName === 'select' ? (field.querySelector('option[selected]') ?? field.querySelector('option')) : null
      const value = field.localName === 'textarea' ? field.textContent : field.localName === 'select' ? chosen?.textContent : type === 'password' ? '' : (field.getAttribute('value') ?? field.getAttribute('placeholder'))
      span.textContent = value?.trim() || '\u00a0'
    }
    field.replaceWith(span)
  }

  const add = (text: string, first: boolean) => {
    const style = doc.createElement('style')
    style.textContent = text
    if (first) doc.head.prepend(style)
    else doc.documentElement.append(style)
  }
  add(options.before, true)
  add(options.after, false)

  return {
    html: `<!DOCTYPE html>${doc.documentElement.outerHTML}`,
    pictures,
    missing,
    title,
    release: () => {
      for (const url of urls.values()) URL.revokeObjectURL(url)
    },
  }
}
