import type { PDFPage } from 'pdf-lib'
import type { PaperId } from './paper'
import { Pen, paperSize } from './paper'

export type BingoKind = 'numbers' | 'words'
export type Rand = <T>(items: readonly T[]) => T[]

export interface BingoOptions {
  kind: BingoKind
  size: 3 | 4 | 5
  count: number
  free: boolean
  words: string[]
}

/** Different cards that can exist with this many entries, up to 1e9. */
export function cardLimit(entries: number, cells: number): number {
  let n = 1
  for (let i = 0; i < cells; i++) {
    n *= Math.max(0, entries - i)
    if (n > 1e9) return 1e9
  }
  return n
}

export const cellsOf = (o: Pick<BingoOptions, 'size' | 'free'>): number => o.size * o.size - (o.free && o.size % 2 ? 1 : 0)

/**
 * Bingo cards, rows of cells; null is the free cell. Number cards follow the 75-ball rule: column 1 holds
 * 1 to 15, column 2 holds 16 to 30 and so on. No two cards are the same.
 */
export function makeCards(o: BingoOptions, shuffle: Rand): (string | null)[][][] {
  const need = cellsOf(o)
  if (o.kind === 'words' && o.words.length < need) throw new Error(`These cards need at least ${need} different words.`)
  const mid = (o.size - 1) / 2
  const seen = new Set<string>()
  const cards: (string | null)[][][] = []
  let misses = 0
  while (cards.length < o.count) {
    const grid: (string | null)[][] = Array.from({ length: o.size }, () => [])
    if (o.kind === 'numbers') {
      for (let c = 0; c < o.size; c++) {
        const col = shuffle(Array.from({ length: 15 }, (_, i) => String(c * 15 + i + 1)))
        for (let r = 0; r < o.size; r++) grid[r][c] = o.free && r === mid && c === mid ? null : col[r]
      }
    } else {
      const deck = shuffle(o.words)
      let k = 0
      for (let r = 0; r < o.size; r++) for (let c = 0; c < o.size; c++) grid[r][c] = o.free && r === mid && c === mid ? null : deck[k++]
    }
    const key = grid.flat().join('\0')
    if (seen.has(key)) {
      // With few words there may be no more different cards.
      if (++misses > 200) throw new Error('There are not enough words for that many different cards. Add words or make fewer cards.')
      continue
    }
    seen.add(key)
    cards.push(grid)
  }
  return cards
}

export interface BingoLook {
  title: string
  freeText: string
  paper: PaperId
  perPage: 1 | 2 | 4
  /** Print the number of the card in a corner. */
  number: string
}

async function drawCard(pen: Pen, page: PDFPage, card: (string | null)[][], n: number, look: BingoLook, kind: BingoKind, box: { x: number; y: number; w: number; h: number }): Promise<void> {
  const size = card.length
  const letters = kind === 'numbers' && size === 5 ? [...'BINGO'] : null
  const headH = Math.min(box.w * 0.13, 46)
  const cell = Math.min(box.w / size, (box.h - headH - 14 - (letters ? headH * 0.9 : 0)) / size)
  const w = cell * size
  const x0 = box.x + (box.w - w) / 2
  // A single card sits in the middle of the page.
  let y = box.y + box.h - (look.perPage === 1 ? Math.max(0, (box.h - headH - (letters ? headH * 0.9 : 0) - w - 14) / 2) : 0)
  const titleSize = headH * 0.62
  await pen.text(page, look.title, { x: box.x + box.w / 2, y: y - headH * 0.68, size: titleSize, bold: true, align: 'center', fit: w })
  y -= headH
  if (letters) {
    page.drawRectangle({ x: x0, y: y - headH * 0.9, width: w, height: headH * 0.9, color: pen.gray(0) })
    for (const [i, l] of letters.entries()) await pen.text(page, l, { x: x0 + (i + 0.5) * cell, y: y - headH * 0.67, size: headH * 0.62, bold: true, align: 'center', gray: 1 })
    y -= headH * 0.9
  }
  for (const [r, line] of card.entries())
    for (const [c, value] of line.entries()) {
      const cx = x0 + (c + 0.5) * cell
      const cy = y - (r + 0.5) * cell
      page.drawRectangle({ x: x0 + c * cell, y: y - (r + 1) * cell, width: cell, height: cell, borderColor: pen.gray(0), borderWidth: 1.1, ...(value === null ? { color: pen.gray(0.88) } : {}) })
      const text = value ?? look.freeText
      if (kind === 'numbers' && value !== null) {
        await pen.text(page, text, { x: cx, y: cy - cell * 0.17, size: cell * 0.46, bold: true, align: 'center' })
        continue
      }
      // The largest size at which the text fits the cell without a broken word.
      let s = cell * 0.24
      let lines: string[] = []
      const room = cell * 0.86
      for (; s > 4; s *= 0.93) {
        lines = pen.wrap(text, room, s, value === null)
        const longest = Math.max(...text.split(/\s+/).map((q) => pen.width(q, s, value === null)))
        if (lines.length * s * 1.15 <= room && longest <= room) break
      }
      for (const [i, l] of lines.entries()) await pen.text(page, l, { x: cx, y: cy + ((lines.length - 1) / 2 - i) * s * 1.15 - s * 0.34, size: s, align: 'center', bold: value === null, fit: room })
    }
  await pen.text(page, `${look.number} ${n}`.trim(), { x: x0 + w, y: y - w - 11, size: 7.5, align: 'end', gray: 0.45 })
}

export async function bingoPdf(cards: (string | null)[][][], kind: BingoKind, look: BingoLook): Promise<{ bytes: Uint8Array; pictured: boolean }> {
  const pen = await Pen.create(look.title || 'Bingo')
  const landscape = look.perPage === 2
  const [W, H] = paperSize(look.paper, landscape)
  const edge = 34
  const cols = look.perPage === 1 ? 1 : 2
  const rows = look.perPage === 4 ? 2 : 1
  const gap = 30
  const bw = (W - edge * 2 - gap * (cols - 1)) / cols
  const bh = (H - edge * 2 - gap * (rows - 1)) / rows
  let page: PDFPage | null = null
  for (const [i, card] of cards.entries()) {
    const k = i % look.perPage
    if (k === 0) page = pen.doc.addPage([W, H])
    await drawCard(pen, page!, card, i + 1, look, kind, { x: edge + (k % cols) * (bw + gap), y: H - edge - bh - Math.floor(k / cols) * (bh + gap), w: bw, h: bh })
  }
  return { bytes: await pen.save(), pictured: pen.pictured }
}

