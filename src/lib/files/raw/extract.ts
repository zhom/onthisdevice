/**
 * Finds the largest JPEG preview inside a camera RAW file. The search goes through the bytes, so
 * it does not depend on where each maker puts the preview. The TIFF directories supply the photo
 * data and show which JPEG blocks are sensor data.
 */
import { UserError } from '../jobs'
import { readJpeg, withExif, type JpegInfo } from '../image/jpeg'
import { buildExif, numbers, readTiff, text, type Directory, type ExifSource, type Tiff } from './tiff'

export interface RawPreview {
  /** The JPEG in pieces, ready for a Blob. */
  jpeg: Uint8Array<ArrayBuffer>[]
  width: number
  height: number
  /** Exif orientation of the result, 1 to 8. */
  orientation: number
  camera: string
  /** Size of the RAW picture when the file states it. */
  sensor: { width: number; height: number } | null
}

const MODE = 262
const SENSOR_MODES = new Set([32803, 34892])

/** Positions of the sensor data. Some DNG files store it as JPEG tiles. */
function sensorOffsets(tiff: Tiff | null): Set<number> {
  const offsets = new Set<number>()
  for (const { fields } of tiff?.directories ?? []) {
    if (!SENSOR_MODES.has(numbers(fields.get(MODE), tiff?.little ?? true)[0])) continue
    for (const tag of [273, 324]) for (const n of numbers(fields.get(tag), tiff?.little ?? true)) offsets.add(n)
  }
  return offsets
}

function sensorSize(tiff: Tiff | null): RawPreview['sensor'] {
  let best: RawPreview['sensor'] = null
  for (const { fields } of tiff?.directories ?? []) {
    const [width] = numbers(fields.get(256), tiff?.little ?? true)
    const [height] = numbers(fields.get(257), tiff?.little ?? true)
    if (width > 0 && height > 0 && (!best || width * height > best.width * best.height)) best = { width, height }
  }
  return best
}

/** Canon CR3 keeps its photo data in boxes named CMT1 (photo), CMT2 (exposure) and CMT4 (place). */
function cr3Source(b: Uint8Array): { source: ExifSource; tiff: Tiff } | null {
  const head = b.subarray(0, Math.min(b.length, 1024 * 1024))
  const find = (id: string): Tiff | null => {
    const codes = [...id].map((c) => c.charCodeAt(0))
    for (let p = head.indexOf(codes[0]); p >= 0; p = head.indexOf(codes[0], p + 1)) {
      if (codes.every((c, i) => head[p + i] === c)) return readTiff(b.slice(p + 4, p + 4 + 65_536))
    }
    return null
  }
  const photo = find('CMT1')
  if (!photo) return null
  return { tiff: photo, source: { little: photo.little, photo: photo.directories[0], exif: find('CMT2')?.directories[0] ?? null, gps: find('CMT4')?.directories[0] ?? null } }
}

const isBox = (b: Uint8Array): boolean => b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70

export function extractPreview(b: Uint8Array): RawPreview {
  if (readJpeg(b, 0)) throw new UserError('This file is already a JPG, only with another extension. Change its extension to .jpg.')
  const tiff = readTiff(b)
  const cr3 = isBox(b) ? cr3Source(b) : null
  const skip = sensorOffsets(tiff)

  let best: (JpegInfo & { start: number }) | null = null
  for (let p = b.indexOf(0xff); p >= 0 && p + 3 < b.length; p = b.indexOf(0xff, p + 1)) {
    if (b[p + 1] !== 0xd8 || b[p + 2] !== 0xff || skip.has(p)) continue
    const info = readJpeg(b, p)
    if (!info) continue
    if (!best || info.width * info.height > best.width * best.height) best = { ...info, start: p }
    p = info.end - 1
  }
  if (!best) {
    throw new UserError(tiff || cr3 ? 'This RAW file has no JPG preview inside. Open it in the program of the camera maker, or in darktable or RawTherapee, and export a JPG there.' : 'This is not a RAW file that the page knows, and it has no JPG preview inside.')
  }

  const own = best.exif ? readTiff(best.exif.slice()) : null
  const ownPhoto = own?.directories[0]
  const source: ExifSource | null = cr3?.source ?? (tiff ? { little: tiff.little, photo: tiff.directories.find((d) => d.fields.has(271)) ?? tiff.directories[0], exif: tiff.exif, gps: tiff.gps } : null)
  const jpeg = b.subarray(best.start, best.end)
  const orientationOf = (d: Directory | null | undefined, little: boolean): number => {
    const [n] = numbers(d?.fields.get(274), little)
    return n >= 1 && n <= 8 ? n : 0
  }
  const camera = (d: Directory | null | undefined): string => {
    const make = text(d?.fields.get(271))
    const model = text(d?.fields.get(272))
    return model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]) ? model : `${make} ${model}`.trim()
  }
  const sensor = sensorSize(cr3?.tiff ?? tiff)

  // A preview with full photo data of its own stays byte for byte the same.
  if (own && ownPhoto?.fields.has(271) && orientationOf(ownPhoto, own.little)) {
    return { jpeg: [jpeg.slice()], width: best.width, height: best.height, orientation: orientationOf(ownPhoto, own.little), camera: camera(ownPhoto), sensor }
  }
  const stated = orientationOf(ownPhoto, own?.little ?? true) || orientationOf(source?.photo, source?.little ?? true) || 1
  // The sensor always lies on its long side, so an upright preview was turned by the camera already.
  const orientation = stated >= 5 && best.height > best.width ? 1 : stated
  const exif = buildExif(source ?? { little: true, photo: null, exif: null, gps: null }, best, orientation)
  return { jpeg: withExif(jpeg, exif), width: best.width, height: best.height, orientation, camera: camera(source?.photo), sensor }
}
