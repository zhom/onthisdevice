/** Word, Markdown, HTML and text files. */
import { docxToHtml, docxToRawText } from '@/components/tools/data/docx'
import { DEFAULT_TURNDOWN, createTurndown, tidyMarkdown } from '@/components/tools/data/markdownize'
import { buildDocx } from '@/components/tools/data/pdf-secure-docx'
import { markdownToBlocks as markdownToWord } from '@/components/tools/data/pdf-secure-md-blocks'
import { escapeHtml } from '@/components/tools/data/datautil'
import { readWorkbookFile, loadSheetJs } from '@/components/tools/data/workbook'
import { markdownToBlocks } from '@/components/tools/pdf-convert/markdown-blocks'
import { PdfWriter, mmToPt, pageSizeById, sanitizeForStandardFont } from '@/components/tools/pdf-convert/pdf-layout'
import { renderTablesToPdf } from '@/components/tools/pdf-convert/pdf-secure-table-pdf'
import { renderBlocks, type RichBlock } from '@/components/tools/pdf-convert/rich-blocks'
import { loadPdfLib } from '@/components/tools/pdf/pdf-shared'
import { marked } from 'marked'
import { InputError, pdfBlob, plural, stem, tool, type Result } from '../tool'

const PAPER = {
  page: { type: 'choice', values: ['a4', 'letter', 'legal', 'a3', 'a5'], default: 'a4', about: 'Page size.' },
  font: { type: 'choice', values: ['helvetica', 'times', 'courier'], default: 'helvetica', about: 'Font.' },
  size: { type: 'number', default: 11, min: 5, max: 40, about: 'Font size in points.' },
  margin: { type: 'number', default: 20, min: 0, max: 80, about: 'Margin in millimeters.' },
  'no-page-numbers': { type: 'flag', about: 'Leave out the page numbers.' },
} as const

interface Paper {
  page: string
  font: 'helvetica' | 'times' | 'courier'
  size: number
  margin: number
  'no-page-numbers': boolean
}

const newWriter = (o: Paper): Promise<PdfWriter> => {
  const margin = mmToPt(o.margin)
  return PdfWriter.create({ size: pageSizeById(o.page), margins: { top: margin, right: margin, bottom: margin, left: margin }, lineHeight: 1.42, family: o.font, pageNumbers: !o['no-page-numbers'] })
}

const lettersNote = (n: number): string[] => (n > 0 ? [`${plural(n, 'character')} not in the PDF fonts became a similar letter or a question mark. The fonts have Western European letters only.`] : [])

async function blocksToPdf(file: File, blocks: RichBlock[], images: number, o: Paper): Promise<Result> {
  if (blocks.length === 0) throw new InputError(`${file.name} has no text.`)
  const writer = await newWriter(o)
  const { dropped } = renderBlocks(writer, blocks, o.size)
  const bytes = await writer.save({ title: stem(file.name) })
  return {
    files: [{ name: `${stem(file.name)}.pdf`, data: pdfBlob(bytes) }],
    summary: `Made a PDF with ${plural(writer.pageCount, 'page')}.`,
    notes: [...(images > 0 ? [`${plural(images, 'image')} left out.`] : []), ...lettersNote(dropped)],
  }
}

const htmlToMarkdown = (html: string): string => tidyMarkdown(createTurndown(DEFAULT_TURNDOWN).turndown(html))
const bodyOf = (html: string): string => /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html)?.[1] ?? html

export const documentTools = [
  tool({
    name: 'docx-to-markdown',
    group: 'document',
    about: 'Turn a Word file into Markdown with its headings, lists, tables and links.',
    accepts: ['docx'],
    takes: 'each',
    options: { images: { type: 'flag', about: 'Put the images into the text as data addresses.' } },
    async run([file], { images }) {
      const { value, warnings } = await docxToHtml(file, { embedImages: images })
      return { text: { name: `${stem(file.name)}.md`, value: `${htmlToMarkdown(value).trim()}\n` }, summary: `Read ${file.name}.`, notes: warnings.filter((w) => !w.startsWith('Unrecognised')) }
    },
  }),
  tool({
    name: 'docx-to-text',
    group: 'document',
    about: 'Read the plain text of a Word file.',
    accepts: ['docx'],
    takes: 'each',
    options: {},
    async run([file]) {
      const { value } = await docxToRawText(file)
      return { text: { name: `${stem(file.name)}.txt`, value: `${value.trim()}\n` }, summary: `Read ${file.name}.` }
    },
  }),
  tool({
    name: 'word-to-pdf',
    group: 'document',
    about: 'Make a PDF from the text, headings, lists and tables of a Word file. Images and exact layout are not kept.',
    accepts: ['docx'],
    takes: 'each',
    options: PAPER,
    async run([file], o) {
      const { value } = await docxToHtml(file, { embedImages: false })
      const { blocks, images } = markdownToBlocks(htmlToMarkdown(value), { showLinkUrls: false })
      return blocksToPdf(file, blocks, images, o)
    },
  }),
  tool({
    name: 'html-to-markdown',
    group: 'document',
    about: 'Turn an HTML file into Markdown.',
    accepts: ['html', 'htm', 'xhtml'],
    takes: 'each',
    options: {},
    async run([file]) {
      const markdown = htmlToMarkdown(bodyOf(await file.text())).trim()
      if (markdown === '') throw new InputError(`${file.name} has no text in its body.`)
      return { text: { name: `${stem(file.name)}.md`, value: `${markdown}\n` }, summary: `Read ${file.name}.` }
    },
  }),
  tool({
    name: 'markdown-to-html',
    group: 'document',
    about: 'Turn Markdown into HTML.',
    accepts: ['md', 'markdown', 'txt'],
    takes: 'each',
    options: { page: { type: 'flag', about: 'Make a whole page with a head and a title, not only the content.' } },
    async run([file], { page }) {
      const body = marked.parse(await file.text(), { gfm: true, async: false }).trim()
      const html = page ? `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escapeHtml(stem(file.name))}</title>\n</head>\n<body>\n${body}\n</body>\n</html>` : body
      return { text: { name: `${stem(file.name)}.html`, value: `${html}\n` }, summary: `Converted ${file.name}. HTML inside the Markdown is kept as it is.` }
    },
  }),
  tool({
    name: 'markdown-to-word',
    group: 'document',
    about: 'Turn Markdown into a Word file with headings, lists and tables.',
    accepts: ['md', 'markdown', 'txt'],
    takes: 'each',
    options: {},
    async run([file]) {
      const blocks = markdownToWord(marked.lexer(await file.text()))
      if (blocks.length === 0) throw new InputError(`${file.name} is empty.`)
      return { files: [{ name: `${stem(file.name)}.docx`, data: await buildDocx(blocks, { title: stem(file.name) }) }], summary: `Converted ${file.name}.` }
    },
  }),
  tool({
    name: 'markdown-to-pdf',
    group: 'document',
    about: 'Turn Markdown into a PDF with headings, lists, tables and code.',
    accepts: ['md', 'markdown', 'txt'],
    takes: 'each',
    options: { ...PAPER, 'link-addresses': { type: 'flag', about: 'Write the address after each link.' } },
    async run([file], o) {
      const { blocks, images } = markdownToBlocks(await file.text(), { showLinkUrls: o['link-addresses'] })
      return blocksToPdf(file, blocks, images, o)
    },
  }),
  tool({
    name: 'text-to-pdf',
    group: 'document',
    about: 'Turn a plain text file into a PDF.',
    accepts: ['txt', 'text', 'log', 'md', 'csv'],
    takes: 'each',
    options: PAPER,
    async run([file], o) {
      const { text, dropped } = sanitizeForStandardFont((await file.text()).replace(/\r\n?/g, '\n'))
      if (text.trim() === '') throw new InputError(`${file.name} is empty.`)
      const writer = await newWriter(o)
      writer.writeRuns([{ text, style: o.font === 'courier' ? 'mono' : 'regular' }], { size: o.size, lineHeight: 1.42 })
      const bytes = await writer.save({ title: stem(file.name) })
      return { files: [{ name: `${stem(file.name)}.pdf`, data: pdfBlob(bytes) }], summary: `Made a PDF with ${plural(writer.pageCount, 'page')}.`, notes: lettersNote(dropped) }
    },
  }),
  tool({
    name: 'excel-to-pdf',
    group: 'document',
    about: 'Print the sheets of an Excel, ODS or CSV file into a PDF as tables.',
    accepts: ['xlsx', 'xls', 'xlsm', 'ods', 'csv', 'tsv'],
    takes: 'each',
    options: {
      page: { type: 'choice', values: ['a4', 'letter', 'legal', 'a3'], default: 'a4', about: 'Page size.' },
      portrait: { type: 'flag', about: 'Upright pages. The default is wide pages.' },
      size: { type: 'number', default: 8, min: 4, max: 20, about: 'Font size in points.' },
    },
    async run([file], { page, portrait, size }, progress) {
      const XLSX = await loadSheetJs()
      const book = await readWorkbookFile(file)
      const sheets = book.SheetNames.map((name) => ({ name, rows: XLSX.utils.sheet_to_json<string[]>(book.Sheets[name], { header: 1, raw: false, defval: '', blankrows: false }) })).filter((s) => s.rows.length > 0)
      if (sheets.length === 0) throw new InputError(`${file.name} has no rows.`)
      const report = await renderTablesToPdf(await loadPdfLib(), sheets, {
        pageSize: page, orientation: portrait ? 'portrait' : 'landscape', repeatHeader: true, fitToWidth: true, fontSize: size, gridLines: true, zebra: true, showSheetNames: sheets.length > 1,
        onProgress: (n, total) => progress(n / total),
      })
      return {
        files: [{ name: `${stem(file.name)}.pdf`, data: pdfBlob(report.bytes) }],
        summary: `Printed ${plural(report.rows, 'row')} on ${plural(report.pages, 'page')}.`,
        notes: [...(report.truncatedCells ? [`${plural(report.truncatedCells, 'cell')} did not fit and ended with "…".`] : []), ...lettersNote(report.replacedCharacters)],
      }
    },
  }),
]
