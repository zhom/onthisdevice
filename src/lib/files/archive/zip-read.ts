/**
 * Reads ZIP files (also ZIP64) from the directory at the end of the file, without unpacking
 * anything first. Guards: entries that share the same bytes are refused, an entry may not
 * unpack to more than the size it declares, and the CRC of every entry is checked.
 */
import { Inflate } from 'fflate'
import { UserError } from '../jobs'
import { BlobSink, CHUNK, readRange } from './chunks'
import { crc32 } from './crc32'
import { cleanName, isMacExtra } from './names'
import { isLarge, type ArchiveEntry, type ArchiveNotice, type OpenArchive } from './types'

const CP437 =
  'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0'

/** UTF-8 when the bytes are valid UTF-8, else the DOS character set that old ZIP tools use. */
export function decodeName(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return Array.from(bytes, (b) => (b < 128 ? String.fromCharCode(b) : CP437[b - 128])).join('')
  }
}

/** Local time. Midnight on the first day of 1980 means that the tool wrote no date. */
const dosTime = (time: number, date: number): number =>
  date === 0 || (date === 0x21 && time === 0) ? 0 : new Date(1980 + (date >> 9), ((date >> 5) & 15) - 1, date & 31, time >> 11, (time >> 5) & 63, (time & 31) * 2).getTime()

interface ZipItem extends ArchiveEntry {
  offset: number
  method: number
  crc: number
}

const BROKEN = 'This ZIP file is damaged or incomplete. Download it again, or ask for a new copy.'
const OVERLAP = 'Entries in this ZIP share the same data, which is how ZIP bombs are made. The page does not open it.'

interface Directory {
  offset: number
  size: number
  count: number
  /** Bytes in front of the ZIP, for example in a self-extracting file. */
  shift: number
}

async function findDirectory(file: Blob): Promise<Directory> {
  const tailStart = Math.max(0, file.size - 65_557)
  const tail = await readRange(file, tailStart, file.size)
  const v = new DataView(tail.buffer)
  let at = -1
  for (let i = tail.length - 22; i >= 0; i--) {
    if (v.getUint32(i, true) === 0x06054b50 && i + 22 + v.getUint16(i + 20, true) <= tail.length) {
      at = i
      break
    }
  }
  if (at < 0) throw new UserError(BROKEN)
  let count = v.getUint16(at + 10, true)
  let size = v.getUint32(at + 12, true)
  let offset = v.getUint32(at + 16, true)
  let end = tailStart + at
  if (count === 0xffff || size === 0xffffffff || offset === 0xffffffff) {
    const loc = at - 20
    if (loc >= 0 && v.getUint32(loc, true) === 0x07064b50) {
      const recordAt = Number(v.getBigUint64(loc + 8, true))
      const record = await readRange(file, recordAt, recordAt + 56)
      const r = new DataView(record.buffer)
      if (record.length < 56 || r.getUint32(0, true) !== 0x06064b50) throw new UserError(BROKEN)
      count = Number(r.getBigUint64(32, true))
      size = Number(r.getBigUint64(40, true))
      offset = Number(r.getBigUint64(48, true))
      end = recordAt
    }
  }
  const shift = end - size - offset
  if (shift < 0 || !Number.isSafeInteger(offset + size)) throw new UserError(BROKEN)
  return { offset: offset + shift, size, count, shift }
}

function readItems(dir: Uint8Array<ArrayBuffer>, count: number, shift: number): { items: ZipItem[]; renamed: boolean } {
  const v = new DataView(dir.buffer)
  const items: ZipItem[] = []
  let renamed = false
  let p = 0
  for (let id = 0; id < count; id++) {
    if (p + 46 > dir.length || v.getUint32(p, true) !== 0x02014b50) throw new UserError(BROKEN)
    const flags = v.getUint16(p + 8, true)
    const method = v.getUint16(p + 10, true)
    const nameLength = v.getUint16(p + 28, true)
    const extraLength = v.getUint16(p + 30, true)
    const commentLength = v.getUint16(p + 32, true)
    let packedSize = v.getUint32(p + 20, true)
    let size = v.getUint32(p + 24, true)
    let offset = v.getUint32(p + 42, true)
    let modified = dosTime(v.getUint16(p + 12, true), v.getUint16(p + 14, true))
    const nameBytes = dir.subarray(p + 46, p + 46 + nameLength)
    let raw = decodeName(nameBytes)

    let x = p + 46 + nameLength
    const extraEnd = x + extraLength
    if (extraEnd + commentLength > dir.length) throw new UserError(BROKEN)
    while (x + 4 <= extraEnd) {
      const tag = v.getUint16(x, true)
      const length = v.getUint16(x + 2, true)
      let f = x + 4
      const fEnd = Math.min(extraEnd, f + length)
      if (tag === 0x0001) {
        const next = () => {
          if (f + 8 > fEnd) throw new UserError(BROKEN)
          const n = Number(v.getBigUint64(f, true))
          f += 8
          return n
        }
        if (size === 0xffffffff) size = next()
        if (packedSize === 0xffffffff) packedSize = next()
        if (offset === 0xffffffff) offset = next()
      } else if (tag === 0x5455 && fEnd - f >= 5 && dir[f] & 1) {
        modified = v.getInt32(f + 1, true) * 1000
      } else if (tag === 0x7075 && fEnd - f > 5 && v.getUint32(f + 1, true) === crc32(nameBytes)) {
        raw = new TextDecoder().decode(dir.subarray(f + 5, fEnd))
      }
      x = f > fEnd ? f : x + 4 + length
    }

    const name = cleanName(raw)
    if (name.changed && !isMacExtra(name.path)) renamed = true
    const unixLink = dir[p + 5] === 3 && ((v.getUint32(p + 38, true) >>> 28) & 15) === 10
    const isDir = name.path.endsWith('/') || name.path === ''
    if (name.path !== '') {
      items.push({
        id: items.length,
        path: name.path,
        isDir,
        size,
        packedSize,
        modified,
        blocked: flags & 1 ? 'encrypted' : unixLink ? 'link' : method !== 0 && method !== 8 ? 'method' : null,
        offset: offset + shift,
        method,
        crc: v.getUint32(p + 16, true),
      })
    }
    p = extraEnd + commentLength
  }
  return { items, renamed }
}

/** Honest archives store each entry once, one after another. */
function refuseOverlap(items: readonly ZipItem[], directoryAt: number): void {
  const sorted = [...items].sort((a, b) => a.offset - b.offset)
  let end = 0
  for (const item of sorted) {
    if (item.offset < end) throw new UserError(OVERLAP)
    end = item.offset + 30 + item.packedSize
  }
  if (end > directoryAt) throw new UserError(BROKEN)
}

export async function openZip(file: Blob): Promise<OpenArchive> {
  const directory = await findDirectory(file)
  const bytes = await readRange(file, directory.offset, directory.offset + directory.size)
  const { items, renamed } = readItems(bytes, directory.count, directory.shift)
  refuseOverlap(items, directory.offset)

  const totalSize = items.reduce((n, i) => n + i.size, 0)
  const notices: ArchiveNotice[] = []
  if (renamed) notices.push('renamed')
  if (items.some((i) => i.blocked === 'encrypted')) notices.push('encrypted')
  if (isLarge(totalSize, file.size)) notices.push('large')

  return {
    info: { format: 'zip', totalSize, notices, entries: items.map(({ offset: _o, method: _m, crc: _c, ...entry }) => entry) },
    async extract(id, onBytes) {
      const item = items[id]
      if (!item || item.isDir) throw new Error('No such file in the archive')
      if (item.blocked === 'encrypted') throw new UserError('This file is locked with a password. The page cannot open password-protected ZIP files.')
      if (item.blocked === 'link') throw new UserError('This entry is a link to another file and has no content of its own.')
      if (item.blocked === 'method') throw new UserError(`This file uses compression method ${item.method}, which this page cannot unpack. Use 7-Zip or a similar program.`)
      const header = await readRange(file, item.offset, item.offset + 30)
      const h = new DataView(header.buffer)
      if (header.length < 30 || h.getUint32(0, true) !== 0x04034b50) throw new UserError(BROKEN)
      const start = item.offset + 30 + h.getUint16(26, true) + h.getUint16(28, true)
      const end = start + item.packedSize
      const sink = new BlobSink()
      let crc = 0
      const take = (data: Uint8Array) => {
        if (sink.size + data.length > item.size) throw new UserError('This file unpacks to more than the size in its header, so the page stopped. The archive is damaged or built to fill a disk.')
        crc = crc32(data, crc)
        sink.write(data)
        onBytes?.(sink.size)
      }
      if (item.method === 0) {
        for (let at = start; at < end; at += CHUNK) take(await readRange(file, at, Math.min(end, at + CHUNK)))
      } else {
        const inflate = new Inflate(take)
        try {
          // Small steps: one step can grow a thousand times, and the size check runs after each.
          for (let at = start; at < end; at += CHUNK) {
            const piece = await readRange(file, at, Math.min(end, at + CHUNK))
            for (let i = 0; i < piece.length; i += 65_536) inflate.push(piece.subarray(i, i + 65_536), at + i + 65_536 >= end)
          }
        } catch (err) {
          throw err instanceof UserError ? err : new UserError(BROKEN)
        }
      }
      if (sink.size !== item.size || crc !== item.crc) throw new UserError('The check sum of this file does not match, so its content is damaged. Download the archive again.')
      return sink.toBlob()
    },
  }
}
