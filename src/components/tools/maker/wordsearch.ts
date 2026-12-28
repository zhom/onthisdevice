import type { PaperId } from './paper'
import { Pen, paperSize } from './paper'

export type Pick = (n: number) => number

export interface Placement {
  /** The word as it was typed. */
  text: string
  /** Its letters in the grid. */
  letters: string[]
  row: number
  col: number
  dr: number
  dc: number
}
export interface Puzzle {
  size: number
  grid: string[][]
  placed: Placement[]
  /** Words that found no room. */
  left: string[]
}

export interface PuzzleOptions {
  /** 0 finds the size. */
  size: number
  diagonal: boolean
  backward: boolean
}

export const MAX_SIZE = 40

/** Letters of a word as the grid shows them: upper case, no spaces, hyphens or marks between letters. */
export function lettersOf(word: string): string[] {
  const text = word.toLocaleUpperCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')
  const Seg = Intl.Segmenter
  return Seg ? [...new Seg(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment) : [...text]
}

export function parseWords(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(/[\n,;]+/)) {
    const w = raw.trim().replace(/\s+/g, ' ')
    const key = lettersOf(w).join('')
    if (lettersOf(w).length < 2 || seen.has(key)) continue
    seen.add(key)
    out.push(w)
  }
  return out
}

const DIRS = (o: Pick2): [number, number][] => {
  const d: [number, number][] = [[0, 1], [1, 0]]
  if (o.diagonal) d.push([1, 1], [-1, 1])
  if (o.backward) d.push(...d.map(([r, c]) => [-r, -c] as [number, number]))
  return d
}
type Pick2 = { diagonal: boolean; backward: boolean }

/** How often a word can be read in the grid, in any of the eight directions. */
export function countWord(grid: readonly (readonly string[])[], letters: readonly string[]): number {
  const n = grid.length
  let found = 0
  const same = [...letters].reverse().join('\0') === letters.join('\0')
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (grid[r][c] !== letters[0]) continue
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue
          const er = r + dr * (letters.length - 1)
          const ec = c + dc * (letters.length - 1)
          if (er < 0 || ec < 0 || er >= n || ec >= n) continue
          if (letters.every((l, i) => grid[r + dr * i][c + dc * i] === l)) found++
        }
    }
  // A word that reads the same both ways counts twice at one place.
  return same ? found / 2 : found
}

function tryPlace(words: { text: string; letters: string[] }[], size: number, o: Pick2, pick: Pick): Puzzle {
  const grid: string[][] = Array.from({ length: size }, () => new Array<string>(size).fill(''))
  const placed: Placement[] = []
  const left: string[] = []
  const dirs = DIRS(o)
  const used = new Map<string, number>()
  for (const w of words) {
    const len = w.letters.length
    let best: Placement | null = null
    let bestScore = -Infinity
    // Every place that works gets a score: crossings are good, a direction that is used a lot is bad.
    for (const [dr, dc] of dirs) {
      const key = `${dr},${dc}`
      const r0 = dr < 0 ? len - 1 : 0
      const r1 = dr > 0 ? size - len : size - 1
      const c0 = dc < 0 ? len - 1 : 0
      const c1 = dc > 0 ? size - len : size - 1
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          let cross = 0
          let ok = true
          for (let i = 0; i < len; i++) {
            const g = grid[r + dr * i][c + dc * i]
            if (g === '') continue
            if (g !== w.letters[i]) {
              ok = false
              break
            }
            cross++
          }
          if (!ok || cross === len) continue
          const score = cross * 1.4 - (used.get(key) ?? 0) * 1.6 + pick(1000) / 250
          if (score > bestScore) {
            bestScore = score
            best = { text: w.text, letters: w.letters, row: r, col: c, dr, dc }
          }
        }
    }
    if (!best) {
      left.push(w.text)
      continue
    }
    w.letters.forEach((l, i) => (grid[best.row + best.dr * i][best.col + best.dc * i] = l))
    used.set(`${best.dr},${best.dc}`, (used.get(`${best.dr},${best.dc}`) ?? 0) + 1)
    placed.push(best)
  }
  return { size, grid, placed, left }
}

/** Fill the free cells with letters of the words, so the filler does not give the words away. */
function fill(p: Puzzle, pick: Pick): void {
  const pool = p.placed.flatMap((w) => w.letters)
  const latin = pool.every((l) => /^[A-Z]$/.test(l))
  const extra = latin ? [...'AABCDEEEFGHIIJKLMNOOPQRSTTUVWXYZ'] : []
  const letters = [...pool, ...extra]
  const free: [number, number][] = []
  for (let r = 0; r < p.size; r++) for (let c = 0; c < p.size; c++) if (p.grid[r][c] === '') free.push([r, c])
  for (let round = 0; round < 40; round++) {
    for (const [r, c] of free) p.grid[r][c] = letters[pick(letters.length)] ?? 'A'
    // Filler that spells one of the words by accident would give it two solutions.
    if (p.placed.every((w) => countWord(p.grid, w.letters) <= 1 || inOther(p, w))) return
  }
}
/** A word that is part of a longer word, such as "car" in "carpet", is there twice by design. */
function inOther(p: Puzzle, w: Placement): boolean {
  const me = w.letters.join('')
  const back = [...w.letters].reverse().join('')
  return p.placed.some((o) => o !== w && (o.letters.join('').includes(me) || o.letters.join('').includes(back)))
}

export function makePuzzle(words: readonly string[], o: PuzzleOptions, pick: Pick): Puzzle {
  const list = words.map((text) => ({ text, letters: lettersOf(text) })).filter((w) => w.letters.length > 1)
  // Long words first: they have the fewest places.
  list.sort((a, b) => b.letters.length - a.letters.length)
  const longest = list[0]?.letters.length ?? 4
  const area = list.reduce((a, w) => a + w.letters.length, 0)
  const auto = Math.min(MAX_SIZE, Math.max(8, longest, Math.ceil(Math.sqrt(area * 1.9))))
  let size = o.size || auto
  let best: Puzzle | null = null
  for (let round = 0; round < 12; round++) {
    const p = tryPlace(list, size, o, pick)
    if (!best || p.left.length < best.left.length || (p.left.length === best.left.length && p.size < best.size)) best = p
    if (!p.left.length) break
    if (!o.size && round % 3 === 2 && size < MAX_SIZE) size++
  }
  fill(best!, pick)
  // The word list in the order of the visitor.
  const order = new Map(words.map((w, i) => [w, i]))
  best!.placed.sort((a, b) => (order.get(a.text) ?? 0) - (order.get(b.text) ?? 0))
  return best!
}

export async function wordSearchPdf(p: Puzzle, o: { title: string; paper: PaperId; solution: boolean; solutionTitle: string }): Promise<{ bytes: Uint8Array; pictured: boolean }> {
  const pen = await Pen.create(o.title || 'Word search')
  const [W, H] = paperSize(o.paper)
  const edge = 46
  const list = p.placed.map((w) => w.text)
  const widest = Math.max(40, ...list.map((w) => pen.width(w, 13)))
  const cols = Math.max(1, Math.min(5, Math.floor((W - edge * 2) / (widest + 18))))
  const rows = Math.ceil(list.length / cols)
  const lineH = Math.min(20, Math.max(9, (H * 0.3) / Math.max(1, rows)))
  for (const answer of o.solution ? [false, true] : [false]) {
    const page = pen.doc.addPage([W, H])
    await pen.text(page, answer ? `${o.title} ${o.solutionTitle}`.trim() : o.title, { x: W / 2, y: H - edge - 18, size: 22, bold: true, align: 'center', fit: W - edge * 2 })
    const top = H - edge - 38
    const listH = rows * lineH + 22
    const side = Math.min(W - edge * 2, top - edge - listH)
    const cell = side / p.size
    const x0 = (W - side) / 2
    const at = (r: number, c: number) => ({ x: x0 + (c + 0.5) * cell, y: top - (r + 0.5) * cell })
    if (answer) {
      for (const w of p.placed) {
        const a = at(w.row, w.col)
        const b = at(w.row + w.dr * (w.letters.length - 1), w.col + w.dc * (w.letters.length - 1))
        page.drawLine({ start: a, end: b, thickness: cell * 0.74, color: pen.gray(0.8), lineCap: 1 })
      }
    }
    page.drawRectangle({ x: x0 - 5, y: top - side - 5, width: side + 10, height: side + 10, borderColor: pen.gray(0), borderWidth: 1.2 })
    const hidden = new Set(p.placed.flatMap((w) => w.letters.map((_, i) => `${w.row + w.dr * i},${w.col + w.dc * i}`)))
    for (let r = 0; r < p.size; r++)
      for (let c = 0; c < p.size; c++) {
        const { x, y } = at(r, c)
        const on = !answer || hidden.has(`${r},${c}`)
        await pen.text(page, p.grid[r][c], { x, y: y - cell * 0.22, size: cell * 0.62, align: 'center', gray: on ? 0 : 0.55, bold: answer && on })
      }
    for (const [i, w] of list.entries()) await pen.text(page, w, { x: edge + (Math.floor(i / rows) * (W - edge * 2)) / cols, y: top - side - 26 - (i % rows) * lineH, size: Math.min(13, lineH * 0.68), fit: (W - edge * 2) / cols - 10 })
  }
  return { bytes: await pen.save(), pictured: pen.pictured }
}
