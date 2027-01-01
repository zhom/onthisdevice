/** CSV text to JSON text, with typed values and nested objects from dotted column names. */
import Papa from 'papaparse'
import { countOf } from '@/lib/i18n/count'
import { formatBytes } from '@/lib/utils'
import { collectColumns, delimiterChar, delimiterLabel, expandKeys, type PlainObject } from './datautil'
import type { ConversionResult } from './ui'

const NUMBER_RE = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/

function inferValue(raw: string, enabled: boolean): unknown {
  if (!enabled) return raw
  const t = raw.trim()
  if (t === '') return null
  if (t === 'true' || t === 'TRUE' || t === 'True') return true
  if (t === 'false' || t === 'FALSE' || t === 'False') return false
  if (t === 'null' || t === 'NULL' || t === 'Null') return null
  // Long digit strings are almost always identifiers, not numbers — keep them
  // as strings so leading zeros and precision survive.
  if (NUMBER_RE.test(t) && t.replace(/[^0-9]/g, '').length <= 15 && !/^-?0\d/.test(t)) {
    const n = Number(t)
    if (Number.isFinite(n)) return n
  }
  return raw
}

function uniqueHeaders(row: string[]): string[] {
  const used = new Map<string, number>()
  return row.map((cell, i) => {
    let name = cell.trim()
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

export type Shape = 'records' | 'columns' | 'arrays'

export interface CsvToJsonOptions {
  /** A value of DELIMITERS, or 'auto'. */
  delimiter: string
  hasHeader: boolean
  inferTypes: boolean
  expandDots: boolean
  trimValues: boolean
  shape: Shape
  pretty: boolean
}

export function csvToJson(input: string, { delimiter, hasHeader, inferTypes, expandDots, trimValues, shape, pretty }: CsvToJsonOptions): ConversionResult {
  const parsed = Papa.parse<string[]>(input, {
    delimiter: delimiter === 'auto' ? '' : delimiterChar(delimiter),
    skipEmptyLines: 'greedy',
    header: false,
  })

  const fatal = parsed.errors.find((e) => e.code !== 'UndetectableDelimiter')
  if (fatal && parsed.data.length === 0) {
    return {
      output: '',
      issue: {
        message: fatal.message,
        line: typeof fatal.row === 'number' ? fatal.row + 1 : undefined,
        snippet: typeof fatal.row === 'number' ? input.split('\n')[fatal.row] : undefined,
      },
    }
  }

  const rows = parsed.data.filter((r) => Array.isArray(r))
  if (rows.length === 0) {
    return { output: '', issue: { message: 'No rows found. Paste a CSV with at least one row.' } }
  }

  const clean = trimValues ? rows.map((r) => r.map((c) => (typeof c === 'string' ? c.trim() : c))) : rows

  const warnings: string[] = []
  for (const e of parsed.errors) {
    if (e.code === 'TooFewFields' || e.code === 'TooManyFields') {
      warnings.push(`Row ${(e.row ?? 0) + 1}: ${e.message}`)
    }
  }
  if (warnings.length > 4) {
    const extra = warnings.length - 4
    warnings.length = 4
    warnings.push(`…and ${countOf(extra, 'more row', 'more rows')} with a different column count.`)
  }

  const headerRow = hasHeader ? uniqueHeaders(clean[0]!.map(String)) : []
  const bodyRows = hasHeader ? clean.slice(1) : clean
  // reduce, not Math.max(...rows) — a spread of 100k+ rows overflows the stack
  const width = clean.reduce((acc, r) => Math.max(acc, r.length), 0)
  const headers =
    hasHeader && headerRow.length >= width
      ? headerRow
      : hasHeader
        ? [...headerRow, ...Array.from({ length: width - headerRow.length }, (_, i) => `column_${headerRow.length + i + 1}`)]
        : Array.from({ length: width }, (_, i) => `column_${i + 1}`)

  let value: unknown
  if (shape === 'arrays') {
    value = bodyRows.map((r) => r.map((c) => inferValue(String(c ?? ''), inferTypes)))
  } else {
    const records: PlainObject[] = bodyRows.map((r) => {
      const obj: PlainObject = {}
      headers.forEach((h, i) => {
        obj[h] = inferValue(String(r[i] ?? ''), inferTypes)
      })
      return expandDots ? expandKeys(obj, '.') : obj
    })
    if (shape === 'records') {
      value = records
    } else {
      const cols = collectColumns(records)
      const out: PlainObject = {}
      for (const c of cols) out[c] = records.map((r) => r[c] ?? null)
      value = out
    }
  }

  const output = pretty ? JSON.stringify(value, null, 2) : JSON.stringify(value)
  const used = parsed.meta.delimiter || delimiterChar(delimiter)

  return {
    output,
    warnings,
    stats: [
      { label: 'records', value: bodyRows.length.toLocaleString() },
      { label: 'columns', value: String(width) },
      { label: 'delimiter', value: delimiterLabel(used) },
      { label: 'JSON', value: formatBytes(new TextEncoder().encode(output).length) },
    ],
  }
}
