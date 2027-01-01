/** PDF tools that change what is on the pages or how the file is saved. */
import { PRESETS, compressPdf } from '@/components/tools/pdf/compress'
import { addPageNumbers, type Corner } from '@/components/tools/pdf/page-numbers'
import { flattenAnnotations } from '@/components/tools/pdf/pdf-edit-flatten'
import { decryptContext, encryptContext, readEncryption, serializeContext } from '@/components/tools/pdf/pdf-secure-doc'
import { ALL_PERMISSIONS, unlockKey } from '@/components/tools/pdf/pdf-secure-crypto'
import { copyBytes, displaySize, findUnsupportedCharacter, loadPdfLib } from '@/components/tools/pdf/pdf-shared'
import { addWatermark, type Mark } from '@/components/tools/pdf/watermark'
import type { WatermarkPosition } from '@/components/tools/pdf/watermark-layout'
import { formatBytes } from '@/lib/utils'
import type { PDFDocument, PDFField } from 'pdf-lib'
import { InputError, bytesOf, extensionOf, parseSize, pdfBlob, plural, stem, tool, type Progress } from '../tool'
import { openPdf, pagesOf, withPdf } from './pdf-file'

const CORNERS = ['bottom-center', 'bottom-left', 'bottom-right', 'top-center', 'top-left', 'top-right'] as const satisfies readonly Corner[]
const POSITIONS = ['middle-center', 'middle-left', 'middle-right', 'top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const satisfies readonly WatermarkPosition[]
const PAGES = { type: 'text', example: '2-', about: 'Pages such as 1-3, 7 or 10-. Default: all pages.' } as const

const PDF_PASSWORD = 'ONTHISDEVICE_PASSWORD'

/** The PDF fonts have Western European letters only. */
function checkText(text: string): void {
  const bad = findUnsupportedCharacter(text)
  if (bad) throw new InputError(`The character "${bad}" is not in the PDF fonts. Use Latin letters, digits and common punctuation.`)
}

function checkColor(color: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new InputError(`"${color}" is not a color. Write it as #ff0000.`)
  return color
}

/** From light to very small, until the file fits. */
const STEPS = [
  { dpi: 150, quality: 0.8 },
  { dpi: 110, quality: 0.62 },
  { dpi: 96, quality: 0.5 },
  { dpi: 72, quality: 0.5 },
  { dpi: 72, quality: 0.3 },
  { dpi: 50, quality: 0.25 },
  { dpi: 36, quality: 0.2 },
]

async function compressToSize(bytes: Uint8Array, limit: number, grayscale: boolean, progress: Progress) {
  if (bytes.length <= limit) return { bytes, mode: 'lossless' as const, kept: true }
  let best = await compressPdf(bytes, { mode: 'lossless', dpi: 0, quality: 0, grayscale: false, stripMeta: true })
  for (const [i, step] of STEPS.entries()) {
    if (best.bytes.length <= limit) break
    progress(i / STEPS.length, `${step.dpi} DPI`)
    const next = await compressPdf(bytes, { mode: 'raster', ...step, grayscale, stripMeta: true })
    if (next.bytes.length < best.bytes.length) best = next
  }
  return best
}

interface FieldInfo {
  name: string
  type: string
  value: string | boolean | string[]
  options?: string[]
  readOnly?: true
}

async function readField(field: PDFField): Promise<FieldInfo | null> {
  const lib = await loadPdfLib()
  const common = { name: field.getName(), ...(field.isReadOnly() ? { readOnly: true as const } : {}) }
  if (field instanceof lib.PDFTextField) return { ...common, type: 'text', value: field.getText() ?? '' }
  if (field instanceof lib.PDFCheckBox) return { ...common, type: 'checkbox', value: field.isChecked() }
  if (field instanceof lib.PDFRadioGroup) return { ...common, type: 'radio', value: field.getSelected() ?? '', options: field.getOptions() }
  if (field instanceof lib.PDFDropdown) return { ...common, type: 'dropdown', value: field.getSelected()[0] ?? '', options: field.getOptions() }
  if (field instanceof lib.PDFOptionList) return { ...common, type: 'list', value: field.getSelected(), options: field.getOptions() }
  return null
}

async function fillField(doc: PDFDocument, name: string, value: unknown): Promise<void> {
  const lib = await loadPdfLib()
  const field = doc.getForm().getFieldMaybe(name)
  if (!field) throw new InputError(`The form has no field "${name}". Run fill-pdf-form without --data to list the fields.`)
  const text = Array.isArray(value) ? value.map(String) : String(value ?? '')
  const wrong = (options: string[]) => new InputError(`"${String(value)}" is not a choice of the field "${name}". The choices are ${options.join(', ')}.`)
  if (field instanceof lib.PDFTextField) field.setText(String(text))
  else if (field instanceof lib.PDFCheckBox) {
    if (value === true || /^(true|yes|on|1)$/i.test(String(value))) field.check()
    else field.uncheck()
  } else if (field instanceof lib.PDFRadioGroup || field instanceof lib.PDFDropdown || field instanceof lib.PDFOptionList) {
    const choices = field.getOptions()
    const wanted = [text].flat().filter((t) => t !== '')
    if (wanted.some((t) => !choices.includes(t))) throw wrong(choices)
    if (wanted.length === 0) field.clear()
    else if (field instanceof lib.PDFRadioGroup) field.select(wanted[0])
    else field.select(wanted)
  } else throw new InputError(`The field "${name}" is a button or a signature, and cannot be filled in.`)
}

export const pdfEditTools = [
  tool({
    name: 'compress-pdf',
    group: 'pdf',
    about: 'Make a PDF smaller. Pages become images, so their text cannot be selected, unless you choose lossless.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      level: { type: 'choice', values: ['light', 'recommended', 'strong', 'lossless'], default: 'recommended', about: 'light is 150 DPI, recommended 110 DPI, strong 72 DPI. lossless keeps the text and saves less.' },
      size: { type: 'text', example: '500kb', about: 'Make the file at most this large, such as 500kb or 2mb. Replaces level.' },
      grayscale: { type: 'flag', about: 'Save the pages in gray.' },
    },
    async run([file], { level, size, grayscale }, progress) {
      const limit = size === undefined ? null : parseSize(size)
      const done = await withPdf(file, (bytes) =>
        limit === null
          ? compressPdf(
              bytes,
              { mode: level === 'lossless' ? 'lossless' : 'raster', ...(level === 'lossless' ? PRESETS.light : PRESETS[level]), grayscale, stripMeta: true },
              { onPage: (page, total) => progress(page / total, `page ${page} of ${total}`) },
            )
          : compressToSize(bytes, limit, grayscale, progress),
      )
      const notes = []
      if (!done.kept && done.mode === 'raster') notes.push('The pages are images now. Use --level lossless to keep the text.')
      if (limit !== null && done.bytes.length > limit) notes.push(`It cannot be made as small as ${size}. This is the smallest result.`)
      return {
        files: [{ name: `${stem(file.name)}-compressed.pdf`, data: pdfBlob(done.bytes) }],
        summary: done.kept ? `The file stays at ${formatBytes(file.size)}: it is as small as this tool can make it.` : `${formatBytes(file.size)} to ${formatBytes(done.bytes.length)}, ${Math.round((1 - done.bytes.length / file.size) * 100)}% smaller.`,
        notes,
      }
    },
  }),
  tool({
    name: 'add-page-numbers-to-pdf',
    group: 'pdf',
    about: 'Write page numbers on the pages of a PDF.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      format: { type: 'text', default: '{n}', example: 'Page {n} of {total}', about: 'The text. {n} is the number and {total} the last number.' },
      position: { type: 'choice', values: CORNERS, default: 'bottom-center', about: 'Where the number goes.' },
      start: { type: 'number', default: 1, whole: true, about: 'The first number.' },
      pages: PAGES,
      size: { type: 'number', default: 11, min: 4, max: 96, about: 'Font size in points.' },
      margin: { type: 'number', default: 28, min: 0, max: 200, about: 'Distance from the edge in points.' },
      color: { type: 'text', default: '#333333', example: '#333333', about: 'Text color.' },
      font: { type: 'choice', values: ['helvetica', 'times', 'courier'], default: 'helvetica', about: 'Font.' },
    },
    async run([file], o, progress) {
      checkText(o.format.replaceAll(/\{(n|total)\}/g, ''))
      const pages = pagesOf(o.pages, (await openPdf(file)).getPageCount()).sort((a, b) => a - b)
      const total = o.start + pages.length - 1
      const label = (index: number) => o.format.replaceAll('{n}', String(o.start + index)).replaceAll('{total}', String(total))
      const font = ({ helvetica: 'Helvetica', times: 'Times', courier: 'Courier' } as const)[o.font]
      const bytes = await withPdf(file, (data) => addPageNumbers(data, { pages, label, corner: o.position, size: o.size, margin: o.margin, color: checkColor(o.color), font, bold: false }, progress))
      return { files: [{ name: `${stem(file.name)}-numbered.pdf`, data: pdfBlob(bytes) }], summary: `Numbered ${plural(pages.length, 'page')}, from "${label(0)}" to "${label(pages.length - 1)}".` }
    },
  }),
  tool({
    name: 'watermark-pdf',
    group: 'pdf',
    about: 'Put a text or a PNG or JPG image on the pages of a PDF.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      text: { type: 'text', example: 'DRAFT', about: 'The text of the watermark.' },
      image: { type: 'text', example: 'logo.png', about: 'A PNG or JPG file, in place of the text.' },
      position: { type: 'choice', values: POSITIONS, default: 'middle-center', about: 'Where it goes.' },
      tile: { type: 'flag', about: 'Repeat it over the whole page.' },
      opacity: { type: 'number', default: 22, min: 1, max: 100, about: 'How solid it is, in percent.' },
      angle: { type: 'number', default: 45, min: -180, max: 180, about: 'Degrees counterclockwise.' },
      size: { type: 'number', default: 56, min: 6, max: 400, about: 'Font size of the text in points.' },
      width: { type: 'number', default: 40, min: 1, max: 100, about: 'Width of the image in percent of the page.' },
      color: { type: 'text', default: '#ef4444', example: '#ef4444', about: 'Color of the text.' },
      behind: { type: 'flag', about: 'Put it behind the content of the page.' },
      pages: PAGES,
    },
    async run([file], o, progress, disk) {
      if ((o.text === undefined) === (o.image === undefined)) throw new InputError('Give --text or --image.')
      const doc = await openPdf(file)
      const pages = pagesOf(o.pages, doc.getPageCount())
      let mark: Mark
      if (o.image !== undefined) {
        const format = extensionOf(o.image) === 'png' ? 'png' : 'jpg'
        if (!/^(png|jpe?g)$/.test(extensionOf(o.image))) throw new InputError(`${o.image} is not a PNG or JPG file.`)
        const picture = await disk.open(o.image)
        const bytes = await bytesOf(picture)
        const { width, height } = await createImageBitmap(picture)
        const page = doc.getPage(pages[0] - 1)
        const shown = displaySize(page.getWidth(), page.getHeight(), page.getRotation().angle).w * (o.width / 100)
        mark = { type: 'image', bytes, format, width: shown, height: (shown * height) / width }
      } else {
        const text = o.text ?? ''
        if (!text.trim()) throw new InputError('The text of the watermark is empty.')
        checkText(text)
        mark = { type: 'text', text, font: 'Helvetica', bold: true, size: o.size, color: checkColor(o.color) }
      }
      const bytes = await withPdf(file, (data) =>
        addWatermark(data, { mark, pages: new Set(pages), opacity: o.opacity / 100, angle: o.angle, position: o.position, margin: 36, tile: o.tile, gap: 48, behind: o.behind }, progress),
      )
      return { files: [{ name: `${stem(file.name)}-watermarked.pdf`, data: pdfBlob(bytes) }], summary: `Added the watermark to ${plural(pages.length, 'page')}.` }
    },
  }),
  tool({
    name: 'password-protect-pdf',
    group: 'pdf',
    about: 'Encrypt a PDF with AES-256, so it opens only with a password.',
    accepts: ['pdf'],
    takes: 'each',
    options: { password: { type: 'text', required: true, env: PDF_PASSWORD, example: 'password', about: 'The password for opening the file.' } },
    async run([file], { password }) {
      if (password === '') throw new InputError('The password is empty.')
      const bytes = await withPdf(file, async (data) => {
        const lib = await loadPdfLib()
        const doc = await lib.PDFDocument.load(data, { updateMetadata: false })
        doc.setProducer('onthisdevice.com')
        await doc.flush()
        await encryptContext(lib, doc.context, { userPassword: password, ownerPassword: password, permissions: ALL_PERMISSIONS })
        return serializeContext(lib, doc.context)
      })
      return { files: [{ name: `${stem(file.name)}-protected.pdf`, data: pdfBlob(bytes) }], summary: 'Encrypted with AES-256. The file cannot be opened without the password.' }
    },
  }),
  tool({
    name: 'unlock-pdf',
    group: 'pdf',
    about: 'Remove the password and the restrictions from a PDF whose password you know.',
    accepts: ['pdf'],
    takes: 'each',
    options: { password: { type: 'text', default: '', env: PDF_PASSWORD, example: 'password', about: 'The password. Leave it out when the file opens without one.' } },
    async run([file], { password }) {
      const bytes = await withPdf(file, async (data) => {
        const lib = await loadPdfLib()
        const context = await lib.PDFParser.forBytesWithOptions(copyBytes(data), 200, false, false).parseDocument()
        const info = readEncryption(lib, context)
        if (!info) throw new InputError(`${file.name} is not encrypted.`)
        const unlocked = await unlockKey(info, password)
        if (!unlocked) throw new InputError(password ? 'That password is wrong.' : `${file.name} needs its password.`)
        await decryptContext(lib, context, info, unlocked.key)
        return serializeContext(lib, context)
      })
      return { files: [{ name: `${stem(file.name)}-unlocked.pdf`, data: pdfBlob(bytes) }], summary: 'Removed the password. Text, links and bookmarks are kept.' }
    },
  }),
  tool({
    name: 'fill-pdf-form',
    group: 'pdf',
    about: 'List the fields of a PDF form, or fill them in from JSON.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      data: { type: 'text', example: '{"Name":"Ada"}', about: 'JSON with a value for each field, or the path of a JSON file. Without it, the tool lists the fields.' },
      flatten: { type: 'flag', about: 'Make the values part of the page, so they cannot be changed.' },
    },
    async run([file], { data, flatten }, _progress, disk) {
      const doc = await openPdf(file)
      const fields = (await Promise.all(doc.getForm().getFields().map(readField))).filter((f) => f !== null)
      if (fields.length === 0) throw new InputError(`${file.name} has no form fields.`)
      if (data === undefined) return { text: { name: `${stem(file.name)}-fields.json`, value: JSON.stringify(fields, null, 2) }, summary: `${plural(fields.length, 'field')}.` }
      const json = data.trimStart().startsWith('{') ? data : await (await disk.open(data)).text()
      let values: unknown
      try {
        values = JSON.parse(json)
      } catch {
        throw new InputError('--data is not valid JSON.')
      }
      if (typeof values !== 'object' || values === null || Array.isArray(values)) throw new InputError('--data must be a JSON object: {"Name of the field": "value"}.')
      const bytes = await withPdf(file, async () => {
        for (const [name, value] of Object.entries(values)) await fillField(doc, name, value)
        const form = doc.getForm()
        form.updateFieldAppearances(await doc.embedFont('Helvetica'))
        if (flatten) form.flatten()
        return doc.save({ useObjectStreams: false })
      })
      return { files: [{ name: `${stem(file.name)}-filled.pdf`, data: pdfBlob(bytes) }], summary: `Filled in ${plural(Object.keys(values).length, 'field')} of ${fields.length}.` }
    },
  }),
  tool({
    name: 'flatten-pdf',
    group: 'pdf',
    about: 'Make form fields, stamps and comments a fixed part of the pages.',
    accepts: ['pdf'],
    takes: 'each',
    options: {},
    async run([file]) {
      const lib = await loadPdfLib()
      const doc = await openPdf(file)
      const form = doc.getForm()
      const fields = form.getFields().length
      const result = await withPdf(file, async () => {
        if (fields > 0) {
          form.updateFieldAppearances(await doc.embedFont('Helvetica'))
          form.flatten()
        }
        return { ...flattenAnnotations(lib, doc, { keepLinks: true }), bytes: await doc.save({ useObjectStreams: false }) }
      })
      return { files: [{ name: `${stem(file.name)}-flattened.pdf`, data: pdfBlob(result.bytes) }], summary: `Flattened ${plural(fields, 'form field')} and ${plural(result.drawn, 'annotation')}. Links still work.` }
    },
  }),
]
