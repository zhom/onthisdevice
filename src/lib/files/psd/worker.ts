import { encodePixels, flattenOnto } from '@/components/tools/image-convert/_engine'
import { serveJobs } from '../jobs'
import { withJpegProfile } from '../image/jpeg'
import { withPngProfile } from '../image/png'
import { decodePsd, type ColorMode } from './decode'

export interface PsdRequest {
  file: Blob
  to: 'png' | 'jpeg'
  /** 1 to 100, for JPG. */
  quality: number
  /** Color under transparent parts of a JPG. */
  background: string
}

export interface PsdResult {
  blob: Blob
  width: number
  height: number
  mode: ColorMode
  depth: number
  layers: number
}

serveJobs<PsdRequest, PsdResult>(async ({ file, to, quality, background }, report) => {
  const psd = decodePsd(new Uint8Array(await file.arrayBuffer()), (f) => report(f * 0.6))
  const image = new ImageData(psd.rgba, psd.width, psd.height)
  if (to === 'jpeg' && psd.transparent) flattenOnto(image, background)
  const encoded = new Uint8Array(await encodePixels(image, { format: to, quality, lossless: false, speed: 6, background: null }))
  const parts = !psd.profile ? [encoded] : to === 'png' ? withPngProfile(encoded, psd.profile) : withJpegProfile(encoded, psd.profile)
  return { blob: new Blob(parts, { type: `image/${to}` }), width: psd.width, height: psd.height, mode: psd.mode, depth: psd.depth, layers: psd.layers }
})
