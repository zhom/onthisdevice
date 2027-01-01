/** Tools that take personal data, secrets and hidden data out of files. */
import { writeDetails } from '@/components/tools/pdf/details'
import { loadPdfLib } from '@/components/tools/pdf/pdf-shared'
import { transformColumn, type ColumnPlan, type Engine } from '@/components/tools/redact/docs/anonymize-table'
import type { StripOptions } from '@/components/tools/redact/docs/meta-image'
import { readMeta, sniff, stripMeta } from '@/components/tools/redact/docs/meta-read'
import { burnRedactions } from '@/components/tools/redact/docs/pdf-burn'
import { checkPdf, problemCount, reportText } from '@/components/tools/redact/docs/pdf-check'
import { rangeRects, readPageText, type PageText, type Rect } from '@/components/tools/redact/docs/pdf-text'
import { readTable, writeTable } from '@/components/tools/redact/docs/table-io'
import { RULES, parseHar, sanitizeHar, type RuleId } from '@/lib/files/har/sanitize'
import { ACTION_NAMES, classifyColumn, defaultAction, importHmacKey, randomKeyHex, type ColumnAction } from '@/lib/ml/text/columns'
import { filterTypes, findListed, mergeSpans } from '@/lib/ml/text/merge'
import { findPii } from '@/lib/ml/text/pii-rules'
import { Replacer, loadFaker, maskSpans } from '@/lib/ml/text/placeholders'
import { findSecrets } from '@/lib/ml/text/secret-rules'
import { TYPE_BY_ID, TYPE_INFO, defaultTypes, type EntityType, type Span } from '@/lib/ml/text/types'
import { InputError, bytesOf, extensionOf, pdfBlob, plural, stem, tool } from '../tool'
import { readPdf } from './pdf-convert'
import { openPdf, withPdf } from './pdf-file'

const KIND_IDS = TYPE_INFO.map((t) => t.type.toLowerCase())
const KINDS = { type: 'text', example: 'email,phone', about: `Only these kinds: ${KIND_IDS.join(', ')}. "none" leaves the search to --hide. Default: all except org, location, url, date and product.` } as const
const HIDE = { type: 'list', about: 'A word or a name to hide everywhere, in capital and small letters.' } as const
const NAMES_NOTE = 'Patterns find a name only after a title or a label, such as "Dr Anna Berg" or "Name: Anna Berg". Add other names with --hide, and read the result before you share it.'

function kindsOf(text: string | undefined): Set<EntityType> {
  if (text === undefined) return defaultTypes()
  const wanted = text.split(',').map((k) => k.trim().toLowerCase()).filter((k) => k !== '' && k !== 'none')
  const wrong = wanted.find((k) => !KIND_IDS.includes(k))
  if (wrong) throw new InputError(`There is no kind "${wrong}". The kinds are ${KIND_IDS.join(', ')}.`)
  return new Set(wanted.map((k) => k.toUpperCase() as EntityType))
}

function find(text: string, kinds: ReadonlySet<EntityType>, terms: string[]): Span[] {
  const found = mergeSpans(text, filterTypes([...findPii(text), ...findSecrets(text)], kinds))
  // A chosen word inside an email address is hidden with the address.
  const listed = findListed(text, terms).filter((l) => !found.some((f) => f.start <= l.start && f.end >= l.end))
  return mergeSpans(text, [...found, ...listed])
}

/** "3 emails, 1 phone number" */
function countText(spans: readonly Span[]): string {
  const counts = new Map<string, { n: number; one: string; many: string }>()
  for (const s of spans) {
    const key = s.source === 'list' ? 'list' : s.type
    const entry = counts.get(key) ?? { n: 0, one: s.source === 'list' ? 'chosen word' : TYPE_BY_ID[s.type].one, many: s.source === 'list' ? 'chosen words' : TYPE_BY_ID[s.type].name.toLowerCase() }
    entry.n++
    counts.set(key, entry)
  }
  return [...counts.values()].map((c) => `${c.n} ${c.n === 1 ? c.one : c.many}`).join(', ')
}

async function readText(file: File): Promise<string> {
  const text = await file.text()
  if (text.slice(0, 8192).includes('\0')) throw new InputError(`${file.name} is not a text file.`)
  return text
}

async function pageTexts(file: File, bytes: Uint8Array): Promise<PageText[]> {
  return readPdf(new File([bytes as Uint8Array<ArrayBuffer>], file.name), undefined, async (doc) => {
    const pages: PageText[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      pages.push(await readPageText(page, n))
      page.cleanup()
    }
    return pages
  })
}

/** "email=hash" to the column and the action. */
function readRule(rule: string, header: readonly string[]): { index: number; action: ColumnAction } {
  const at = rule.lastIndexOf('=')
  const name = rule.slice(0, at).trim()
  const action = rule.slice(at + 1).trim()
  const index = header.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase())
  if (at < 1 || index < 0) throw new InputError(`There is no column "${at < 1 ? rule : name}". Write it as email=hash. The columns are ${header.join(', ')}.`)
  if (!Object.hasOwn(ACTION_NAMES, action)) throw new InputError(`"${action}" is not an action. The actions are ${Object.keys(ACTION_NAMES).join(', ')}.`)
  return { index, action: action as ColumnAction }
}

const STRIP: StripOptions = { keepIcc: true, keepOrientation: true }

export const privacyTools = [
  tool({
    name: 'redact-text',
    group: 'privacy',
    about: 'Hide emails, phone numbers, card numbers, addresses, IDs, API keys and passwords in a text file.',
    accepts: [],
    takes: 'each',
    options: {
      kinds: KINDS,
      hide: HIDE,
      style: { type: 'choice', values: ['numbered', 'label', 'block', 'fake'], default: 'numbered', about: 'numbered writes [EMAIL 1], the same for equal values. label writes [EMAIL], block writes squares, fake writes invented values.' },
    },
    async run([file], { kinds, hide, style }) {
      const text = await readText(file)
      const spans = find(text, kindsOf(kinds), hide)
      const { output } = maskSpans(text, spans, style, new Replacer(style === 'fake' ? await loadFaker() : null))
      return { text: { name: `${stem(file.name)}-redacted.${extensionOf(file.name) || 'txt'}`, value: output }, summary: spans.length ? `Hid ${countText(spans)}.` : 'Found nothing to hide.', notes: [NAMES_NOTE] }
    },
  }),
  tool({
    name: 'secrets-scrubber',
    group: 'privacy',
    about: 'Hide API keys, tokens, private keys and passwords in logs, code and configuration files.',
    accepts: [],
    takes: 'each',
    options: { hosts: { type: 'flag', about: 'Hide the names of internal hosts too.' }, hide: HIDE },
    async run([file], { hosts, hide }) {
      const text = await readText(file)
      const spans = mergeSpans(text, [...findSecrets(text, { hosts }), ...findListed(text, hide)])
      const { output } = maskSpans(text, spans, 'numbered', new Replacer())
      const found = [...new Set(spans.map((s) => s.label ?? 'chosen word'))]
      return { text: { name: `${stem(file.name)}-scrubbed.${extensionOf(file.name) || 'txt'}`, value: output }, summary: spans.length ? `Hid ${plural(spans.length, 'secret')}: ${found.join(', ')}.` : 'Found no secrets.', notes: ['Patterns can miss a secret. Change each key that was already shared.'] }
    },
  }),
  tool({
    name: 'redact-pdf',
    group: 'privacy',
    about: 'Black out personal data and chosen words in a PDF. Changed pages become images, so nothing stays under the boxes.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      kinds: KINDS,
      hide: HIDE,
      dpi: { type: 'number', default: 200, min: 72, max: 400, whole: true, about: 'Resolution of the pages that become images.' },
      'all-pages': { type: 'flag', about: 'Make every page an image, not only the changed ones.' },
    },
    async run([file], o, progress) {
      const kinds = kindsOf(o.kinds)
      const bytes = await bytesOf(file)
      const pages = await pageTexts(file, bytes)
      if (pages.every((p) => p.text.trim() === '')) throw new InputError(`${file.name} has no text to search, because it is a scan. Redact it in the browser: https://onthisdevice.com/redact-scanned-document`)
      const boxes = new Map<number, Rect[]>()
      const hidden = new Set<string>()
      const all: Span[] = []
      for (const page of pages) {
        const spans = find(page.text, kinds, o.hide)
        for (const { start, end } of spans) hidden.add(page.text.slice(start, end))
        if (spans.length) boxes.set(page.page, spans.flatMap(({ start, end }) => rangeRects(page, start, end)))
        all.push(...spans)
      }
      if (all.length === 0) throw new InputError(`Found nothing to hide in ${file.name}. ${NAMES_NOTE}`)
      const done = await withPdf(file, () => burnRedactions(bytes, boxes, { dpi: o.dpi, quality: 0.9, rasterAll: o['all-pages'] }, (p) => progress(p.done / Math.max(1, p.total), p.label)))
      // None of the hidden values may still be in the text of the new file.
      const flat = (await pageTexts(file, done.bytes)).map((p) => p.text).join('\n').replace(/\s+/g, ' ').toLowerCase()
      const left = [...hidden].filter((value) => value.trim().length >= 3 && flat.includes(value.replace(/\s+/g, ' ').toLowerCase()))
      if (left.length) throw new InputError(`${plural(left.length, 'hidden value')} would still be in the text of another page, so nothing was written. Use --all-pages.`)
      const scans = pages.filter((p) => p.text.trim() === '').map((p) => p.page)
      return {
        files: [{ name: `${stem(file.name)}-redacted.pdf`, data: pdfBlob(done.bytes) }],
        summary: `Hid ${countText(all)} on ${plural(boxes.size, 'page')}. Properties, bookmarks, comments and attachments are gone too.`,
        notes: [...(scans.length ? [`Page ${scans.join(', ')} has no text, so nothing was searched there.`] : []), NAMES_NOTE],
      }
    },
  }),
  tool({
    name: 'pdf-redaction-checker',
    group: 'privacy',
    about: 'Check a redacted PDF for text under the boxes, hidden layers, old versions, comments and properties.',
    accepts: ['pdf'],
    takes: 'each',
    options: {},
    async run([file], _options, progress) {
      const report = await withPdf(file, (bytes) => checkPdf(bytes, (n, total, label) => progress(n / Math.max(1, total), label)))
      const problems = problemCount(report)
      return { text: { name: `${stem(file.name)}-check.txt`, value: `${reportText(file.name, report)}\n` }, summary: problems ? `Found ${plural(problems, 'thing')} that can be read out of ${file.name}.` : `Found nothing hidden in ${file.name}.` }
    },
  }),
  tool({
    name: 'anonymize-csv',
    group: 'privacy',
    about: 'Mask, hash, replace or drop the personal columns of a CSV, Excel or JSON table. It recognizes the columns itself.',
    accepts: ['csv', 'tsv', 'txt', 'xlsx', 'xls', 'ods', 'json'],
    takes: 'each',
    options: {
      column: { type: 'list', about: 'An action for one column, such as email=hash. The actions are keep, mask, hash, fake, redact and drop.' },
      key: { type: 'text', env: 'ONTHISDEVICE_HASH_KEY', example: '64 hex digits', about: 'The key for the hashes. The same key gives the same hashes in another file.' },
    },
    async run([file], { column, key }, progress) {
      if (key !== undefined && !/^(?:[0-9a-f]{2}){16,}$/i.test(key)) throw new InputError('The key needs 32 or more hex digits.')
      const table = await readTable(file)
      const plans = table.header.map((name, i): ColumnPlan => {
        const kind = classifyColumn(name, table.rows.slice(0, 300).map((r) => r[i]))
        return { kind, action: defaultAction(kind) }
      })
      for (const { index, action } of column.map((rule) => readRule(rule, table.header))) plans[index] = { ...plans[index], action }
      const engine: Engine = { replacer: new Replacer(await loadFaker()), key: await importHmacKey(key ?? randomKeyHex()), textStyle: 'label' }
      const values: string[][] = []
      for (const [i, plan] of plans.entries()) values.push(await transformColumn(table.rows.map((r) => r[i]), plan, engine, (p) => progress((i + p) / plans.length, table.header[i])))
      const kept = plans.flatMap((p, i) => (p.action === 'drop' ? [] : [i]))
      const data = await writeTable(table, kept.map((i) => ({ source: i, header: table.header[i], kept: plans[i].action === 'keep' })), table.rows.map((_, r) => kept.map((i) => values[i][r])))
      return {
        files: [{ name: `${stem(file.name)}-anonymized.${table.format === 'xlsx' ? 'xlsx' : extensionOf(file.name)}`, data }],
        summary: `Changed ${plural(plans.filter((p) => p.action !== 'keep').length, 'column')} of ${plans.length} in ${plural(table.rows.length, 'row')}.`,
        notes: [plans.map((p, i) => `${table.header[i]}=${p.action}`).join(', '), ...((table.sheets?.length ?? 0) > 1 ? [`Only the sheet ${table.sheet} is in the new file.`] : [])],
      }
    },
  }),
  tool({
    name: 'har-sanitizer',
    group: 'privacy',
    about: 'Take cookies, tokens, passwords and the content of requests out of a HAR file before you share it.',
    accepts: ['har', 'json'],
    takes: 'each',
    options: {
      'keep-bodies': { type: 'flag', about: 'Keep what was sent and received. Tokens and emails in it are still removed.' },
      ips: { type: 'flag', about: 'Remove IP addresses too.' },
      hide: HIDE,
    },
    async run([file], o) {
      const rules = new Set<RuleId>(RULES.filter((r) => r.on).map((r) => r.id))
      if (o['keep-bodies']) for (const id of ['request-body', 'response-body'] as const) rules.delete(id)
      if (o.ips) rules.add('ip')
      const { har, removals, requests } = sanitizeHar(parseHar(await file.text()), rules, o.hide)
      return {
        files: [{ name: `${stem(file.name)}-clean.har`, data: new Blob([JSON.stringify(har, null, 2)]) }],
        summary: `Removed ${plural(removals.reduce((n, r) => n + r.count, 0), 'value')} from ${plural(requests, 'request')}.`,
        notes: removals.length ? [removals.map((r) => `${r.name}: ${r.count}`).join(', ')] : [],
      }
    },
  }),
  tool({
    name: 'remove-metadata',
    group: 'privacy',
    about: 'Remove the hidden data from photos, videos, PDF, Word, Excel and PowerPoint files, such as place, camera and author. The image quality does not change.',
    accepts: ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'heic', 'heif', 'avif', 'mp4', 'mov', 'm4v', 'pdf', 'docx', 'xlsx', 'pptx'],
    takes: 'each',
    options: {},
    async run([file]) {
      const bytes = await bytesOf(file)
      const kind = sniff(bytes, file.name)
      if (!kind) throw new InputError(`${file.name} is not a file of the type that its name says.`)
      const before = await readMeta(bytes, kind)
      const clean = await stripMeta(bytes, kind, STRIP)
      const left = await readMeta(clean, kind)
      return {
        files: [{ name: `${stem(file.name)}-clean.${extensionOf(file.name)}`, data: new Blob([clean as Uint8Array<ArrayBuffer>], { type: file.type }) }],
        summary: before.length ? `Removed from ${file.name}: ${before.map((f) => f.label).join(', ')}.` : `${file.name} had no metadata.`,
        notes: left.length ? [`Still there: ${left.map((f) => `${f.label} ${f.value}`).join(', ')}.`] : [],
      }
    },
  }),
  tool({
    name: 'pdf-metadata-editor',
    group: 'privacy',
    about: 'Show, change or remove the title, author, keywords and other properties of a PDF.',
    accepts: ['pdf'],
    takes: 'each',
    options: {
      title: { type: 'text', about: 'New title.' },
      author: { type: 'text', about: 'New author.' },
      subject: { type: 'text', about: 'New subject.' },
      keywords: { type: 'text', example: 'a,b', about: 'New keywords.' },
      clear: { type: 'flag', about: 'Remove all properties that you do not set here.' },
    },
    async run([file], { title, author, subject, keywords, clear }) {
      const lib = await loadPdfLib()
      const doc = await openPdf(file)
      const now = {
        title: doc.getTitle() ?? '', author: doc.getAuthor() ?? '', subject: doc.getSubject() ?? '', keywords: doc.getKeywords() ?? '',
        creator: doc.getCreator() ?? '', producer: doc.getProducer() ?? '', created: doc.getCreationDate() ?? null, modified: doc.getModificationDate() ?? null,
      }
      const changes = Object.fromEntries(Object.entries({ title, author, subject, keywords }).filter(([, v]) => v !== undefined))
      if (!clear && Object.keys(changes).length === 0) {
        const details = { ...now, pages: doc.getPageCount(), xmp: doc.catalog.has(lib.PDFName.of('Metadata')) }
        return { text: { name: `${stem(file.name)}-properties.json`, value: `${JSON.stringify(details, null, 2)}\n` }, summary: `Read ${file.name}.` }
      }
      const base = clear ? { title: '', author: '', subject: '', keywords: '', creator: '', producer: '', created: null, modified: null } : now
      writeDetails(lib, doc, { ...base, ...changes }, true)
      return { files: [{ name: `${stem(file.name)}-metadata.pdf`, data: pdfBlob(await doc.save({ useObjectStreams: false })) }], summary: clear ? 'Removed the old properties.' : `Changed ${Object.keys(changes).join(', ')}.` }
    },
  }),
]
