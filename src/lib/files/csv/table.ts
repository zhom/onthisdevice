/** One CSV file of any size: where each row is, and reading, searching and sorting of rows. */
import { BlobSink, CHUNK, readRange } from '../archive/chunks'
import { UserError, type Report } from '../jobs'
import { detectEncoding } from '../text/encoding'
import { RecordScanner, detectDelimiter, looksLikeHeader, parseRows, type Delimiter } from './records'

export interface CsvOptions {
  delimiter?: Delimiter
  encoding?: string
}

export interface CsvInfo {
  delimiter: Delimiter
  encoding: string
  /** Rows in the file, with the header. */
  records: number
  columns: number
  hasHeader: boolean
  firstRow: string[]
  /** A quote that never closes makes the rest of the file one cell. */
  openQuote: boolean
}

export interface CsvTable {
  info: CsvInfo
  /** The file as UTF-8 without a byte order mark. */
  data: Blob
  /** Start of every record, then the end of the last one. */
  offsets: Float64Array
}

/** A growing list of numbers without the cost of a normal array. */
class Numbers {
  length = 0
  private data = new Float64Array(1 << 14)
  push(n: number): void {
    if (this.length === this.data.length) {
      const next = new Float64Array(this.data.length * 2)
      next.set(this.data)
      this.data = next
    }
    this.data[this.length++] = n
  }
  last = (): number => this.data[this.length - 1]
  take = (): Float64Array => this.data.slice(0, this.length)
}

async function toUtf8(file: Blob, encoding: string): Promise<Blob> {
  const decoder = new TextDecoder(encoding)
  const encoder = new TextEncoder()
  const out = new BlobSink()
  for (let at = 0; at < file.size; at += CHUNK) out.write(encoder.encode(decoder.decode(await readRange(file, at, at + CHUNK), { stream: true })))
  out.write(encoder.encode(decoder.decode()))
  return out.toBlob()
}

export async function openCsv(file: Blob, options: CsvOptions = {}, report?: Report): Promise<CsvTable> {
  const head = await readRange(file, 0, CHUNK)
  if (head[0] === 0x50 && head[1] === 0x4b) throw new UserError('This is an Excel or ZIP file, not a CSV. Open it with Excel to CSV first.')
  const encoding = options.encoding ?? detectEncoding(head, file.size > CHUNK).encoding
  let data = encoding === 'utf-8' ? file : await toUtf8(file, encoding)
  const mark = await readRange(data, 0, 3)
  if (mark[0] === 0xef && mark[1] === 0xbb && mark[2] === 0xbf) data = data.slice(3)

  const sample = new TextDecoder().decode(await readRange(data, 0, 256 * 1024))
  const delimiter = options.delimiter ?? detectDelimiter(sample)
  const scanner = new RecordScanner(delimiter)
  const starts = new Numbers()
  let from = 0
  let tail = new Uint8Array(0)
  // Empty lines are not records. A record of one or two bytes can be only a line end.
  const end = (position: number, bytes: Uint8Array, base: number) => {
    const size = position - from
    const blank = size <= 2 && Array.from({ length: size }, (_, i) => (from + i >= base ? bytes[from + i - base] : tail[tail.length - (base - from - i)])).every((b) => b === 10 || b === 13)
    if (!blank) starts.push(from)
    from = position
  }
  for (let at = 0; at < data.size; at += CHUNK) {
    const bytes = await readRange(data, at, at + CHUNK)
    scanner.push(bytes, (position) => end(position, bytes, at))
    tail = bytes.slice(-2)
    report?.(Math.min(1, (at + bytes.length) / data.size))
  }
  const closed = scanner.finish((position) => end(position, new Uint8Array(0), data.size))
  if (from < data.size) starts.push(from)
  if (starts.length === 0) throw new UserError('This file has no rows.')
  starts.push(data.size)
  const offsets = starts.take()
  const first = parseRows(sample, delimiter).slice(0, 50)
  return {
    data,
    offsets,
    info: { delimiter, encoding, records: offsets.length - 1, columns: Math.max(...first.map((r) => r.length)), hasHeader: looksLikeHeader(first), firstRow: first[0] ?? [], openQuote: !closed },
  }
}

const cleanRow = (rows: string[][]): string[] => rows[0] ?? ['']

/** Rows by number. Neighbors are read together. */
export async function readRows(t: CsvTable, numbers: ArrayLike<number>): Promise<string[][]> {
  const out: string[][] = []
  const decoder = new TextDecoder()
  for (let i = 0; i < numbers.length; ) {
    let j = i + 1
    while (j < numbers.length && numbers[j] === numbers[j - 1] + 1 && t.offsets[numbers[j] + 1] - t.offsets[numbers[i]] < CHUNK) j++
    const base = t.offsets[numbers[i]]
    const bytes = await readRange(t.data, base, t.offsets[numbers[j - 1] + 1])
    for (let k = i; k < j; k++) out.push(cleanRow(parseRows(decoder.decode(bytes.subarray(t.offsets[numbers[k]] - base, t.offsets[numbers[k] + 1] - base)), t.info.delimiter)))
    i = j
  }
  return out
}

/** Goes through all rows from `first` on, a few MB at a time. */
export async function eachRow(t: CsvTable, first: number, use: (row: string[], index: number, bytes: Uint8Array) => void, report?: Report): Promise<void> {
  const decoder = new TextDecoder()
  const last = t.info.records
  for (let i = first; i < last; ) {
    const base = t.offsets[i]
    let j = i + 1
    while (j < last && t.offsets[j + 1] - base < CHUNK) j++
    const bytes = await readRange(t.data, base, t.offsets[j])
    for (let k = i; k < j; k++) {
      const own = bytes.subarray(t.offsets[k] - base, t.offsets[k + 1] - base)
      use(cleanRow(parseRows(decoder.decode(own), t.info.delimiter)), k, own)
    }
    i = j
    report?.(t.offsets[i] / t.data.size)
  }
}

export interface ViewWish {
  header: boolean
  search: string
  /** Column to search in, or -1 for all. */
  column: number
  sort: { column: number; descending: boolean } | null
}

const asNumber = (s: string): number => {
  const t = s.trim().replace(/[\s\u00a0$€£%]/g, '')
  if (t === '' || !/^[-+]?(\d[\d,]*)?(\.\d+)?(e[-+]?\d+)?$/i.test(t)) return NaN
  return Number(t.replace(/,/g, ''))
}

/** Row numbers that match the search, in the order of the sort. */
export async function viewRows(t: CsvTable, wish: ViewWish, report?: Report): Promise<Uint32Array> {
  const first = wish.header ? 1 : 0
  const needle = wish.search.trim().toLowerCase()
  if (needle === '' && !wish.sort) return Uint32Array.from({ length: Math.max(0, t.info.records - first) }, (_, i) => i + first)
  const found: number[] = []
  const keys: string[] = []
  await eachRow(
    t,
    first,
    (row, index) => {
      if (needle !== '' && !(wish.column >= 0 ? (row[wish.column] ?? '').toLowerCase().includes(needle) : row.some((c) => c.toLowerCase().includes(needle)))) return
      found.push(index)
      if (wish.sort) keys.push(row[wish.sort.column] ?? '')
    },
    report,
  )
  if (!wish.sort) return Uint32Array.from(found)
  const numbers = keys.map(asNumber)
  const direction = wish.sort.descending ? -1 : 1
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
  const order = found.map((_, i) => i).sort((a, b) => {
    // Empty cells go last in both directions.
    if (keys[a].trim() === '' || keys[b].trim() === '') return Number(keys[a].trim() === '') - Number(keys[b].trim() === '') || a - b
    const na = numbers[a]
    const nb = numbers[b]
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return (na - nb) * direction || a - b
    if (Number.isNaN(na) !== Number.isNaN(nb)) return (Number.isNaN(na) ? 1 : -1) * direction
    return collator.compare(keys[a], keys[b]) * direction || a - b
  })
  return Uint32Array.from(order, (i) => found[i])
}

const LINE_END = new Uint8Array([13, 10])

/** Writes rows with one line end after the last of them, and without empty lines behind it. */
export function writeRows(out: BlobSink, bytes: Uint8Array): void {
  let n = bytes.length
  while (n > 0 && (bytes[n - 1] === 10 || bytes[n - 1] === 13)) n--
  out.write(bytes.subarray(0, n))
  out.write(LINE_END)
}

/** The first row as the start of a new file. */
export async function headerBlob(t: CsvTable): Promise<Blob> {
  const out = new BlobSink()
  writeRows(out, await readRange(t.data, t.offsets[0], t.offsets[1]))
  return out.toBlob()
}

/** Up to this size a file is held in memory when its rows are needed in another order. */
const IN_MEMORY = 1.2 * 1024 ** 3

/** The bytes of these rows as a new CSV, with the header when there is one. */
export async function exportRows(t: CsvTable, header: boolean, rows: Uint32Array, report?: Report): Promise<Blob> {
  const out = new BlobSink()
  let jumps = 0
  for (let i = 1; i < rows.length; i++) if (rows[i] !== rows[i - 1] + 1) jumps++
  // One read for each jump is slow when there are many.
  const all = jumps > 1000 && t.data.size <= IN_MEMORY ? await readRange(t.data, 0, t.data.size) : null
  if (header) out.append(await headerBlob(t))
  for (let i = 0; i < rows.length; ) {
    let j = i + 1
    while (j < rows.length && rows[j] === rows[j - 1] + 1 && t.offsets[rows[j] + 1] - t.offsets[rows[i]] < CHUNK) j++
    const from = t.offsets[rows[i]]
    const to = t.offsets[rows[j - 1] + 1]
    writeRows(out, all ? all.subarray(from, to) : await readRange(t.data, from, to))
    i = j
    if (i % 512 === 0) report?.(i / rows.length)
  }
  return out.toBlob('text/csv')
}
