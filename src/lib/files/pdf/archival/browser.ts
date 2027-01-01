/** The parts of the PDF/A conversion that need a browser: page pictures and the font files. */
import boldItalicUrl from 'pdfjs-dist/standard_fonts/LiberationSans-BoldItalic.ttf?url'
import boldUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url'
import italicUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Italic.ttf?url'
import regularUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url'
import serifUrl from 'pdfjs-dist/standard_fonts/FoxitSerif.pfb?url'
import serifBoldUrl from 'pdfjs-dist/standard_fonts/FoxitSerifBold.pfb?url'
import serifItalicUrl from 'pdfjs-dist/standard_fonts/FoxitSerifItalic.pfb?url'
import serifBoldItalicUrl from 'pdfjs-dist/standard_fonts/FoxitSerifBoldItalic.pfb?url'
import monoUrl from 'pdfjs-dist/standard_fonts/FoxitFixed.pfb?url'
import monoBoldUrl from 'pdfjs-dist/standard_fonts/FoxitFixedBold.pfb?url'
import monoItalicUrl from 'pdfjs-dist/standard_fonts/FoxitFixedItalic.pfb?url'
import monoBoldItalicUrl from 'pdfjs-dist/standard_fonts/FoxitFixedBoldItalic.pfb?url'
import symbolUrl from 'pdfjs-dist/standard_fonts/FoxitSymbol.pfb?url'
import dingbatsUrl from 'pdfjs-dist/standard_fonts/FoxitDingbats.pfb?url'
import { closeDocument, drawPage, openDocument, type PDFDocumentProxy } from '../document'
import { toArchive, type ArchiveResult, type PagePicture, type Part } from './convert'
import type { StandardFile } from './fonts'

const FILES: Record<StandardFile, string> = {
  sans: regularUrl, 'sans-bold': boldUrl, 'sans-italic': italicUrl, 'sans-bold-italic': boldItalicUrl,
  serif: serifUrl, 'serif-bold': serifBoldUrl, 'serif-italic': serifItalicUrl, 'serif-bold-italic': serifBoldItalicUrl,
  mono: monoUrl, 'mono-bold': monoBoldUrl, 'mono-italic': monoItalicUrl, 'mono-bold-italic': monoBoldItalicUrl,
  symbol: symbolUrl, dingbats: dingbatsUrl,
}

/** Sharp enough to print. */
const DPI = 220

async function pictureOf(doc: PDFDocumentProxy, index: number): Promise<PagePicture> {
  const page = await doc.getPage(index + 1)
  const view = page.getViewport({ scale: 1 })
  const canvas = await drawPage(page, { dpi: DPI })
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88))
  canvas.width = canvas.height = 0
  if (!blob) throw new Error('The browser could not save the picture of a page.')
  const content = await page.getTextContent()
  const text = content.items.flatMap((item) => {
    if (!('str' in item) || !/\S/.test(item.str)) return []
    const [a, b, c, d, e, f] = item.transform as number[]
    const [x, y] = view.convertToViewportPoint(e, f)
    const [tipX, tipY] = view.convertToViewportPoint(e + a, f + b)
    return [{ text: item.str, x, y: view.height - y, width: item.width, size: Math.hypot(c, d) || item.height, angle: Math.atan2(y - tipY, tipX - x) }]
  })
  page.cleanup()
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), text, width: view.width, height: view.height }
}

export async function pdfToArchive(file: Blob, part: Part, onProgress?: (fraction: number) => void, signal?: AbortSignal): Promise<ArchiveResult> {
  const lib = await import('pdf-lib')
  let shown: Promise<PDFDocumentProxy> | null = null
  try {
    return await toArchive(lib, new Uint8Array(await file.arrayBuffer()), {
      part,
      loadFont: async (which) => new Uint8Array(await (await fetch(FILES[which])).arrayBuffer()),
      picture: async (index) => pictureOf(await (shown ??= openDocument(file)), index),
      onProgress,
      signal,
    })
  } finally {
    if (shown) void (shown as Promise<PDFDocumentProxy>).then(closeDocument, () => {})
  }
}
