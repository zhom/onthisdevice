/** Tools that turn a PDF into something else, or something else into a PDF. */
import { comparePdfs, writeReport } from '@/components/tools/files/pdf/compare'
import { pdfToSlides } from '@/components/tools/files/pdf/to-slides'
import { extractImages } from '@/components/tools/pdf/pdf-pages-images'
import { loadPdfLib } from '@/components/tools/pdf/pdf-shared'
import { buildDocx, looksLikeHeading, type DocxBlock } from '@/components/tools/pdf-convert/docx'
import { embedPrepared, placeImage, prepareImage } from '@/components/tools/pdf-convert/image-utils'
import { mmToPt, pageSizeById } from '@/components/tools/pdf-convert/pdf-common'
import { extractLayout, pageToGrid, toMarkdown, trimGrid } from '@/components/tools/pdf-convert/pdf-secure-layout'
import { extractPageText, loadPdfjs, padPageNumber, renderPage, type PdfDocumentProxy } from '@/components/tools/pdf-convert/pdf-utils'
import { loadSheetJs } from '@/components/tools/data/workbook'
import { writeRow } from '@/lib/files/csv/records'
import { InputError, extensionOf, pdfBlob, plural, stem, tool, type OutputFile, type Progress, type Result } from '../tool'
import { toRaster } from './images'
import { pagesOf, withPdf } from './pdf-file'

const PAGES = { type: 'text', example: '1-3,7', about: 'Pages such as 1-3, 7 or 10-. Default: all pages.' } as const
const PASSWORD = { type: 'text', env: 'ONTHISDEVICE_PASSWORD', example: 'password', about: 'The password, when the PDF has one.' } as const
const DPI = { type: 'number', default: 150, min: 36, max: 600, whole: true, about: 'Resolution in dots per inch.' } as const

const SCAN = 'This PDF has no text, because it is a scan or a photo. Make the text first with OCR in the browser: https://onthisdevice.com/ocr-pdf'

export async function readPdf<T>(file: File, password: string | undefined, work: (doc: PdfDocumentProxy) => Promise<T>): Promise<T> {
  return withPdf(file, async (data) => {
    const pdfjs = await loadPdfjs()
    const doc = await pdfjs.getDocument({ data, password }).promise.catch((error: unknown) => {
      if (!(error instanceof pdfjs.PasswordException)) throw error
      throw new InputError(password === undefined ? `${file.name} needs its password. Use --password, or run unlock-pdf first.` : `That password does not open ${file.name}.`)
    })
    try {
      return await work(doc)
    } finally {
      await doc.loadingTask.destroy()
    }
  })
}

async function pagesAsImages(file: File, o: { pages?: string; password?: string; dpi: number }, format: 'jpg' | 'png', quality: number, transparent: boolean, progress: Progress): Promise<Result> {
  return readPdf(file, o.password, async (doc) => {
    const pages = pagesOf(o.pages, doc.numPages)
    const files: OutputFile[] = []
    for (const n of pages) {
      const page = await doc.getPage(n)
      const { blob } = await renderPage(page, { dpi: o.dpi, mime: format === 'jpg' ? 'image/jpeg' : 'image/png', quality: quality / 100, background: transparent ? null : '#ffffff', thumbnailSize: 1 })
      page.cleanup()
      files.push({ name: `${stem(file.name)}-page-${padPageNumber(n, doc.numPages)}.${format}`, data: blob })
      progress(files.length / pages.length, `page ${n}`)
    }
    return { files, summary: `Made ${plural(files.length, 'image')} at ${o.dpi} DPI.` }
  })
}

async function tablesOf(file: File, password: string | undefined, progress: Progress): Promise<{ page: number; rows: string[][] }[]> {
  const pages = await readPdf(file, password, (doc) => extractLayout(doc, { onProgress: (n, total) => progress(n / total) }))
  const tables = pages.map((page) => ({ page: page.index, rows: trimGrid(pageToGrid(page)) })).filter((t) => t.rows.length > 0)
  if (tables.length === 0) throw new InputError(SCAN)
  return tables
}

export const pdfConvertTools = [
  tool({
    name: 'pdf-to-text',
    group: 'pdf',
    about: 'Read the text of a PDF, page by page.',
    accepts: ['pdf'],
    takes: 'each',
    options: { pages: PAGES, password: PASSWORD },
    async run([file], { pages, password }, progress) {
      return readPdf(file, password, async (doc) => {
        const wanted = pagesOf(pages, doc.numPages)
        const texts: string[] = []
        for (const n of wanted) {
          const page = await doc.getPage(n)
          texts.push(await extractPageText(page))
          page.cleanup()
          progress(texts.length / wanted.length, `page ${n}`)
        }
        if (texts.every((t) => t.trim() === '')) throw new InputError(SCAN)
        const empty = wanted.filter((_, i) => texts[i].trim() === '')
        return {
          text: { name: `${stem(file.name)}.txt`, value: `${texts.join('\n\n')}\n` },
          summary: `Read ${plural(wanted.length, 'page')}.`,
          notes: empty.length ? [`No text on page ${empty.join(', ')}.`] : [],
        }
      })
    },
  }),
  tool({
    name: 'pdf-to-markdown',
    group: 'pdf',
    about: 'Turn a PDF into Markdown with its headings, lists, tables, bold and italic text.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      'page-breaks': { type: 'flag', about: 'Put a line between the pages.' },
      'keep-headers': { type: 'flag', about: 'Keep the lines that repeat at the top and the bottom of the pages.' },
      password: PASSWORD,
    },
    async run([file], o, progress) {
      const pages = await readPdf(file, o.password, (doc) => extractLayout(doc, { detectFonts: true, onProgress: (n, total) => progress(n / total) }))
      const markdown = toMarkdown(pages, { pageBreaks: o['page-breaks'], detectTables: true, stripHeadersFooters: !o['keep-headers'] })
      if (markdown.trim() === '') throw new InputError(SCAN)
      return { text: { name: `${stem(file.name)}.md`, value: `${markdown.trimEnd()}\n` }, summary: `Read ${plural(pages.length, 'page')}.` }
    },
  }),
  tool({
    name: 'pdf-to-jpg',
    group: 'pdf',
    about: 'Save the pages of a PDF as JPG images.',
    accepts: ['pdf'],
    takes: 'each',
    options: { dpi: DPI, quality: { type: 'number', default: 90, min: 1, max: 100, about: 'JPG quality.' }, pages: PAGES, password: PASSWORD },
    run: ([file], o, progress) => pagesAsImages(file, o, 'jpg', o.quality, false, progress),
  }),
  tool({
    name: 'pdf-to-png',
    group: 'pdf',
    about: 'Save the pages of a PDF as PNG images.',
    accepts: ['pdf'],
    takes: 'each',
    options: { dpi: DPI, transparent: { type: 'flag', about: 'Leave out the white background.' }, pages: PAGES, password: PASSWORD },
    run: ([file], o, progress) => pagesAsImages(file, o, 'png', 100, o.transparent, progress),
  }),
  tool({
    name: 'pdf-to-word',
    group: 'pdf',
    about: 'Put the text of a PDF into a Word file with headings and paragraphs. Layout, tables and images are not kept.',
    accepts: ['pdf'],
    takes: 'each',
    options: { password: PASSWORD },
    async run([file], { password }, progress) {
      return readPdf(file, password, async (doc) => {
        const blocks: DocxBlock[] = []
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n)
          const paragraphs = (await extractPageText(page)).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
          page.cleanup()
          if (n > 1) blocks.push({ type: 'pageBreak' })
          for (const text of paragraphs) blocks.push({ type: looksLikeHeading(text) || 'body', text })
          progress(n / doc.numPages)
        }
        if (!blocks.some((b) => b.type !== 'pageBreak')) throw new InputError(SCAN)
        return { files: [{ name: `${stem(file.name)}.docx`, data: await buildDocx(blocks, { title: stem(file.name) }) }], summary: `Wrote the text of ${plural(doc.numPages, 'page')}.` }
      })
    },
  }),
  tool({
    name: 'pdf-to-excel',
    group: 'pdf',
    about: 'Put the tables and columns of a PDF into an Excel file, one sheet for each page.',
    accepts: ['pdf'],
    takes: 'each',
    options: { password: PASSWORD },
    async run([file], { password }, progress) {
      const tables = await tablesOf(file, password, progress)
      const XLSX = await loadSheetJs()
      const book = XLSX.utils.book_new()
      for (const { page, rows } of tables) XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), `Page ${page}`)
      const data = XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
      return { files: [{ name: `${stem(file.name)}.xlsx`, data: new Blob([data]) }], summary: `Wrote ${plural(tables.reduce((n, t) => n + t.rows.length, 0), 'row')} from ${plural(tables.length, 'page')}.` }
    },
  }),
  tool({
    name: 'pdf-to-csv',
    group: 'pdf',
    about: 'Read the tables and columns of a PDF as CSV.',
    accepts: ['pdf'],
    takes: 'each',
    options: { password: PASSWORD },
    async run([file], { password }, progress) {
      const tables = await tablesOf(file, password, progress)
      return { text: { name: `${stem(file.name)}.csv`, value: `${tables.map((t) => t.rows.map((r) => writeRow(r, ',').trimEnd()).join('\n')).join('\n\n')}\n` }, summary: `Read ${plural(tables.reduce((n, t) => n + t.rows.length, 0), 'row')} from ${plural(tables.length, 'page')}.` }
    },
  }),
  tool({
    name: 'pdf-to-powerpoint',
    group: 'pdf',
    about: 'Turn each page of a PDF into a PowerPoint slide with text that can be edited.',
    accepts: ['pdf'],
    takes: 'each',
    options: { mode: { type: 'choice', values: ['edit', 'exact'], default: 'edit', about: 'edit makes text boxes. exact shows each page as an image, with hidden text for the search.' } },
    async run([file], { mode }, progress) {
      const done = await pdfToSlides(file, { mode, dpi: 150 }, progress, new AbortController().signal)
      return {
        files: [{ name: `${stem(file.name)}.pptx`, data: done.blob }],
        summary: `Made ${plural(done.slides, 'slide')} with ${plural(done.textBoxes, 'text box', 'text boxes')}.`,
        notes: done.picturesOnly.length ? [`No text on page ${done.picturesOnly.join(', ')}, only a picture.`] : [],
      }
    },
  }),
  tool({
    name: 'extract-images-from-pdf',
    group: 'pdf',
    about: 'Save the images inside a PDF at their stored size.',
    accepts: ['pdf'],
    takes: 'each',
    options: { 'min-size': { type: 'number', default: 32, min: 1, whole: true, about: 'Leave out images with a side shorter than this, in pixels.' } },
    async run([file], o, progress) {
      const { images, skipped } = await withPdf(file, async (data) => {
        const lib = await loadPdfLib()
        const doc = await lib.PDFDocument.load(data, { updateMetadata: false })
        return extractImages(lib, doc, { minSide: o['min-size'], onProgress: (n, total) => progress(n / total) })
      })
      if (images.length === 0) throw new InputError(`${file.name} has no images of that size.${skipped.length ? ` ${plural(skipped.length, 'image')} left out: ${skipped[0].reason}.` : ''}`)
      return {
        files: images.map((i) => ({ name: `${stem(file.name)}-images/${i.filename}`, data: i.blob })),
        summary: `Saved ${plural(images.length, 'image')}.`,
        notes: skipped.length ? [`${plural(skipped.length, 'image')} left out: ${[...new Set(skipped.map((s) => s.reason))].join('; ')}.`] : [],
      }
    },
  }),
  tool({
    name: 'compare-pdf',
    group: 'pdf',
    about: 'Compare two versions of a PDF: which words changed, and a PDF report with frames around the changes.',
    accepts: ['pdf'],
    takes: 'all',
    min: 2,
    max: 2,
    options: { report: { type: 'flag', about: 'Also write the PDF report with both versions side by side.' } },
    async run([before, after], { report }, progress) {
      const signal = new AbortController().signal
      return readPdf(before, undefined, (a) =>
        readPdf(after, undefined, async (b) => {
          const results = await comparePdfs(a, b, progress, signal)
          const changed = results.filter((r) => r.changed)
          const lines = changed.map((r) => {
            const where = r.before && r.after ? `Page ${r.before}${r.after === r.before ? '' : ` (now page ${r.after})`}` : r.before ? `Page ${r.before} was removed` : `Page ${r.after} is new`
            const words = r.before && r.after ? r.words.filter((w) => w.type !== 'same').map((w) => `  ${w.type === 'added' ? '+' : '-'} ${w.words.join(' ')}`) : []
            return [where, ...(words.length || !r.before || !r.after ? words : ['  Only the look changed.'])].join('\n')
          })
          return {
            text: { name: 'changes.txt', value: changed.length ? lines.join('\n') : 'The two files are the same.' },
            ...(report && changed.length ? { files: [{ name: `${stem(after.name)}-changes.pdf`, data: await writeReport(a, b, [before.name, after.name], results, progress, signal) }] } : {}),
            summary: `${plural(changed.length, 'page')} of ${results.length} changed.`,
          }
        }),
      )
    },
  }),
  tool({
    name: 'images-to-pdf',
    group: 'pdf',
    about: 'Make one PDF from JPG, PNG, WebP, HEIC, TIFF and other images, one page for each.',
    accepts: ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'avif', 'gif', 'bmp', 'heic', 'heif', 'tiff', 'tif', 'svg'],
    takes: 'all',
    options: {
      page: { type: 'choice', values: ['image', 'a4', 'letter', 'legal', 'a3'], default: 'image', about: 'Page size. image makes each page as large as its image.' },
      margin: { type: 'number', default: 0, min: 0, max: 100, about: 'White edge in millimeters.' },
    },
    async run(files, { page, margin }, progress) {
      const { PDFDocument } = await loadPdfLib()
      const doc = await PDFDocument.create()
      const size = page === 'image' ? null : pageSizeById(page)
      for (const [i, file] of files.entries()) {
        for (const image of /^(heic|heif|tiff?|svg)$/.test(extensionOf(file.name)) ? await toRaster(file) : [file]) {
          const prepared = await prepareImage(image)
          URL.revokeObjectURL(prepared.previewUrl)
          const embedded = await embedPrepared(doc, prepared)
          const at = placeImage({ imageWidth: embedded.width, imageHeight: embedded.height, page: size, orientation: 'auto', margin: mmToPt(margin), fit: 'contain' })
          doc.addPage([at.pageWidth, at.pageHeight]).drawImage(embedded, { x: at.x, y: at.y, width: at.width, height: at.height })
        }
        progress((i + 1) / files.length, file.name)
      }
      doc.setProducer('onthisdevice.com')
      doc.setCreator('onthisdevice.com')
      return { files: [{ name: files.length === 1 ? `${stem(files[0].name)}.pdf` : 'images.pdf', data: pdfBlob(await doc.save()) }], summary: `Made a PDF with ${plural(doc.getPageCount(), 'page')}.` }
    },
  }),
]
