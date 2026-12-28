/** Compares two open PDFs page by page and writes the report. */
import { drawPage, readPageText, type PDFDocumentProxy } from '@/lib/files/pdf/document'
import { comparePixels, compareWords, countWords, pairPages, wordsOf, type Box, type PageKey, type PagePair, type Raster, type WordPart } from '@/lib/files/pdf/diff'
import { lineText, toLines } from '@/lib/files/pdf/text'
import { CancelledError, type Report } from '@/lib/files/jobs'
import { nextFrame } from '@/lib/utils'
import { sanitizeForStandardFont } from '@/components/tools/pdf-convert/pdf-common'

export interface PairResult extends PagePair {
  /** Changed areas in points. Empty when the page has no partner. */
  boxes: Box[]
  words: WordPart[]
  added: number
  removed: number
  changed: boolean
  /** Size in points of the larger page. */
  width: number
  height: number
}

/** Resolution of the pixel comparison. Letters of 6 points are still 9 pixels high. */
const DPI = 108

const SHADE = 24

function shadeOf(canvas: HTMLCanvasElement): number[] {
  const small = document.createElement('canvas')
  small.width = SHADE
  small.height = SHADE
  const ctx = small.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, 0, 0, SHADE, SHADE)
  const { data } = ctx.getImageData(0, 0, SHADE, SHADE)
  return Array.from({ length: SHADE * SHADE }, (_, i) => 255 - (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3)
}

async function keyOf(doc: PDFDocumentProxy, n: number): Promise<PageKey> {
  const page = await doc.getPage(n)
  const { runs } = await readPageText(page)
  const words = wordsOf(toLines(runs).map(lineText).join('\n'))
  if (words.length >= 5) return { words, shade: [] }
  const canvas = await drawPage(page, { dpi: 24 })
  const shade = shadeOf(canvas)
  canvas.width = 0
  return { words, shade }
}

async function raster(doc: PDFDocumentProxy, n: number): Promise<Raster> {
  const canvas = await drawPage(await doc.getPage(n), { dpi: DPI })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('No canvas')
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  canvas.width = 0
  return { data, width, height }
}

export async function comparePdfs(before: PDFDocumentProxy, after: PDFDocumentProxy, report: Report, signal: AbortSignal): Promise<PairResult[]> {
  const total = before.numPages + after.numPages
  let done = 0
  const step = async (share: number) => {
    if (signal.aborted) throw new CancelledError()
    report(share)
    await nextFrame()
  }
  const keys: PageKey[][] = []
  for (const doc of [before, after]) {
    const list: PageKey[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      list.push(await keyOf(doc, n))
      await step((++done / total) * 0.4)
    }
    keys.push(list)
  }
  const [a, b] = keys
  const pairs = pairPages(a, b)
  const results: PairResult[] = []
  for (const pair of pairs) {
    const words = compareWords(pair.before ? a[pair.before - 1].words : [], pair.after ? b[pair.after - 1].words : [])
    let boxes: Box[] = []
    let [width, height] = [0, 0]
    for (const [doc, n] of [[before, pair.before], [after, pair.after]] as const) {
      if (!n) continue
      const view = (await doc.getPage(n)).getViewport({ scale: 1 })
      width = Math.max(width, view.width)
      height = Math.max(height, view.height)
    }
    if (pair.before && pair.after) {
      const [x, y] = [await raster(before, pair.before), await raster(after, pair.after)]
      const k = 72 / DPI
      boxes = comparePixels(x, y).boxes.map((o) => ({ x: o.x * k, y: o.y * k, width: o.width * k, height: o.height * k }))
      ;(await before.getPage(pair.before)).cleanup()
      ;(await after.getPage(pair.after)).cleanup()
    }
    const added = countWords(words, 'added')
    const removed = countWords(words, 'removed')
    results.push({ ...pair, boxes, words, added, removed, width, height, changed: !pair.before || !pair.after || boxes.length > 0 || added + removed > 0 })
    await step(0.4 + (results.length / pairs.length) * 0.6)
  }
  return results
}

/** A PDF with the changed pages only: old on the left, new on the right, frames around the changes. */
export async function writeReport(before: PDFDocumentProxy, after: PDFDocumentProxy, names: [string, string], results: readonly PairResult[], report: Report, signal: AbortSignal): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const out = await PDFDocument.create()
  const font = await out.embedFont(StandardFonts.Helvetica)
  const bold = await out.embedFont(StandardFonts.HelveticaBold)
  const [W, H, margin, top] = [842, 595, 28, 62]
  const cell = (W - margin * 3) / 2
  const fitText = (text: string, size: number) => {
    let t = sanitizeForStandardFont(text).text
    while (t.length > 4 && font.widthOfTextAtSize(t, size) > cell) t = `${t.slice(0, -4)}...`
    return t
  }
  const changed = results.filter((r) => r.changed)
  for (const [i, r] of changed.entries()) {
    if (signal.aborted) throw new CancelledError()
    const sheet = out.addPage([W, H])
    const scale = Math.min(cell / r.width, (H - top - margin) / r.height)
    for (const [side, doc, n] of [[0, before, r.before], [1, after, r.after]] as const) {
      const x = margin + side * (cell + margin)
      sheet.drawText(side === 0 ? 'Old' : 'New', { x, y: H - 30, size: 11, font: bold })
      sheet.drawText(fitText(n ? `${names[side]}, page ${n}` : 'No such page', 9), { x, y: H - 44, size: 9, font })
      if (!n) continue
      const canvas = await drawPage(await doc.getPage(n), { dpi: 130 })
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
      const [w, h] = [(canvas.width / 130) * 72 * scale, (canvas.height / 130) * 72 * scale]
      canvas.width = 0
      if (!jpeg) throw new Error('The picture could not be encoded')
      sheet.drawImage(await out.embedJpg(await jpeg.arrayBuffer()), { x, y: H - top - h, width: w, height: h })
      sheet.drawRectangle({ x, y: H - top - h, width: w, height: h, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 })
      for (const o of r.boxes) sheet.drawRectangle({ x: x + o.x * scale - 1.5, y: H - top - (o.y + o.height) * scale - 1.5, width: o.width * scale + 3, height: o.height * scale + 3, borderColor: rgb(0, 0, 0), borderWidth: 1.2 })
    }
    report((i + 1) / changed.length)
    await nextFrame()
  }
  return new Blob([(await out.save()).slice()], { type: 'application/pdf' })
}
