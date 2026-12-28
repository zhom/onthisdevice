import { UserError, serveJobs } from '../jobs'
import { readJpeg, withExif } from '../image/jpeg'
import { extractPreview } from './extract'
import { buildExif, readTiff } from './tiff'

export interface RawRequest {
  file: Blob
  /** Turn the pixels and save again, for programs that ignore the orientation. */
  upright: boolean
}

export interface RawResult {
  blob: Blob
  /** As a viewer shows it. */
  width: number
  height: number
  camera: string
  sensor: { width: number; height: number } | null
}

const MAX_BYTES = 600 * 1024 * 1024

serveJobs<RawRequest, RawResult>(async ({ file, upright }) => {
  if (file.size > MAX_BYTES) throw new UserError('This file is larger than 600 MB, which is more than a camera RAW photo.')
  const found = extractPreview(new Uint8Array(await file.arrayBuffer()))
  let blob = new Blob(found.jpeg, { type: 'image/jpeg' })
  const turned = found.orientation >= 5
  const [width, height] = turned ? [found.height, found.width] : [found.width, found.height]
  if (upright && found.orientation !== 1) {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' })
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
    bitmap.close()
    const again = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 })).arrayBuffer())
    const old = readJpeg(new Uint8Array(await blob.arrayBuffer()), 0)?.exif
    const tiff = old ? readTiff(old.slice()) : null
    const exif = buildExif({ little: tiff?.little ?? true, photo: tiff?.directories[0] ?? null, exif: tiff?.exif ?? null, gps: tiff?.gps ?? null }, { width, height }, 1)
    blob = new Blob(withExif(again, exif), { type: 'image/jpeg' })
  }
  return { blob, width, height, camera: found.camera, sensor: found.sensor }
})
