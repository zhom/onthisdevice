/** CSV rows to a workbook with typed cells, column widths and a filter. */
import type { WorkBook } from 'xlsx'
import { autoColumnWidths, safeSheetName, type SheetJs } from './workbook'

const NUMBER_RE = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/

export type Cell = string | number | boolean | null

export function coerceCell(raw: string, inferTypes: boolean): Cell {
  if (!inferTypes) return raw
  const t = raw.trim()
  if (t === '') return ''
  if (t === 'true' || t === 'TRUE' || t === 'True') return true
  if (t === 'false' || t === 'FALSE' || t === 'False') return false
  if (NUMBER_RE.test(t) && t.replace(/[^0-9]/g, '').length <= 15 && !/^-?0\d/.test(t)) {
    const n = Number(t)
    if (Number.isFinite(n)) return n
  }
  return raw
}

export interface CsvToSheetOptions {
  hasHeader: boolean
  autoWidth: boolean
  autoFilter: boolean
  sheetName: string
}

export function rowsToWorkbook(XLSX: SheetJs, rows: Cell[][], { hasHeader, autoWidth, autoFilter, sheetName }: CsvToSheetOptions): WorkBook {
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  if (autoWidth) sheet['!cols'] = autoColumnWidths(rows)
  const width = rows.reduce((acc, r) => Math.max(acc, r.length), 0)
  if (hasHeader && autoFilter && width > 0) {
    sheet['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: Math.max(rows.length - 1, 0), c: Math.max(width - 1, 0) },
      }),
    }
  }
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, safeSheetName(sheetName))
  return book
}
