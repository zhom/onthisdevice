/** What the PDF tools share: opening a file with a clear error, page lists and the copy of pages. */
import { humanPdfError, loadPdfLib, pagesToRangeString, parsePageRanges } from '@/components/tools/pdf/pdf-shared'
import type { PDFDocument } from 'pdf-lib'
import { InputError, bytesOf, pdfBlob, plural, type OutputFile } from '../tool'

/** Runs the work on a PDF. An error of a library becomes a sentence with the name of the file. */
export async function withPdf<T>(file: File, work: (bytes: Uint8Array) => Promise<T>): Promise<T> {
  const bytes = await bytesOf(file)
  try {
    return await work(bytes)
  } catch (error) {
    if (error instanceof InputError) throw error
    throw new InputError(humanPdfError(error, file.name).replace('Unlock PDF', 'unlock-pdf'))
  }
}

export async function openPdf(file: File): Promise<PDFDocument> {
  const { PDFDocument } = await loadPdfLib()
  return withPdf(file, (bytes) => PDFDocument.load(bytes, { updateMetadata: false }))
}

/** "1-3, 7, last" to page numbers, in the order written. Nothing means all pages. */
export function pagesOf(spec: string | undefined, count: number): number[] {
  try {
    return parsePageRanges(spec ?? 'all', count)
  } catch (error) {
    throw new InputError(error instanceof Error ? error.message : String(error))
  }
}

export async function savePages(sources: readonly { doc: PDFDocument; pages: readonly number[] }[], name: string): Promise<OutputFile> {
  const { PDFDocument } = await loadPdfLib()
  const out = await PDFDocument.create()
  for (const { doc, pages } of sources) {
    for (const page of await out.copyPages(doc, pages.map((p) => p - 1))) out.addPage(page)
  }
  out.setProducer('onthisdevice.com')
  out.setCreator('onthisdevice.com')
  return { name, data: pdfBlob(await out.save({ useObjectStreams: true })) }
}

export const pageText = (pages: readonly number[]): string => (pages.length === 1 ? `page ${pages[0]}` : `${plural(pages.length, 'page')} (${pagesToRangeString([...pages])})`)
