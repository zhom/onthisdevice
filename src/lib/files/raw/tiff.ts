/** Reads TIFF directories (most camera RAW files are TIFF inside) and writes an Exif block. */

export interface Field {
  tag: number
  type: number
  count: number
  /** The value as stored in the file. */
  raw: Uint8Array
}

export interface Directory {
  fields: Map<number, Field>
}

export interface Tiff {
  little: boolean
  /** Main directories in order, then the sub-directories. */
  directories: Directory[]
  exif: Directory | null
  gps: Directory | null
}

const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4]
const SUB = 330
const EXIF = 34665
const GPS = 34853

export function numbers(field: Field | undefined, little: boolean): number[] {
  if (!field) return []
  const v = new DataView(field.raw.buffer, field.raw.byteOffset, field.raw.byteLength)
  const size = SIZE[field.type] ?? 0
  return Array.from({ length: field.count }, (_, i) => {
    const p = i * size
    switch (field.type) {
      case 3:
        return v.getUint16(p, little)
      case 4:
      case 13:
        return v.getUint32(p, little)
      case 8:
        return v.getInt16(p, little)
      case 9:
        return v.getInt32(p, little)
      case 5:
        return v.getUint32(p, little) / v.getUint32(p + 4, little)
      default:
        return v.getUint8(p)
    }
  })
}

export function text(field: Field | undefined): string {
  return field ? new TextDecoder().decode(field.raw).replace(/\0[\s\S]*$/, '').trim() : ''
}

/** Reads the TIFF that starts at `base`. Returns null when there is none. */
export function readTiff(b: Uint8Array, base = 0): Tiff | null {
  const order = b[base] === 0x49 && b[base + 1] === 0x49 ? true : b[base] === 0x4d && b[base + 1] === 0x4d ? false : null
  if (order === null || base + 8 > b.length) return null
  const little = order
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  // 42 is TIFF. Olympus writes "RO" or "RS" and Panasonic writes 0x55 there.
  const magic = v.getUint16(base + 2, little)
  if (![42, 0x55, 0x4f52, 0x5352].includes(magic)) return null
  const seen = new Set<number>()

  const read = (offset: number): { directory: Directory; next: number } | null => {
    const at = base + offset
    if (offset < 8 || at + 2 > b.length || seen.has(offset) || seen.size > 64) return null
    seen.add(offset)
    const count = v.getUint16(at, little)
    if (count === 0 || count > 1000 || at + 2 + count * 12 > b.length) return null
    const fields = new Map<number, Field>()
    for (let i = 0; i < count; i++) {
      const p = at + 2 + i * 12
      const tag = v.getUint16(p, little)
      const type = v.getUint16(p + 2, little)
      const n = v.getUint32(p + 4, little)
      const bytes = (SIZE[type] ?? 0) * n
      if (bytes === 0) continue
      const from = bytes <= 4 ? p + 8 : base + v.getUint32(p + 8, little)
      if (from + bytes > b.length) continue
      fields.set(tag, { tag, type, count: n, raw: b.subarray(from, from + bytes) })
    }
    const after = at + 2 + count * 12
    return { directory: { fields }, next: after + 4 <= b.length ? v.getUint32(after, little) : 0 }
  }

  const directories: Directory[] = []
  for (let offset = v.getUint32(base + 4, little); offset > 0; ) {
    const found = read(offset)
    if (!found) break
    directories.push(found.directory)
    offset = found.next
  }
  if (directories.length === 0) return null
  // Sub-directories may have their own.
  for (let i = 0; i < directories.length; i++) {
    for (const offset of numbers(directories[i].fields.get(SUB), little)) {
      const found = read(offset)
      if (found) directories.push(found.directory)
    }
  }
  const single = (tag: number): Directory | null => {
    for (const d of directories) {
      const [offset] = numbers(d.fields.get(tag), little)
      const found = offset ? read(offset) : null
      if (found) return found.directory
    }
    return null
  }
  return { little, directories, exif: single(EXIF), gps: single(GPS) }
}

/** Tags of the first directory that describe the photo. The others describe the RAW data. */
const PHOTO_TAGS = [270, 271, 272, 274, 282, 283, 296, 305, 306, 315, 33432]
/** The maker note has positions inside the old file, so it would be broken in the new one. */
const DROPPED = new Set([37500, 40965, 40962, 40963])

export interface ExifSource {
  little: boolean
  photo: Directory | null
  exif: Directory | null
  gps: Directory | null
}

export function buildExif(source: ExifSource, size: { width: number; height: number }, orientation: number): Uint8Array {
  const { little } = source
  const number = (tag: number, value: number): Field => {
    const raw = new Uint8Array(4)
    new DataView(raw.buffer).setUint32(0, value, little)
    return { tag, type: 4, count: 1, raw }
  }
  const short = (tag: number, value: number): Field => {
    const raw = new Uint8Array(2)
    new DataView(raw.buffer).setUint16(0, value, little)
    return { tag, type: 3, count: 1, raw }
  }
  const photo = PHOTO_TAGS.flatMap((tag) => (tag === 274 ? [short(274, orientation)] : (source.photo?.fields.get(tag) ?? [])))
  const exif = [...(source.exif?.fields.values() ?? [])].filter((f) => !DROPPED.has(f.tag))
  exif.push(number(40962, size.width), number(40963, size.height))
  const gps = [...(source.gps?.fields.values() ?? [])]

  const sizeOf = (fields: readonly Field[]) => 2 + fields.length * 12 + 4 + fields.reduce((n, f) => n + (f.raw.length > 4 ? f.raw.length + (f.raw.length & 1) : 0), 0)
  const links = gps.length > 0 ? 2 : 1
  const first = [...photo, ...Array.from({ length: links }, (_, i) => number(i === 0 ? EXIF : GPS, 0))]
  const exifAt = 8 + sizeOf(first)
  const gpsAt = exifAt + sizeOf(exif)
  const out = new Uint8Array(gpsAt + (gps.length > 0 ? sizeOf(gps) : 0))
  const v = new DataView(out.buffer)
  out.set(little ? [0x49, 0x49] : [0x4d, 0x4d])
  v.setUint16(2, 42, little)
  v.setUint32(4, 8, little)

  const write = (fields: Field[], at: number) => {
    fields.sort((a, b) => a.tag - b.tag)
    v.setUint16(at, fields.length, little)
    let data = at + 2 + fields.length * 12 + 4
    fields.forEach((f, i) => {
      const p = at + 2 + i * 12
      v.setUint16(p, f.tag, little)
      v.setUint16(p + 2, f.type, little)
      v.setUint32(p + 4, f.count, little)
      if (f.raw.length <= 4) out.set(f.raw, p + 8)
      else {
        v.setUint32(p + 8, data, little)
        out.set(f.raw, data)
        data += f.raw.length + (f.raw.length & 1)
      }
    })
  }
  write([...photo, number(EXIF, exifAt), ...(gps.length > 0 ? [number(GPS, gpsAt)] : [])], 8)
  write(exif, exifAt)
  if (gps.length > 0) write(gps, gpsAt)
  return out
}
