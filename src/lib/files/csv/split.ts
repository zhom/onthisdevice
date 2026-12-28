import { BlobSink } from '../archive/chunks'
import { cleanName, uniqueNames } from '../archive/names'
import { UserError, type Report } from '../jobs'
import { eachRow, headerBlob, writeRows, type CsvTable } from './table'

export type SplitWish =
  | { type: 'files'; count: number }
  | { type: 'rows'; rows: number }
  | { type: 'size'; bytes: number }
  | { type: 'column'; column: number }

export interface CsvPart {
  name: string
  blob: Blob
  rows: number
}

export const MAX_PARTS = 2000

/** The row numbers where each new file starts, and the end. */
export function cutPoints(t: CsvTable, header: boolean, wish: Exclude<SplitWish, { type: 'column' }>): number[] {
  const first = header ? 1 : 0
  const last = t.info.records
  const total = last - first
  const cuts = [first]
  if (wish.type === 'files') {
    const count = Math.min(Math.max(1, Math.round(wish.count)), Math.max(1, total))
    for (let i = 1; i < count; i++) cuts.push(first + Math.ceil((total * i) / count))
  } else if (wish.type === 'rows') {
    for (let at = first + Math.max(1, Math.round(wish.rows)); at < last; at += Math.max(1, Math.round(wish.rows))) cuts.push(at)
  } else {
    const room = wish.bytes - (header ? t.offsets[1] - t.offsets[0] : 0)
    if (room <= 0) throw new UserError('The header alone is larger than this file size. Choose a larger size.')
    let from = first
    for (let i = first; i < last; i++) {
      // A row that is larger than the limit gets a file of its own.
      if (i > from && t.offsets[i + 1] - t.offsets[from] > room) {
        cuts.push(i)
        from = i
      }
    }
  }
  return [...cuts, last]
}

export async function splitCsv(t: CsvTable, base: string, header: boolean, wish: SplitWish, report?: Report): Promise<CsvPart[]> {
  const total = t.info.records - (header ? 1 : 0)
  if (total < 1) throw new UserError('This file has a header and no other rows.')
  const type = t.info.delimiter === '\t' ? 'text/tab-separated-values' : 'text/csv'
  const ext = t.info.delimiter === '\t' ? 'tsv' : 'csv'
  const head: BlobPart[] = header ? [await headerBlob(t)] : []
  if (wish.type === 'column') return splitByColumn(t, base, head, header, wish.column, ext, type, report)
  const cuts = cutPoints(t, header, wish)
  if (cuts.length - 1 > MAX_PARTS) throw new UserError(`This gives more than ${MAX_PARTS} files. Choose more rows or a larger size for each file.`)
  const digits = Math.max(2, String(cuts.length - 1).length)
  // Slices point into the original file, so nothing is copied here.
  return cuts.slice(0, -1).map((from, i) => ({
    name: `${base}-${String(i + 1).padStart(digits, '0')}.${ext}`,
    blob: new Blob([...head, t.data.slice(t.offsets[from], t.offsets[cuts[i + 1]])], { type }),
    rows: cuts[i + 1] - from,
  }))
}

async function splitByColumn(t: CsvTable, base: string, head: BlobPart[], header: boolean, column: number, ext: string, type: string, report?: Report): Promise<CsvPart[]> {
  const groups = new Map<string, { out: BlobSink; rows: number }>()
  await eachRow(
    t,
    header ? 1 : 0,
    (row, _index, bytes) => {
      const value = (row[column] ?? '').trim()
      let group = groups.get(value)
      if (!group) {
        if (groups.size >= MAX_PARTS) throw new UserError(`This column has more than ${MAX_PARTS} different values. Choose a column with fewer, such as a country or a year.`)
        group = { out: new BlobSink(), rows: 0 }
        groups.set(value, group)
      }
      writeRows(group.out, bytes)
      group.rows++
    },
    report,
  )
  const names = uniqueNames([...groups.keys()].map((v) => `${base}-${cleanName((v || 'empty').replace(/[/\\]/g, '-').slice(0, 80)).path}.${ext}`))
  return [...groups.values()].map((g, i) => ({ name: names[i], blob: new Blob([...head, g.out.toBlob()], { type }), rows: g.rows }))
}
