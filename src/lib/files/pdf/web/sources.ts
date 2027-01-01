/** The files that belong to a web page or a book, found by the addresses in the HTML and the CSS. */

export interface Resource {
  /** The full path or address. Addresses inside the file start from here. */
  path: string
  bytes: Uint8Array
  mime: string
}

export interface Sources {
  /** `from` is the path of the file that has the reference. */
  find(reference: string, from: string): Resource | null
}

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon',
  css: 'text/css', htm: 'text/html', html: 'text/html', xhtml: 'application/xhtml+xml', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2',
}
export const typeOf = (path: string): string => TYPES[/\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? ''] ?? 'application/octet-stream'

const decoded = (s: string): string => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** "a/b/c.html" and "../img/x.png?v=2#top" give "a/img/x.png". Full addresses stay as they are. */
export function resolvePath(reference: string, from: string): string {
  const clean = reference.trim().replace(/#.*$/, '')
  if (/^[a-z][a-z0-9+.-]*:/i.test(clean)) return clean
  if (clean.startsWith('//')) return `https:${clean}`
  if (/^https?:/i.test(from)) {
    try {
      return new URL(clean, from).href
    } catch {
      return clean
    }
  }
  const path = decoded(clean.replace(/\?.*$/, '')).replace(/\\/g, '/')
  if (path === '') return from
  const parts = path.startsWith('/') ? [] : from.split('/').slice(0, -1)
  for (const part of path.split('/')) {
    if (part === '..') parts.pop()
    else if (part !== '.' && part !== '') parts.push(part)
  }
  return parts.join('/')
}

function fromDataUrl(url: string): Resource | null {
  const m = /^data:([^,;]*)((?:;[^,;]*)*),/i.exec(url)
  if (!m) return null
  const body = url.slice(m[0].length)
  try {
    const text = /;base64/i.test(m[2]) ? atob(decoded(body).replace(/\s+/g, '')) : unescape(body)
    return { path: '', bytes: Uint8Array.from(text, (c) => c.charCodeAt(0)), mime: m[1].toLowerCase() || 'text/plain' }
  } catch {
    return null
  }
}

/**
 * Files by path. When the path does not lead to a file, a file with the same name counts: people
 * choose a page and its pictures without their folders.
 */
export function sourcesFrom(files: Iterable<Resource>): Sources {
  const byPath = new Map<string, Resource>()
  const byName = new Map<string, Resource>()
  for (const f of files) {
    byPath.set(f.path, f)
    const name = f.path.split('/').pop()?.toLowerCase() ?? ''
    if (!byName.has(name)) byName.set(name, f)
  }
  const remote = (path: string) => /^[a-z][a-z0-9+.-]*:/i.test(path)
  return {
    find(reference, from) {
      if (/^data:/i.test(reference.trim())) return fromDataUrl(reference.trim())
      const path = resolvePath(reference, from)
      const exact = byPath.get(path) ?? byPath.get(path.replace(/\?.*$/, ''))
      if (exact || remote(path)) return exact ?? null
      return byName.get(path.split('/').pop()?.toLowerCase() ?? '') ?? null
    },
  }
}
