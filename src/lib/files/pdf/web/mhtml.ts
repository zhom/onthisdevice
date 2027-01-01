/** Reads a web page that a browser saved as one file (.mhtml, .mht). */
import type { Resource } from './sources'

const text = new TextDecoder('latin1')

function headersOf(block: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of block.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const at = line.indexOf(':')
    if (at > 0) out.set(line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim())
  }
  return out
}

const bytesOf = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff)

function decode(body: string, encoding: string): Uint8Array {
  if (encoding === 'base64') {
    try {
      return bytesOf(atob(body.replace(/[^A-Za-z0-9+/=]/g, '')))
    } catch {
      return new Uint8Array(0)
    }
  }
  if (encoding === 'quoted-printable') return bytesOf(body.replace(/=[ \t]*\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16))))
  return bytesOf(body)
}

export interface Mhtml {
  page: Resource
  charset: string
  files: Resource[]
}

/** Null when the file has no HTML part. */
export function readMhtml(bytes: Uint8Array): Mhtml | null {
  const all = text.decode(bytes)
  const cut = /\r?\n\r?\n/.exec(all)
  if (!cut) return null
  const head = headersOf(all.slice(0, cut.index))
  const type = head.get('content-type') ?? ''
  const boundary = /boundary="?([^";]+)"?/i.exec(type)?.[1]
  const files: Resource[] = []
  let page: Resource | null = null
  let charset = ''
  const take = (headers: Map<string, string>, body: string) => {
    const kind = headers.get('content-type') ?? 'text/plain'
    const mime = kind.split(';')[0].trim().toLowerCase()
    const file: Resource = { path: headers.get('content-location') ?? '', bytes: decode(body, (headers.get('content-transfer-encoding') ?? '').toLowerCase()), mime }
    files.push(file)
    const id = headers.get('content-id')?.replace(/^<|>$/g, '')
    if (id) files.push({ ...file, path: `cid:${id}` })
    if (!page && (mime === 'text/html' || mime === 'application/xhtml+xml')) {
      page = file
      charset = /charset="?([^";]+)"?/i.exec(kind)?.[1] ?? ''
    }
  }
  if (!boundary) take(head, all.slice(cut.index + cut[0].length))
  else {
    for (const raw of all.split(`--${boundary}`).slice(1)) {
      if (raw.startsWith('--')) break
      const part = raw.replace(/^\r?\n/, '').replace(/\r?\n$/, '')
      const split = /\r?\n\r?\n/.exec(part)
      if (split) take(headersOf(part.slice(0, split.index)), part.slice(split.index + split[0].length))
    }
  }
  return page ? { page, charset, files } : null
}
