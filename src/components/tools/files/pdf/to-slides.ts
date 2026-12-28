/** Turns the pages of a PDF into slides: the picture without its text, and the text as blocks. */
import { closeDocument, drawPage, openDocument, readPageText } from '@/lib/files/pdf/document'
import { writePptx, type SlidePage } from '@/lib/files/pdf/pptx'
import { toBlocks, toLines } from '@/lib/files/pdf/text'
import { CancelledError, type Report } from '@/lib/files/jobs'
import { nextFrame } from '@/lib/utils'

/** 'edit' takes the text out of the picture. 'exact' keeps the full picture and puts invisible text on it. */
export type TextMode = 'edit' | 'exact'

export interface SlidesResult {
  blob: Blob
  slides: number
  textBoxes: number
  /** Page numbers with no visible text layer, such as scans. */
  picturesOnly: number[]
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be encoded'))), type, quality))

/** The color of a picture that has only one, else null. */
function flatColor(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const px = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer)
  if (px.some((p) => p !== px[0])) return null
  const [r, g, b] = new Uint8Array(px.buffer, 0, 3)
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

async function encode(canvas: HTMLCanvasElement): Promise<SlidePage['image']> {
  const [png, jpeg] = await Promise.all([toBlob(canvas, 'image/png'), toBlob(canvas, 'image/jpeg', 0.88)])
  // Drawings stay sharp as PNG. Photos are many times smaller as JPEG.
  return png.size < jpeg.size * 1.5 ? { blob: png, type: 'png' } : { blob: jpeg, type: 'jpeg' }
}

export async function pdfToSlides(file: File, { mode, dpi }: { mode: TextMode; dpi: number }, report: Report, signal: AbortSignal): Promise<SlidesResult> {
  const doc = await openDocument(file)
  try {
    const pages: SlidePage[] = []
    const picturesOnly: number[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      if (signal.aborted) throw new CancelledError()
      const page = await doc.getPage(n)
      const { width, height } = page.getViewport({ scale: 1 })
      const { runs, textOps } = await readPageText(page)
      const blocks = toBlocks(toLines(mode === 'exact' ? runs.map((r) => ({ ...r, hidden: true })) : runs))
      if (!runs.some((r) => !r.hidden && r.text.trim() !== '')) picturesOnly.push(n)
      const canvas = await drawPage(page, { dpi, without: mode === 'edit' ? textOps : undefined })
      const flat = flatColor(canvas)
      pages.push({ width, height, blocks, background: flat ?? '#ffffff', image: flat ? null : await encode(canvas) })
      canvas.width = 0
      page.cleanup()
      report(n / (doc.numPages + 1))
      await nextFrame()
    }
    const blob = await writePptx(pages, file.name.replace(/\.pdf$/i, ''))
    return { blob, slides: pages.length, textBoxes: pages.reduce((n, p) => n + p.blocks.length, 0), picturesOnly }
  } finally {
    await closeDocument(doc)
  }
}
