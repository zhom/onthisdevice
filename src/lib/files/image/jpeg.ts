/** Reads the structure of JPEG data and puts metadata into it without touching the picture. */

export interface JpegInfo {
  width: number
  height: number
  /** Position after the end marker. */
  end: number
  /** The Exif block after "Exif\0\0", when the JPEG has one. */
  exif: Uint8Array | null
}

const SEGMENT_START = (m: number): boolean => m >= 0xc0 && m <= 0xfe && m !== 0xd8 && m !== 0xd9 && !(m >= 0xd0 && m <= 0xd7)

/** Checks for a complete lossy JPEG with 8 bits per channel at `start`. Lossless JPEG (sensor data) gives null. */
export function readJpeg(b: Uint8Array, start: number): JpegInfo | null {
  if (b[start] !== 0xff || b[start + 1] !== 0xd8) return null
  let p = start + 2
  let width = 0
  let height = 0
  let exif: Uint8Array | null = null
  while (p + 2 <= b.length) {
    if (b[p] !== 0xff) return null
    const marker = b[p + 1]
    if (marker === 0xff) {
      p++
      continue
    }
    if (marker === 0xd9) return width > 0 ? { width, height, end: p + 2, exif } : null
    if (!SEGMENT_START(marker) || p + 4 > b.length) return null
    const length = (b[p + 2] << 8) | b[p + 3]
    if (length < 2 || p + 2 + length > b.length) return null
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xcc && marker !== 0xc8) {
      if (marker > 0xc2 || b[p + 4] !== 8) return null
      height = (b[p + 5] << 8) | b[p + 6]
      width = (b[p + 7] << 8) | b[p + 8]
      const parts = b[p + 9]
      if (width === 0 || height === 0 || (parts !== 1 && parts !== 3) || length !== 8 + parts * 3) return null
    }
    if (marker === 0xe1 && !exif && b[p + 4] === 0x45 && b[p + 5] === 0x78 && b[p + 6] === 0x69 && b[p + 7] === 0x66 && b[p + 8] === 0) exif = b.subarray(p + 10, p + 2 + length)
    p += 2 + length
    if (marker === 0xda) {
      if (width === 0) return null
      // Picture data runs to the next marker that is neither a stuffed zero nor a restart.
      for (;;) {
        p = b.indexOf(0xff, p)
        if (p < 0 || p + 1 >= b.length) return null
        const next = b[p + 1]
        if (next === 0 || (next >= 0xd0 && next <= 0xd7)) p += 2
        else break
      }
    }
  }
  return null
}

const segment = (marker: number, id: string, body: Uint8Array, prefix: number[] = []): Uint8Array => {
  const out = new Uint8Array(4 + id.length + prefix.length + body.length)
  const length = out.length - 2
  out.set([0xff, marker, length >> 8, length & 255])
  for (let i = 0; i < id.length; i++) out[4 + i] = id.charCodeAt(i)
  out.set(prefix, 4 + id.length)
  out.set(body, 4 + id.length + prefix.length)
  return out
}

/** The JPEG with this Exif block instead of its own. */
export function withExif(jpeg: Uint8Array, exif: Uint8Array): Uint8Array<ArrayBuffer>[] {
  const out: Uint8Array[] = [jpeg.subarray(0, 2)]
  let p = 2
  // JFIF comes first when it is there.
  if (jpeg[p] === 0xff && jpeg[p + 1] === 0xe0) {
    const end = p + 2 + ((jpeg[p + 2] << 8) | jpeg[p + 3])
    out.push(jpeg.subarray(p, end))
    p = end
  }
  if (exif.length < 65_000) out.push(segment(0xe1, 'Exif\0\0', exif))
  while (jpeg[p] === 0xff && jpeg[p + 1] >= 0xe0 && jpeg[p + 1] <= 0xef) {
    const end = p + 2 + ((jpeg[p + 2] << 8) | jpeg[p + 3])
    const isExif = jpeg[p + 1] === 0xe1 && jpeg[p + 4] === 0x45 && jpeg[p + 5] === 0x78
    if (!isExif) out.push(jpeg.subarray(p, end))
    p = end
  }
  out.push(jpeg.subarray(p))
  return out.map((part) => part.slice())
}

/** The JPEG with an ICC color profile, in as many segments as it needs. */
export function withJpegProfile(jpeg: Uint8Array, profile: Uint8Array): Uint8Array<ArrayBuffer>[] {
  const size = 65_000
  const count = Math.ceil(profile.length / size)
  if (count === 0 || count > 255) return [jpeg.slice()]
  let p = 2
  if (jpeg[p] === 0xff && jpeg[p + 1] === 0xe0) p += 2 + ((jpeg[p + 2] << 8) | jpeg[p + 3])
  const parts = Array.from({ length: count }, (_, i) => segment(0xe2, 'ICC_PROFILE\0', profile.subarray(i * size, (i + 1) * size), [i + 1, count]))
  return [jpeg.subarray(0, p), ...parts, jpeg.subarray(p)].map((part) => part.slice())
}
