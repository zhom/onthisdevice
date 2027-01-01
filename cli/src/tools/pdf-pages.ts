/** PDF tools that work with whole pages. */
import { allPages, loadPdfLib, normalizeAngle } from '@/components/tools/pdf/pdf-shared'
import { InputError, pdfBlob, plural, stem, tool } from '../tool'
import { openPdf, pageText, pagesOf, savePages } from './pdf-file'

const PAGES = 'Pages such as 1-3, 7, 10-, last, odd or even.'

export const pdfPageTools = [
  tool({
    name: 'merge-pdf',
    group: 'pdf',
    about: 'Join PDF files into one, in the order you name them.',
    accepts: ['pdf'],
    takes: 'all',
    min: 2,
    options: {
      pages: { type: 'list', about: 'The pages to take from each file, in the order of the files. Give one value for each file, such as 1-3 or all.' },
    },
    async run(files, { pages }, progress) {
      if (pages.length > 0 && pages.length !== files.length) throw new InputError(`Give --pages once for each file: ${files.length} times, or not at all.`)
      const sources = []
      for (const [i, file] of files.entries()) {
        const doc = await openPdf(file)
        sources.push({ doc, pages: pagesOf(pages[i], doc.getPageCount()) })
        progress((i + 1) / (files.length + 1), file.name)
      }
      const total = sources.reduce((n, s) => n + s.pages.length, 0)
      return { files: [await savePages(sources, 'merged.pdf')], summary: `Merged ${files.length} files into ${plural(total, 'page')}.` }
    },
  }),
  tool({
    name: 'split-pdf',
    group: 'pdf',
    about: 'Split a PDF into several files: by ranges, or after every few pages.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      ranges: { type: 'text', example: '1-3,4-9,10-', about: 'One file for each range.' },
      every: { type: 'number', min: 1, whole: true, about: 'One file for this many pages. Without ranges, the default is 1.' },
    },
    async run([file], { ranges, every }, progress) {
      if (ranges !== undefined && every !== undefined) throw new InputError('Use --ranges or --every, not both.')
      const doc = await openPdf(file)
      const count = doc.getPageCount()
      const size = every ?? 1
      const groups = ranges
        ? ranges.split(/[,;]+/).filter((r) => r.trim()).map((r) => pagesOf(r, count))
        : Array.from({ length: Math.ceil(count / size) }, (_, i) => allPages(count).slice(i * size, (i + 1) * size))
      const digits = String(groups.length).length
      const files = []
      for (const [i, pages] of groups.entries()) {
        const label = pages.length === 1 ? `p${pages[0]}` : `p${pages[0]}-${pages[pages.length - 1]}`
        files.push(await savePages([{ doc, pages }], `${stem(file.name)}_${String(i + 1).padStart(digits, '0')}_${label}.pdf`))
        progress((i + 1) / groups.length)
      }
      return { files, summary: `Split ${plural(count, 'page')} into ${plural(files.length, 'file')}.` }
    },
  }),
  tool({
    name: 'extract-pdf-pages',
    group: 'pdf',
    about: 'Save chosen pages of a PDF as a new PDF.',
    accepts: ['pdf'],
    takes: 'each',
    options: { pages: { type: 'text', required: true, example: '1-3,7', about: PAGES } },
    async run([file], { pages }) {
      const doc = await openPdf(file)
      const chosen = pagesOf(pages, doc.getPageCount())
      return { files: [await savePages([{ doc, pages: chosen }], `${stem(file.name)}-pages.pdf`)], summary: `Saved ${pageText(chosen)} of ${doc.getPageCount()}.` }
    },
  }),
  tool({
    name: 'delete-pages-from-pdf',
    group: 'pdf',
    about: 'Remove pages from a PDF.',
    accepts: ['pdf'],
    takes: 'each',
    options: { pages: { type: 'text', required: true, example: '2,5-6', about: PAGES } },
    async run([file], { pages }) {
      const doc = await openPdf(file)
      const count = doc.getPageCount()
      const removed = new Set(pagesOf(pages, count))
      const kept = allPages(count).filter((p) => !removed.has(p))
      if (kept.length === 0) throw new InputError('That removes every page. Leave at least one.')
      return { files: [await savePages([{ doc, pages: kept }], `${stem(file.name)}-pages-removed.pdf`)], summary: `Removed ${pageText([...removed])}. ${plural(kept.length, 'page')} left.` }
    },
  }),
  tool({
    name: 'organize-pdf',
    group: 'pdf',
    about: 'Put the pages of a PDF in a new order. Pages you leave out go to the end.',
    accepts: ['pdf'],
    takes: 'each',
    options: { order: { type: 'text', required: true, example: '3,1,2', about: 'The new order. 9-1 turns a part around.' } },
    async run([file], { order }) {
      const doc = await openPdf(file)
      const first = pagesOf(order, doc.getPageCount())
      const pages = [...first, ...allPages(doc.getPageCount()).filter((p) => !first.includes(p))]
      return { files: [await savePages([{ doc, pages }], `${stem(file.name)}-organized.pdf`)], summary: `The new order is ${pages.length > 40 ? `${pages.slice(0, 40).join(', ')}, …` : pages.join(', ')}.` }
    },
  }),
  tool({
    name: 'rotate-pdf',
    group: 'pdf',
    about: 'Turn the pages of a PDF by 90, 180 or 270 degrees.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      angle: { type: 'choice', values: ['90', '180', '270', '-90'], default: '90', about: 'Degrees clockwise.' },
      pages: { type: 'text', example: '1-3,7', about: `${PAGES} Default: all pages.` },
    },
    async run([file], { angle, pages }) {
      const { degrees } = await loadPdfLib()
      const doc = await openPdf(file)
      const chosen = pagesOf(pages, doc.getPageCount())
      for (const n of chosen) {
        const page = doc.getPage(n - 1)
        page.setRotation(degrees(normalizeAngle(page.getRotation().angle + Number(angle))))
      }
      doc.setProducer('onthisdevice.com')
      return { files: [{ name: `${stem(file.name)}-rotated.pdf`, data: pdfBlob(await doc.save({ useObjectStreams: true })) }], summary: `Turned ${pageText(chosen)} by ${angle} degrees.` }
    },
  }),
]
