/** One sheet of a workbook to records or arrays. */
import type { WorkSheet } from 'xlsx'
import { expandKeys, type PlainObject } from './datautil'
import type { SheetJs } from './workbook'

export type HeaderMode = 'first-row' | 'letters' | 'arrays'
export type DateMode = 'iso' | 'date' | 'text' | 'serial'

export interface SheetToJsonOptions {
  headerMode: HeaderMode
  dateMode: DateMode
  typedValues: boolean
  skipBlankRows: boolean
  expandDots: boolean
  nullForEmpty: boolean
}

function uniqueHeaders(row: unknown[]): string[] {
  const used = new Map<string, number>()
  return row.map((cell, i) => {
    let name = String(cell ?? '').trim()
    if (name === '') name = `column_${i + 1}`
    const seen = used.get(name)
    if (seen === undefined) {
      used.set(name, 1)
      return name
    }
    used.set(name, seen + 1)
    return `${name}_${seen + 1}`
  })
}

function columnLetter(index: number): string {
  let n = index
  let out = ''
  do {
    out = String.fromCharCode(65 + (n % 26)) + out
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return out
}

const EPOCH_1900 = Date.UTC(1899, 11, 30)

function toSerial(date: Date): number {
  return Math.round(((date.getTime() - EPOCH_1900) / 86_400_000) * 100_000) / 100_000
}

export function sheetToJson(
  XLSX: SheetJs,
  sheet: WorkSheet,
  { headerMode, dateMode, typedValues, skipBlankRows, expandDots, nullForEmpty }: SheetToJsonOptions,
): unknown[] {
  const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: !skipBlankRows,
  })
  const text = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
    blankrows: !skipBlankRows,
  })
  if (raw.length === 0) return []

  const width = raw.reduce((acc, r) => Math.max(acc, r.length), 0)

  const readCell = (r: number, c: number): unknown => {
    const value = raw[r]?.[c] ?? null
    const shown = text[r]?.[c] ?? ''
    if (!typedValues) return shown === '' && nullForEmpty ? null : shown
    if (value instanceof Date) {
      if (dateMode === 'iso') return value.toISOString()
      if (dateMode === 'date') return value.toISOString().slice(0, 10)
      if (dateMode === 'serial') return toSerial(value)
      return shown
    }
    if (value === null || value === undefined || value === '') return nullForEmpty ? null : ''
    return value
  }

  const bodyStart = headerMode === 'first-row' ? 1 : 0
  let headers: string[] = []
  if (headerMode === 'first-row') headers = uniqueHeaders((raw[0] ?? []).slice(0, width))
  else if (headerMode === 'letters') headers = Array.from({ length: width }, (_, i) => columnLetter(i))

  if (headerMode === 'arrays') {
    const out: unknown[][] = []
    for (let r = bodyStart; r < raw.length; r++) {
      out.push(Array.from({ length: width }, (_, c) => readCell(r, c)))
    }
    return out
  }

  if (headers.length < width) {
    headers = [
      ...headers,
      ...Array.from({ length: width - headers.length }, (_, i) => `column_${headers.length + i + 1}`),
    ]
  }

  const out: PlainObject[] = []
  for (let r = bodyStart; r < raw.length; r++) {
    const row: PlainObject = {}
    headers.forEach((h, c) => {
      row[h] = readCell(r, c)
    })
    out.push(expandDots ? expandKeys(row, '.') : row)
  }
  return out
}
