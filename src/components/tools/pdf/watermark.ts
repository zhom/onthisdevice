/** Puts a text or an image on the pages of a PDF, over or behind their content. */
import { clamp, nextFrame } from '@/lib/utils'
import { displaySize, hexToRgb01, loadPdfLib, mapDisplayToPage } from './pdf-shared'
import { standardFont, type FontId } from './standard-font'
import { originFromCenter, watermarkPlacements, type WatermarkPosition } from './watermark-layout'

/** Rough cap-height of a standard PDF font, good enough for centring. */
export const CAP_RATIO = 0.72

export type Mark =
  | { type: 'text'; text: string; font: FontId; bold: boolean; size: number; color: string }
  | { type: 'image'; bytes: Uint8Array; format: 'png' | 'jpg'; width: number; height: number }

export interface WatermarkWish {
  mark: Mark
  /** 1-based pages. */
  pages: ReadonlySet<number>
  /** 0 to 1. */
  opacity: number
  angle: number
  position: WatermarkPosition
  margin: number
  tile: boolean
  gap: number
  behind: boolean
}

export async function addWatermark(bytes: Uint8Array, wish: WatermarkWish, onProgress?: (fraction: number) => void): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await loadPdfLib()
  const src = await PDFDocument.load(bytes, { updateMetadata: false })
  const srcPages = src.getPages()
  const target = wish.behind ? await PDFDocument.create() : src
  const { mark, angle } = wish
  const opacity = clamp(wish.opacity, 0, 1)

  const font = mark.type === 'text' ? await target.embedFont(standardFont(StandardFonts, mark.font, mark.bold)) : null
  const image = mark.type === 'image' ? await (mark.format === 'png' ? target.embedPng(mark.bytes) : target.embedJpg(mark.bytes)) : null
  const itemW = mark.type === 'text' ? (font?.widthOfTextAtSize(mark.text, mark.size) ?? 0) : mark.width
  const itemH = mark.type === 'text' ? mark.size * CAP_RATIO : mark.height
  const embeddedPages = wish.behind ? await target.embedPages(srcPages) : []

  for (let i = 0; i < srcPages.length; i++) {
    const sourcePage = srcPages[i]
    const { width: W, height: H } = sourcePage.getSize()
    const rotation = sourcePage.getRotation().angle
    const page = wish.behind ? target.addPage([W, H]) : sourcePage
    if (wish.behind) page.setRotation(sourcePage.getRotation())

    if (wish.pages.has(i + 1)) {
      const disp = displaySize(W, H, rotation)
      const placements = watermarkPlacements({
        pageW: disp.w,
        pageH: disp.h,
        itemW,
        itemH,
        angleDeg: angle,
        position: wish.position,
        margin: wish.margin,
        tile: wish.tile,
        gap: wish.gap,
      })
      for (const placement of placements) {
        const origin = originFromCenter(placement.cx, placement.cy, itemW, itemH, angle)
        const at = { ...mapDisplayToPage(origin.x, origin.y, W, H, rotation), opacity, rotate: degrees(rotation + angle) }
        if (mark.type === 'text' && font) {
          const { r, g, b } = hexToRgb01(mark.color)
          page.drawText(mark.text, { ...at, size: mark.size, font, color: rgb(r, g, b) })
        } else if (image) page.drawImage(image, { ...at, width: itemW, height: itemH })
      }
    }

    if (wish.behind && embeddedPages[i]) page.drawPage(embeddedPages[i], { x: 0, y: 0, width: W, height: H })
    if (i % 10 === 0) {
      onProgress?.(i / srcPages.length)
      await nextFrame()
    }
  }

  target.setProducer('onthisdevice.com')
  return target.save({ useObjectStreams: true })
}
