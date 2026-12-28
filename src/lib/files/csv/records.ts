/**
 * CSV records at byte level. A record ends at a line end outside quotes. The scanner finds those
 * ends without decoding, so a file can be cut into pieces that keep every byte.
 */

export const DELIMITERS = [
  { value: ',', label: 'Comma' },
  { value: ';', label: 'Semicolon' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Vertical bar' },
] as const
export type Delimiter = (typeof DELIMITERS)[number]['value']

const QUOTE = 0x22
const LF = 0x0a
const CR = 0x0d

const FIELD_START = 0
const PLAIN = 1
const QUOTED = 2
/** After a quote inside a quoted field: the end of the field, or half of "". */
const QUOTE_SEEN = 3

export class RecordScanner {
  private state: number = FIELD_START
  private afterCr = false
  private offset = 0
  private readonly delimiter: number

  constructor(delimiter: Delimiter) {
    this.delimiter = delimiter.charCodeAt(0)
  }

  /** Calls `end` with the position after each record, counted from the first byte ever pushed. */
  push(bytes: Uint8Array, end: (position: number) => void): void {
    const { delimiter, offset } = this
    let { state, afterCr } = this
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i]
      if (afterCr) {
        afterCr = false
        if (b === LF) {
          end(offset + i + 1)
          continue
        }
        end(offset + i)
      }
      if (state === QUOTED) {
        if (b === QUOTE) state = QUOTE_SEEN
        continue
      }
      if (b === QUOTE && (state === FIELD_START || state === QUOTE_SEEN)) state = QUOTED
      else if (b === LF) {
        end(offset + i + 1)
        state = FIELD_START
      } else if (b === CR) {
        afterCr = true
        state = FIELD_START
      } else state = b === delimiter ? FIELD_START : PLAIN
    }
    this.state = state
    this.afterCr = afterCr
    this.offset = offset + bytes.length
  }

  /** Call once at the end of the data. Returns false when a quote was never closed. */
  finish(end: (position: number) => void): boolean {
    if (this.afterCr) end(this.offset)
    this.afterCr = false
    return this.state !== QUOTED
  }
}

/** Splits text into rows of cells. A line with nothing in it gives no row. */
export function parseRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let i = 0
  const n = text.length
  while (i < n) {
    let cell = ''
    if (text[i] === '"') {
      i++
      for (;;) {
        const q = text.indexOf('"', i)
        if (q < 0) {
          cell += text.slice(i)
          i = n
          break
        }
        cell += text.slice(i, q)
        i = q + 1
        if (text[i] !== '"') break
        cell += '"'
        i++
      }
    }
    const from = i
    while (i < n && text[i] !== delimiter && text[i] !== '\n' && text[i] !== '\r') i++
    cell += text.slice(from, i)
    row.push(cell)
    if (i < n && text[i] === delimiter) {
      i++
      // A delimiter at the very end is followed by one more empty cell.
      if (i === n) row.push('')
      continue
    }
    if (text[i] === '\r' && text[i + 1] === '\n') i++
    i++
    if (row.length > 1 || row[0] !== '') rows.push(row)
    row = []
  }
  if (row.length > 1 || (row.length === 1 && row[0] !== '')) rows.push(row)
  return rows
}

export function writeRow(cells: readonly string[], delimiter: string): string {
  return `${cells.map((c) => (c.includes(delimiter) || /["\r\n]/.test(c) || /^\s|\s$/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(delimiter)}\r\n`
}

/** Finds the delimiter that gives the most rows with the same number of cells, two or more. */
export function detectDelimiter(sample: string): Delimiter {
  let best: Delimiter = ','
  let bestScore = 0
  for (const { value } of DELIMITERS) {
    // The last row of a sample can be cut.
    const rows = parseRows(sample, value).slice(0, 200)
    const full = rows.length > 1 ? rows.slice(0, -1) : rows
    const counts = new Map<number, number>()
    for (const r of full) counts.set(r.length, (counts.get(r.length) ?? 0) + 1)
    const [width = 1, hits = 0] = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] ?? []
    if (width < 2) continue
    const score = (hits / full.length) * 10 + Math.min(width, 30) / 30
    if (score > bestScore) {
      best = value
      bestScore = score
    }
  }
  return best
}

const isNumber = (s: string): boolean => /^\s*[-+]?[\d.,]+%?\s*$/.test(s)

/** A header has names only: no numbers, no empty and no repeated cells. */
export function looksLikeHeader(rows: readonly (readonly string[])[]): boolean {
  const [first] = rows
  if (!first || rows.length < 2) return true
  const names = first.map((c) => c.trim().toLowerCase())
  return names.every((c) => c !== '' && !isNumber(c)) && new Set(names).size === names.length
}
