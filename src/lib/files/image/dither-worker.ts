import { UserError, serveJobs } from '../jobs'
import { dither, type DitherMethod } from './dither'
import { rgbOf, type Rgb } from './color'
import { indexedPng } from './indexed-png'
import { extractPalette } from './palette'

export interface DitherRequest {
  file: Blob
  /** Longest side of the dithered picture in dots, or 0 for the size of the source. */
  longSide: number
  /** Pixels for each dot in the saved file. */
  dot: number
  method: DitherMethod
  /** Colors as #rrggbb, or a number to take that many from the picture. */
  colors: string[] | number
  /** The colors run from dark to light and take the place of black, grays and white. */
  tones: boolean
  brightness: number
  contrast: number
}

export interface DitherResult {
  blob: Blob
  width: number
  height: number
}

const MAX_SIDE = 16_000

function grayStep(i: number, count: number): Rgb {
  const v = Math.round((i * 255) / Math.max(1, count - 1))
  return [v, v, v]
}

serveJobs<DitherRequest, DitherResult>(async (q) => {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(q.file, { imageOrientation: 'from-image' })
  } catch {
    throw new UserError('This browser cannot open that picture. Use a JPG, PNG, WebP or AVIF file.')
  }
  const long = Math.max(bitmap.width, bitmap.height)
  const scale = q.longSide > 0 ? Math.min(1, q.longSide / long) : 1
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  if (Math.max(width, height) * q.dot > MAX_SIDE) {
    bitmap.close()
    throw new UserError('The result would be more than 16,000 pixels wide. Choose smaller dots or fewer of them.')
  }
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new UserError('This browser did not give the page a canvas.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const { data } = ctx.getImageData(0, 0, width, height)
  const palette = typeof q.colors === 'number' ? extractPalette(data, q.colors).map((c) => c.rgb) : q.colors.map(rgbOf)
  if (palette.length === 0) palette.push([0, 0, 0])
  const steps = q.tones ? palette.map((_, i) => grayStep(i, palette.length)) : palette
  const { indexes, hasTransparency } = dither(data, width, height, { method: q.method, palette: steps, brightness: q.brightness, contrast: q.contrast })
  return { blob: indexedPng(indexes, width, height, palette, hasTransparency, q.dot), width: width * q.dot, height: height * q.dot }
})
