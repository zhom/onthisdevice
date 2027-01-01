/** Makes a PDF smaller: pages as JPEG images, or a clean copy that keeps the text. */
import { nextFrame } from '@/lib/utils'
import { copyBytes, loadPdfLib } from './pdf-shared'

export const PRESETS = {
  strong: { dpi: 72, quality: 0.5 },
  recommended: { dpi: 110, quality: 0.62 },
  light: { dpi: 150, quality: 0.8 },
} as const

export interface CompressWish {
  mode: 'raster' | 'lossless'
  dpi: number
  /** JPEG quality, 0 to 1. */
  quality: number
  grayscale: boolean
  stripMeta: boolean
}

export interface CompressSteps {
  onPage?: (page: number, total: number) => void
  /** The images came out larger, so the lossless copy is tried. */
  onSecondTry?: () => void
  cancelled?: () => boolean
}

export interface Compressed {
  bytes: Uint8Array
  mode: CompressWish['mode']
  /** Every attempt came out larger, so these are the original bytes. */
  kept: boolean
}

export const CANCELLED = 'cancelled-by-user'

async function losslessCopy(data: Uint8Array, stripMeta: boolean, steps: CompressSteps): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib()
  const src = await PDFDocument.load(data, { updateMetadata: false })
  // Copying into a fresh document drops orphaned objects and unused revisions.
  const out = await PDFDocument.create()
  const copied = await out.copyPages(src, src.getPageIndices())
  for (let i = 0; i < copied.length; i++) {
    out.addPage(copied[i])
    if (i % 25 === 0) {
      steps.onPage?.(i + 1, copied.length)
      await nextFrame()
    }
  }
  if (!stripMeta) {
    const title = src.getTitle()
    const author = src.getAuthor()
    const subject = src.getSubject()
    if (title) out.setTitle(title)
    if (author) out.setAuthor(author)
    if (subject) out.setSubject(subject)
  }
  out.setProducer('onthisdevice.com')
  return out.save({ useObjectStreams: true, addDefaultPage: false })
}

function toGray(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const image = ctx.getImageData(0, 0, width, height)
  const px = image.data
  for (let i = 0; i < px.length; i += 4) {
    const gray = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) | 0
    px[i] = gray
    px[i + 1] = gray
    px[i + 2] = gray
  }
  ctx.putImageData(image, 0, 0)
}

async function pagesAsImages(data: Uint8Array, wish: CompressWish, steps: CompressSteps): Promise<Uint8Array> {
  const { pdfjs } = await import('./pdfjs-worker')
  const { PDFDocument } = await loadPdfLib()
  const doc = await pdfjs.getDocument({ data: copyBytes(data) }).promise
  const out = await PDFDocument.create()
  const total = doc.numPages

  for (let n = 1; n <= total; n++) {
    if (steps.cancelled?.()) break
    steps.onPage?.(n, total)
    const page = await doc.getPage(n)
    const points = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: wish.dpi / 72 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Your browser blocked canvas drawing, so the pages cannot be compressed.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvas, viewport }).promise
    page.cleanup()
    if (wish.grayscale) toGray(ctx, canvas.width, canvas.height)

    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', wish.quality))
    if (!jpeg) throw new Error('Your browser could not save this page as a JPEG.')
    const embedded = await out.embedJpg(new Uint8Array(await jpeg.arrayBuffer()))
    out.addPage([points.width, points.height]).drawImage(embedded, { x: 0, y: 0, width: points.width, height: points.height })
    canvas.width = 0
    canvas.height = 0
    await nextFrame()
  }

  void doc.loadingTask.destroy()
  if (steps.cancelled?.()) throw new Error(CANCELLED)
  out.setProducer('onthisdevice.com')
  out.setCreator('onthisdevice.com (Compress PDF)')
  return out.save({ useObjectStreams: true })
}

export async function compressPdf(data: Uint8Array, wish: CompressWish, steps: CompressSteps = {}): Promise<Compressed> {
  let bytes = wish.mode === 'raster' ? await pagesAsImages(data, wish, steps) : await losslessCopy(data, wish.stripMeta, steps)
  let mode = wish.mode
  if (mode === 'raster' && bytes.byteLength >= data.byteLength) {
    // Re-rendering a text PDF often makes it bigger; a clean-up may still help.
    steps.onSecondTry?.()
    const lossless = await losslessCopy(data, wish.stripMeta, steps)
    if (lossless.byteLength < bytes.byteLength) {
      bytes = lossless
      mode = 'lossless'
    }
  }
  return bytes.byteLength >= data.byteLength ? { bytes: data, mode, kept: true } : { bytes, mode, kept: false }
}
