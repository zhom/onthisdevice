/** JSON text to CSV text: one row for each object, and dotted column names for nested ones. */
import Papa from 'papaparse'
import { formatBytes } from '@/lib/utils'
import { cellValue, collectColumns, delimiterChar, flattenValue, isPlainObject, parseJsonStrict, type PlainObject } from './datautil'
import type { ConversionResult } from './ui'

export interface JsonToCsvOptions {
  /** A value of DELIMITERS. */
  delimiter: string
  flatten: boolean
  expandArrays: boolean
  includeHeader: boolean
  quoteAll: boolean
  crlf: boolean
  bom: boolean
  order: 'source' | 'alpha' | 'custom'
  /** Column names with commas between them, for the custom order. */
  customOrder: string
}

interface Shaped {
  rows: PlainObject[]
  note?: string
}

/** Turn any reasonable JSON document into a list of row objects. */
function shapeRows(value: unknown): Shaped | { error: string } {
  if (Array.isArray(value)) {
    if (value.length === 0) return { error: 'The JSON array is empty, so there are no rows.' }
    if (value.every((v) => Array.isArray(v))) {
      const rows = (value as unknown[][]).map((r) => {
        const obj: PlainObject = {}
        r.forEach((cell, i) => {
          obj[`column_${i + 1}`] = cell
        })
        return obj
      })
      return { rows, note: 'The JSON is an array of arrays, so the columns are named column_1, column_2, …' }
    }
    if (value.every((v) => isPlainObject(v))) return { rows: value as PlainObject[] }
    return {
      rows: value.map((v) => (isPlainObject(v) ? v : { value: v })),
      note: 'Some entries are not objects. They are in a column named "value".',
    }
  }
  if (isPlainObject(value)) {
    const entries = Object.entries(value)
    const allArrays = entries.length > 0 && entries.every(([, v]) => Array.isArray(v))
    if (allArrays) {
      const length = Math.max(...entries.map(([, v]) => (v as unknown[]).length))
      const rows: PlainObject[] = []
      for (let i = 0; i < length; i++) {
        const row: PlainObject = {}
        for (const [k, v] of entries) row[k] = (v as unknown[])[i] ?? null
        rows.push(row)
      }
      return { rows, note: 'Each array became a column.' }
    }
    return { rows: [value], note: 'The object became one row.' }
  }
  return { error: 'Use an array of objects, or an object of arrays, at the top level of the JSON.' }
}

function mapShallow(row: PlainObject): PlainObject {
  const out: PlainObject = {}
  for (const [k, v] of Object.entries(row)) out[k] = v
  return out
}

export function jsonToCsv(
  input: string,
  { delimiter, flatten, expandArrays, includeHeader, quoteAll, crlf, bom, order, customOrder }: JsonToCsvOptions,
): ConversionResult {
  const parsed = parseJsonStrict(input)
  if ('issue' in parsed) return { output: '', issue: parsed.issue }

  const shaped = shapeRows(parsed.value)
  if ('error' in shaped) return { output: '', issue: { message: shaped.error } }

  const warnings: string[] = []
  if (shaped.note) warnings.push(shaped.note)

  const rows = shaped.rows.map((row) =>
    flatten ? flattenValue(row, { delimiter: '.', expandArrays }) : mapShallow(row),
  )

  let columns = collectColumns(rows)
  if (columns.length === 0) {
    return { output: '', issue: { message: 'The objects have no fields, so there are no columns.' } }
  }
  if (order === 'alpha') {
    columns = columns.slice().sort((a, b) => a.localeCompare(b))
  } else if (order === 'custom') {
    const wanted = customOrder
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const known = new Set(columns)
    const picked = wanted.filter((c) => known.has(c))
    const missing = wanted.filter((c) => !known.has(c))
    if (missing.length > 0) warnings.push(`Not in the data and left out: ${missing.join(', ')}`)
    const rest = columns.filter((c) => !picked.includes(c))
    columns = picked.length > 0 ? [...picked, ...rest] : columns
  }

  const data = rows.map((row) => columns.map((c) => cellValue(row[c])))

  const csv = Papa.unparse(
    { fields: columns, data },
    {
      delimiter: delimiterChar(delimiter),
      header: includeHeader,
      quotes: quoteAll,
      quoteChar: '"',
      escapeChar: '"',
      newline: crlf ? '\r\n' : '\n',
    },
  )
  const output = (bom ? '﻿' : '') + csv

  return {
    output,
    warnings,
    stats: [
      { label: 'rows', value: rows.length.toLocaleString() },
      { label: 'columns', value: String(columns.length) },
      { label: 'CSV', value: formatBytes(new TextEncoder().encode(output).length) },
    ],
  }
}
