import { serveJobs } from '../jobs'
import { mergeCsv, type MergeResult, type MergeWish } from './merge'
import { splitCsv, type CsvPart, type SplitWish } from './split'
import { exportRows, openCsv, readRows, viewRows, type CsvInfo, type CsvOptions, type CsvTable, type ViewWish } from './table'

export type CsvRequest =
  | { type: 'open'; file: Blob; options: CsvOptions }
  | { type: 'view'; wish: ViewWish }
  | { type: 'page'; from: number; size: number }
  | { type: 'export'; header: boolean }
  | { type: 'split'; base: string; header: boolean; wish: SplitWish }
  | { type: 'merge'; files: { name: string; file: Blob }[]; wish: MergeWish }

export interface CsvPage {
  numbers: number[]
  rows: string[][]
}

export type CsvResponse =
  | { type: 'info'; info: CsvInfo }
  | { type: 'count'; count: number }
  | { type: 'page'; page: CsvPage }
  | { type: 'blob'; blob: Blob }
  | { type: 'parts'; parts: CsvPart[] }
  | { type: 'merged'; merged: MergeResult }

let table: CsvTable | null = null
let view: Uint32Array = new Uint32Array(0)

serveJobs<CsvRequest, CsvResponse>(async (request, report) => {
  if (request.type === 'open') {
    table = await openCsv(request.file, request.options, report)
    return { type: 'info', info: table.info }
  }
  if (request.type === 'merge') {
    const inputs: { name: string; table: CsvTable }[] = []
    for (const [i, f] of request.files.entries()) {
      try {
        inputs.push({ name: f.name, table: await openCsv(f.file, {}, (part) => report(((i + part) / request.files.length) * 0.4)) })
      } catch (err) {
        if (err instanceof Error) err.message = `${f.name}: ${err.message}`
        throw err
      }
    }
    return { type: 'merged', merged: await mergeCsv(inputs, request.wish, (part) => report(0.4 + part * 0.6)) }
  }
  if (!table) throw new Error('No file is open')
  switch (request.type) {
    case 'view':
      view = await viewRows(table, request.wish, report)
      return { type: 'count', count: view.length }
    case 'page': {
      const numbers = Array.from(view.subarray(request.from, request.from + request.size))
      return { type: 'page', page: { numbers, rows: await readRows(table, numbers) } }
    }
    case 'export':
      return { type: 'blob', blob: await exportRows(table, request.header, view, report) }
    case 'split':
      return { type: 'parts', parts: await splitCsv(table, request.base, request.header, request.wish, report) }
  }
})
