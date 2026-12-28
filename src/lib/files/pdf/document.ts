/** Opens a PDF with pdf.js for the compare and PowerPoint tools, and reads or draws one page. */
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import { describePdfError, loadPdfjs, safeScale } from '@/components/tools/pdf-convert/pdf-utils'
import { UserError } from '../jobs'
import { fontInfo, readRuns, type FontInfo, type PaintedText, type RawItem, type TextRun } from './text'

export type { PDFDocumentProxy, PDFPageProxy }

export async function openDocument(file: Blob): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs()
  try {
    return await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), fontExtraProperties: true }).promise
  } catch (err) {
    throw new UserError(describePdfError(err))
  }
}

export const closeDocument = (doc: PDFDocumentProxy): Promise<void> => doc.loadingTask.destroy()

interface FontObject {
  name?: string
  isType3Font?: boolean
}

export interface PageText {
  runs: TextRun[]
  /** Operator numbers that paint plain text. Leave them out to draw the page without its text. */
  textOps: ReadonlySet<number>
}

interface PaintState {
  color: string
  plain: boolean
  mode: number
  font: string
}

/** Walks the paint operations: which characters have which color, and which are not painted as plain text. */
async function readPaint(page: PDFPageProxy, fontObject: (name: string) => FontObject | null): Promise<{ painted: PaintedText; textOps: Set<number> }> {
  const { OPS } = await loadPdfjs()
  const { fnArray, argsArray } = await page.getOperatorList()
  const painted: PaintedText = { chars: '', colors: [], hidden: [] }
  const chars: string[] = []
  const textOps = new Set<number>()
  let state: PaintState = { color: '#000000', plain: true, mode: 0, font: '' }
  const stack: PaintState[] = []
  fnArray.forEach((fn, i) => {
    const args = argsArray[i] as unknown[] | null
    if (fn === OPS.save || fn === OPS.paintFormXObjectBegin || fn === OPS.beginGroup || fn === OPS.beginAnnotation) stack.push({ ...state })
    else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd || fn === OPS.endGroup || fn === OPS.endAnnotation) state = stack.pop() ?? state
    else if (fn === OPS.setFillRGBColor) state = { ...state, color: String(args?.[0] ?? '#000000'), plain: true }
    else if (fn === OPS.setFillColorN || fn === OPS.setFillTransparent) state = { ...state, plain: false }
    else if (fn === OPS.setTextRenderingMode) state = { ...state, mode: Number(args?.[0] ?? 0) }
    else if (fn === OPS.setFont) state = { ...state, font: String(args?.[0] ?? '') }
    else if (fn === OPS.showText) {
      const visible = state.plain && (state.mode === 0 || state.mode === 2) && !fontObject(state.font)?.isType3Font
      if (visible) textOps.add(i)
      for (const glyph of (args?.[0] ?? []) as unknown[]) {
        const unicode = typeof glyph === 'object' && glyph !== null ? (glyph as { unicode?: string }).unicode : undefined
        const text = unicode?.normalize('NFKC').replace(/\s+/g, '') ?? ''
        if (text === '') continue
        chars.push(text)
        for (let n = 0; n < text.length; n++) {
          painted.colors.push(state.color)
          painted.hidden.push(!visible)
        }
      }
    }
  })
  painted.chars = chars.join('')
  return { painted, textOps }
}

export async function readPageText(page: PDFPageProxy): Promise<PageText> {
  const content = await page.getTextContent()
  const items = content.items.filter((i): i is typeof i & RawItem => 'str' in i)
  const fontObject = (name: string): FontObject | null => {
    try {
      return page.commonObjs.has(name) ? (page.commonObjs.get(name) as FontObject) : null
    } catch {
      return null
    }
  }
  const { painted, textOps } = await readPaint(page, fontObject)
  const fonts = new Map<string, FontInfo>(Object.entries(content.styles).map(([id, style]) => [id, fontInfo(fontObject(id)?.name ?? '', style.fontFamily)]))
  return { runs: readRuns(items, page.getViewport({ scale: 1 }).transform, fonts, painted), textOps }
}

export interface DrawOptions {
  dpi: number
  /** Operators to leave out. */
  without?: ReadonlySet<number>
}

/** Draws the page on white. The caller sets canvas.width = 0 when it is done with it. */
export async function drawPage(page: PDFPageProxy, { dpi, without }: DrawOptions): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale: safeScale(base.width, base.height, dpi / 72) })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(viewport.width))
  canvas.height = Math.max(1, Math.round(viewport.height))
  await page.render({ canvas, viewport, background: '#ffffff', ...(without ? { operationsFilter: (i: number) => !without.has(i) } : {}) }).promise
  return canvas
}
