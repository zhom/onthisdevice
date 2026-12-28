/** Reads TAR files (ustar, GNU and pax names) and GZIP, alone or together. */
import { Gunzip } from 'fflate'
import { UserError } from '../jobs'
import { BlobSink, CHUNK, readRange } from './chunks'
import { crc32 } from './crc32'
import { cleanName, isMacExtra } from './names'
import { isLarge, type ArchiveEntry, type ArchiveNotice, type OpenArchive } from './types'

const text = (bytes: Uint8Array): string => {
  const end = bytes.indexOf(0)
  return new TextDecoder().decode(end < 0 ? bytes : bytes.subarray(0, end))
}

/** Octal text, or big-endian binary when the first bit is set (GNU, sizes above 8 GB). */
function number(bytes: Uint8Array): number {
  if (bytes[0] & 0x80) return bytes.subarray(1).reduce((n, b) => n * 256 + b, 0)
  const n = parseInt(text(bytes).trim() || '0', 8)
  return Number.isFinite(n) ? n : 0
}

export function isTarHeader(h: Uint8Array): boolean {
  if (h.length < 512) return false
  let sum = 0
  for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : h[i]
  return h[0] !== 0 && number(h.subarray(148, 156)) === sum
}

/** "27 path=folder/name\n…" to a map. */
function paxRecords(bytes: Uint8Array): Map<string, string> {
  const map = new Map<string, string>()
  let p = 0
  while (p < bytes.length) {
    const space = bytes.indexOf(32, p)
    const length = space < 0 ? NaN : Number(new TextDecoder().decode(bytes.subarray(p, space)))
    if (!Number.isInteger(length) || length <= space - p) break
    const record = new TextDecoder().decode(bytes.subarray(space + 1, p + length - 1))
    const eq = record.indexOf('=')
    if (eq > 0) map.set(record.slice(0, eq), record.slice(eq + 1))
    p += length
  }
  return map
}

export async function openTar(file: Blob, packedSize = file.size, format: 'tar' | 'tar.gz' = 'tar'): Promise<OpenArchive> {
  const entries: ArchiveEntry[] = []
  const starts: number[] = []
  const notices = new Set<ArchiveNotice>()
  let longName: string | null = null
  let pax = new Map<string, string>()
  let at = 0
  while (at + 512 <= file.size) {
    const h = await readRange(file, at, at + 512)
    if (h.every((b) => b === 0)) break
    if (!isTarHeader(h)) {
      if (entries.length === 0) throw new UserError('This is not a TAR file, or its start is damaged.')
      notices.add('truncated')
      break
    }
    const type = String.fromCharCode(h[156] || 48)
    let size = number(h.subarray(124, 136))
    const start = at + 512
    if (type === 'L' || type === 'x' || type === 'g' || type === 'K') {
      if (size > 1024 * 1024) throw new UserError('A name in this TAR file is longer than 1 MB. The file is damaged.')
      const body = await readRange(file, start, start + size)
      if (type === 'L') longName = text(body)
      if (type === 'x') pax = paxRecords(body)
      at = start + Math.ceil(size / 512) * 512
      continue
    }
    size = Number(pax.get('size') ?? size)
    const ustar = text(h.subarray(257, 262)) === 'ustar'
    const prefix = ustar && h[263] === 48 ? text(h.subarray(345, 500)) : ''
    const short = text(h.subarray(0, 100))
    const raw = pax.get('path') ?? longName ?? (prefix ? `${prefix}/${short}` : short)
    const isDir = type === '5' || raw.endsWith('/')
    const name = cleanName(isDir && !raw.endsWith('/') ? `${raw}/` : raw)
    const mtime = Number(pax.get('mtime') ?? number(h.subarray(136, 148)))
    const isFile = type === '0' || type === '7'
    if (!isFile) size = isDir ? 0 : size
    // "./" is the folder itself.
    if (name.path !== '' && (isFile || isDir || type === '1' || type === '2')) {
      if (name.changed && !isMacExtra(name.path)) notices.add('renamed')
      const cut = isFile && start + size > file.size
      if (cut) notices.add('truncated')
      else {
        entries.push({ id: entries.length, path: name.path, isDir, size: isFile ? size : 0, packedSize: isFile ? size : 0, modified: Number.isFinite(mtime) ? mtime * 1000 : 0, blocked: isFile || isDir ? null : 'link' })
        starts.push(start)
      }
    }
    longName = null
    pax = new Map()
    at = start + (isFile ? Math.ceil(size / 512) * 512 : 0)
  }
  const totalSize = entries.reduce((n, e) => n + e.size, 0)
  if (isLarge(totalSize, packedSize)) notices.add('large')
  return {
    info: { format, entries, totalSize, notices: [...notices] },
    async extract(id) {
      const entry = entries[id]
      if (!entry || entry.isDir) throw new Error('No such file in the archive')
      if (entry.blocked) throw new UserError('This entry is a link to another file and has no content of its own.')
      return file.slice(starts[id], starts[id] + entry.size)
    },
  }
}

/** The most a .gz file may unpack to: 8 GB, or 2 GB when it grows more than 200 times. */
const GZ_LIMIT = 8 * 1024 ** 3
const GZ_SUSPECT = 2 * 1024 ** 3

export async function gunzip(file: Blob, onProgress?: (fraction: number) => void): Promise<Blob> {
  const sink = new BlobSink()
  let members = 1
  let crc = 0
  const stream = new Gunzip((data) => {
    crc = crc32(data, crc)
    sink.write(data)
    if (sink.size > GZ_LIMIT || (sink.size > GZ_SUSPECT && sink.size > file.size * 200)) {
      throw new UserError('This file unpacks to an extreme size, so the page stopped. It can be a file that is built to fill a disk.')
    }
  })
  stream.onmember = () => {
    members++
  }
  const damaged = 'This GZ file is damaged or incomplete. Download it again.'
  try {
    for (let at = 0; at < file.size; at += CHUNK) {
      const piece = await readRange(file, at, Math.min(file.size, at + CHUNK))
      for (let i = 0; i < piece.length; i += 65_536) stream.push(piece.subarray(i, i + 65_536), at + i + 65_536 >= file.size)
      onProgress?.(Math.min(1, (at + piece.length) / file.size))
    }
  } catch (err) {
    throw err instanceof UserError ? err : new UserError(damaged)
  }
  if (members === 1) {
    const end = new DataView((await readRange(file, file.size - 8, file.size)).buffer)
    if (end.getUint32(0, true) !== crc || end.getUint32(4, true) !== sink.size % 2 ** 32) throw new UserError(damaged)
  }
  return sink.toBlob()
}

/** The name stored in a GZIP header, or null. */
export function gzipName(head: Uint8Array): string | null {
  if (!(head[3] & 8)) return null
  let p = 10
  if (head[3] & 4) p += 2 + head[p] + head[p + 1] * 256
  const end = head.indexOf(0, p)
  if (end <= p) return null
  return Array.from(head.subarray(p, end), (b) => String.fromCharCode(b)).join('')
}
