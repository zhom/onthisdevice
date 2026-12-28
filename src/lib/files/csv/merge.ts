import { BlobSink } from '../archive/chunks'
import type { Report } from '../jobs'
import { writeRow, type Delimiter } from './records'
import { eachRow, type CsvTable } from './table'

export interface MergeInput {
  name: string
  table: CsvTable
}

export interface MergeWish {
  header: boolean
  /** Adds a first column with the name of the file. */
  source: boolean
  skipDuplicates: boolean
  delimiter: Delimiter
}

export interface MergeResult {
  blob: Blob
  rows: number
  columns: string[]
  /** Rows left out because an equal row came before. */
  duplicates: number
}

const keyOf = (name: string): string => name.trim().toLowerCase()

/** All column names in the order they first appear, and for each file the place of its columns. */
export function matchColumns(headers: readonly (readonly string[])[]): { columns: string[]; places: number[][] } {
  const columns: string[] = []
  const index = new Map<string, number>()
  const places = headers.map((header) => {
    const used = new Map<string, number>()
    return header.map((name, i) => {
      // A name that repeats inside one file stays a column of its own.
      const base = keyOf(name) || `column ${i + 1}`
      const n = (used.get(base) ?? 0) + 1
      used.set(base, n)
      const key = n > 1 ? `${base}\u0000${n}` : base
      let at = index.get(key)
      if (at === undefined) {
        at = columns.length
        index.set(key, at)
        columns.push(name.trim() || `Column ${i + 1}`)
      }
      return at
    })
  })
  return { columns, places }
}

export async function mergeCsv(inputs: readonly MergeInput[], wish: MergeWish, report?: Report): Promise<MergeResult> {
  const width = Math.max(...inputs.map((i) => i.table.info.columns))
  const { columns, places } = wish.header ? matchColumns(inputs.map((i) => i.table.info.firstRow)) : { columns: Array.from({ length: width }, (_, i) => `Column ${i + 1}`), places: inputs.map(() => Array.from({ length: width }, (_, i) => i)) }
  const encoder = new TextEncoder()
  const out = new BlobSink()
  let waiting = ''
  const put = (cells: readonly string[]) => {
    waiting += writeRow(cells, wish.delimiter)
    if (waiting.length > 1 << 20) {
      out.write(encoder.encode(waiting))
      waiting = ''
    }
  }
  if (wish.header) put([...(wish.source ? ['Source file'] : []), ...columns])
  const seen = new Set<string>()
  const total = inputs.reduce((n, i) => n + i.table.data.size, 0) || 1
  let done = 0
  let rows = 0
  let duplicates = 0
  for (const [f, { name, table }] of inputs.entries()) {
    await eachRow(
      table,
      wish.header ? 1 : 0,
      (row) => {
        const cells = Array<string>(columns.length).fill('')
        row.forEach((cell, i) => {
          const at = places[f][i]
          if (at !== undefined) cells[at] = cell
        })
        if (wish.skipDuplicates) {
          const key = cells.join('\u001f')
          if (seen.has(key)) {
            duplicates++
            return
          }
          seen.add(key)
        }
        rows++
        put(wish.source ? [name, ...cells] : cells)
      },
      (part) => report?.((done + part * table.data.size) / total),
    )
    done += table.data.size
  }
  out.write(encoder.encode(waiting))
  return { blob: out.toBlob(wish.delimiter === '\t' ? 'text/tab-separated-values' : 'text/csv'), rows, columns, duplicates }
}
