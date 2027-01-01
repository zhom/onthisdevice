/** Writes page numbers into a PDF. */
import { nextFrame } from '@/lib/utils'
import { displaySize, hexToRgb01, loadPdfLib, mapDisplayToPage } from './pdf-shared'
import { standardFont, type FontId } from './standard-font'

export type Corner = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'

export interface NumberingWish {
  /** 1-based pages that get a number, in order. */
  pages: number[]
  /** The text for the page at `index` in `pages`. */
  label: (index: number, page: number) => string
  corner: Corner
  size: number
  margin: number
  color: string
  font: FontId
  bold: boolean
}

export async function addPageNumbers(bytes: Uint8Array, wish: NumberingWish, onProgress?: (fraction: number) => void): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await loadPdfLib()
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const font = await doc.embedFont(standardFont(StandardFonts, wish.font, wish.bold))
  const { r, g, b } = hexToRgb01(wish.color)
  const all = doc.getPages()

  for (let i = 0; i < wish.pages.length; i++) {
    const page = all[wish.pages[i] - 1]
    if (!page) continue
    const text = wish.label(i, wish.pages[i])
    const { width: W, height: H } = page.getSize()
    const rotation = page.getRotation().angle
    const disp = displaySize(W, H, rotation)
    const textWidth = font.widthOfTextAtSize(text, wish.size)
    const dx = wish.corner.endsWith('left') ? wish.margin : wish.corner.endsWith('right') ? disp.w - wish.margin - textWidth : (disp.w - textWidth) / 2
    const dy = wish.corner.startsWith('bottom') ? wish.margin : disp.h - wish.margin - wish.size
    const { x, y } = mapDisplayToPage(dx, dy, W, H, rotation)
    page.drawText(text, { x, y, size: wish.size, font, color: rgb(r, g, b), rotate: degrees(rotation) })
    if (i % 25 === 0) {
      onProgress?.(i / wish.pages.length)
      await nextFrame()
    }
  }

  doc.setProducer('onthisdevice.com')
  return doc.save({ useObjectStreams: true })
}
