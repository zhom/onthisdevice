/** Writes ZIP files with UTF-8 names, UTC times and ZIP64 records where the sizes need them. */
import { Deflate } from 'fflate'
import { BlobSink, CHUNK, readRange } from './chunks'
import { crc32 } from './crc32'

export interface ZipInput {
  path: string
  file: Blob
  /** Milliseconds since 1970. */
  modified: number
}

/** 0 stores the files as they are; 9 is the smallest and slowest. */
export type ZipLevel = 0 | 1 | 6 | 9

const MAX32 = 0xffffffff

function bytes(size: number, fill: (v: DataView) => void): Uint8Array {
  const b = new Uint8Array(size)
  fill(new DataView(b.buffer))
  return b
}

function dosDate(ms: number): { time: number; date: number } {
  const d = new Date(ms)
  const year = Math.min(2107, Math.max(1980, d.getFullYear()))
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }
}

/** JPG, MP4, ZIP and similar files do not get smaller, so they are stored. */
async function shrinks(file: Blob): Promise<boolean> {
  if (file.size === 0) return false
  const middle = Math.max(0, Math.floor(file.size / 2) - 32_768)
  const sample = await readRange(file, middle, middle + 65_536)
  let size = 0
  const deflate = new Deflate({ level: 1 }, (d) => {
    size += d.length
  })
  deflate.push(sample, true)
  return size < sample.length * 0.97
}

interface Packed {
  data: Blob
  crc: number
  method: 0 | 8
}

async function pack(file: Blob, level: ZipLevel, onBytes: (n: number) => void): Promise<Packed> {
  const deflated = level > 0 && (await shrinks(file))
  const sink = new BlobSink()
  const deflate = deflated ? new Deflate({ level: level as 1 | 6 | 9 }, (d) => sink.write(d)) : null
  let crc = 0
  for (let at = 0; at < file.size; at += CHUNK) {
    const piece = await readRange(file, at, Math.min(file.size, at + CHUNK))
    crc = crc32(piece, crc)
    deflate?.push(piece, at + CHUNK >= file.size)
    onBytes(piece.length)
  }
  return { data: deflated ? sink.toBlob() : file, crc, method: deflated ? 8 : 0 }
}

export async function writeZip(inputs: readonly ZipInput[], level: ZipLevel, onProgress?: (fraction: number, path: string) => void): Promise<Blob> {
  const total = Math.max(1, inputs.reduce((n, i) => n + i.file.size, 0))
  const out = new BlobSink()
  const directory: Uint8Array[] = []
  let done = 0
  for (const input of inputs) {
    const name = new TextEncoder().encode(input.path)
    const packed = await pack(input.file, level, (n) => {
      done += n
      onProgress?.(done / total, input.path)
    })
    const { time, date } = dosDate(input.modified)
    const size = input.file.size
    const packedSize = packed.data.size
    const offset = out.size
    const bigSizes = size >= MAX32 || packedSize >= MAX32
    const bigOffset = offset >= MAX32
    const seconds = Math.max(-(2 ** 31), Math.min(2 ** 31 - 1, Math.floor(input.modified / 1000)))
    const stamp = bytes(9, (v) => {
      v.setUint16(0, 0x5455, true)
      v.setUint16(2, 5, true)
      v.setUint8(4, 1)
      v.setInt32(5, seconds, true)
    })
    const zip64 = (withOffset: boolean): Uint8Array => {
      const values = [...(bigSizes ? [size, packedSize] : []), ...(withOffset && bigOffset ? [offset] : [])]
      if (values.length === 0) return new Uint8Array(0)
      return bytes(4 + values.length * 8, (v) => {
        v.setUint16(0, 1, true)
        v.setUint16(2, values.length * 8, true)
        values.forEach((n, i) => v.setBigUint64(4 + i * 8, BigInt(n), true))
      })
    }
    // The fields that the local header and the directory record share, 26 bytes.
    const shared = (v: DataView, p: number, extraLength: number) => {
      v.setUint16(p, bigSizes || bigOffset ? 45 : 20, true)
      v.setUint16(p + 2, 0x0800, true)
      v.setUint16(p + 4, packed.method, true)
      v.setUint16(p + 6, time, true)
      v.setUint16(p + 8, date, true)
      v.setUint32(p + 10, packed.crc, true)
      v.setUint32(p + 14, bigSizes ? MAX32 : packedSize, true)
      v.setUint32(p + 18, bigSizes ? MAX32 : size, true)
      v.setUint16(p + 22, name.length, true)
      v.setUint16(p + 24, extraLength, true)
    }
    const localExtra = zip64(false)
    out.write(
      bytes(30, (v) => {
        v.setUint32(0, 0x04034b50, true)
        shared(v, 4, localExtra.length + stamp.length)
      }),
    )
    out.write(name)
    out.write(localExtra)
    out.write(stamp)
    out.append(packed.data)
    const extra = zip64(true)
    directory.push(
      bytes(46, (v) => {
        v.setUint32(0, 0x02014b50, true)
        v.setUint16(4, (3 << 8) | 45, true)
        shared(v, 6, extra.length + stamp.length)
        v.setUint32(38, 0o100644 * 65536, true)
        v.setUint32(42, bigOffset ? MAX32 : offset, true)
      }),
      name,
      extra,
      stamp,
    )
  }
  const start = out.size
  for (const d of directory) out.write(d)
  const size = out.size - start
  const count = inputs.length
  if (start >= MAX32 || size >= MAX32 || count >= 0xffff) {
    const record = out.size
    out.write(
      bytes(76, (v) => {
        v.setUint32(0, 0x06064b50, true)
        v.setBigUint64(4, 44n, true)
        v.setUint16(12, 45, true)
        v.setUint16(14, 45, true)
        v.setBigUint64(24, BigInt(count), true)
        v.setBigUint64(32, BigInt(count), true)
        v.setBigUint64(40, BigInt(size), true)
        v.setBigUint64(48, BigInt(start), true)
        v.setUint32(56, 0x07064b50, true)
        v.setBigUint64(64, BigInt(record), true)
        v.setUint32(72, 1, true)
      }),
    )
  }
  out.write(
    bytes(22, (v) => {
      v.setUint32(0, 0x06054b50, true)
      v.setUint16(8, Math.min(count, 0xffff), true)
      v.setUint16(10, Math.min(count, 0xffff), true)
      v.setUint32(12, Math.min(size, MAX32), true)
      v.setUint32(16, Math.min(start, MAX32), true)
    }),
  )
  return out.toBlob('application/zip')
}
