/** Compares two PDF pages as words and as pixels, and pairs the pages of two documents. */
import { diffSequences } from '@/components/tools/text/diff-core'

/* ---------------------------------------------------------------- words */

export type WordPart = { type: 'same' | 'removed' | 'added'; words: string[] }

export const wordsOf = (text: string): string[] => text.normalize('NFC').split(/\s+/).filter(Boolean)

export function compareWords(before: readonly string[], after: readonly string[]): WordPart[] {
  const parts: WordPart[] = []
  for (const edit of diffSequences(before, after)) {
    const type = edit.op === 'equal' ? 'same' : edit.op === 'delete' ? 'removed' : 'added'
    const word = edit.op === 'insert' ? after[edit.bIndex] : before[edit.aIndex]
    const last = parts.at(-1)
    if (last?.type === type) last.words.push(word)
    else parts.push({ type, words: [word] })
  }
  return parts
}

export const countWords = (parts: readonly WordPart[], type: WordPart['type']): number => parts.reduce((n, p) => n + (p.type === type ? p.words.length : 0), 0)

/* --------------------------------------------------------------- pixels */

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface Raster {
  data: Uint8ClampedArray
  width: number
  height: number
}

/** Tile size in pixels. Changed tiles that touch, or have one tile between them, make one area. */
const TILE = 8

/** A pixel counts when its lightness differs by more than this, of 255. Edges of moved letters pass, scan noise does not. */
const TOLERANCE = 48

export interface PixelDiff {
  boxes: Box[]
  /** Share of the page in changed tiles, 0 to 1. */
  share: number
}

export function comparePixels(a: Raster, b: Raster): PixelDiff {
  const width = Math.max(a.width, b.width)
  const height = Math.max(a.height, b.height)
  const cols = Math.ceil(width / TILE)
  const rows = Math.ceil(height / TILE)
  const changed = new Uint8Array(cols * rows)
  // Outside its own page a picture is white.
  const light = (r: Raster, x: number, y: number): number => {
    if (x >= r.width || y >= r.height) return 255
    const i = (y * r.width + x) * 4
    return (r.data[i] * 77 + r.data[i + 1] * 150 + r.data[i + 2] * 29) >> 8
  }
  const colored = (x: number, y: number): boolean => {
    if (x >= a.width || y >= a.height || x >= b.width || y >= b.height) return false
    const i = (y * a.width + x) * 4
    const j = (y * b.width + x) * 4
    return Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]) > TOLERANCE * 3
  }
  for (let y = 0; y < height; y++) {
    const row = Math.floor(y / TILE) * cols
    for (let x = 0; x < width; x++) {
      if (Math.abs(light(a, x, y) - light(b, x, y)) > TOLERANCE || colored(x, y)) changed[row + Math.floor(x / TILE)]++
    }
  }
  // One stray pixel in a tile is noise.
  const lit = changed.map((n) => (n >= 2 ? 1 : 0))
  return { boxes: groupTiles(lit, cols, rows, width, height), share: lit.reduce((n, v) => n + v, 0) / Math.max(1, lit.length) }
}

function groupTiles(lit: Uint8Array, cols: number, rows: number, width: number, height: number): Box[] {
  const seen = new Uint8Array(lit.length)
  let boxes: Box[] = []
  for (let start = 0; start < lit.length; start++) {
    if (!lit[start] || seen[start]) continue
    let [x0, y0, x1, y1] = [cols, rows, 0, 0]
    const queue = [start]
    seen[start] = 1
    while (queue.length > 0) {
      const at = queue.pop() as number
      const x = at % cols
      const y = Math.floor(at / cols)
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
      // Letters of one word lie further apart sideways than lines do up and down.
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const nx = x + dx
          const ny = y + dy
          const n = ny * cols + nx
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[n] || !lit[n]) continue
          seen[n] = 1
          queue.push(n)
        }
      }
    }
    boxes.push({ x: x0 * TILE, y: y0 * TILE, width: Math.min(width, (x1 + 1) * TILE) - x0 * TILE, height: Math.min(height, (y1 + 1) * TILE) - y0 * TILE })
  }
  // Boxes that overlap become one.
  for (let merged = true; merged; ) {
    merged = false
    const next: Box[] = []
    for (const box of boxes) {
      const hit = next.find((o) => box.x < o.x + o.width && o.x < box.x + box.width && box.y < o.y + o.height && o.y < box.y + box.height)
      if (!hit) {
        next.push({ ...box })
        continue
      }
      const right = Math.max(hit.x + hit.width, box.x + box.width)
      const bottom = Math.max(hit.y + hit.height, box.y + box.height)
      hit.x = Math.min(hit.x, box.x)
      hit.y = Math.min(hit.y, box.y)
      hit.width = right - hit.x
      hit.height = bottom - hit.y
      merged = true
    }
    boxes = next
  }
  return boxes.sort((a, b) => a.y - b.y || a.x - b.x)
}

/* ---------------------------------------------------------------- pages */

export interface PageKey {
  words: string[]
  /** Average darkness of a coarse grid, for pages without text. */
  shade: number[]
}

export function likeness(a: PageKey, b: PageKey): number {
  if (a.words.length >= 5 && b.words.length >= 5) {
    const count = new Map<string, number>()
    for (const w of a.words) count.set(w, (count.get(w) ?? 0) + 1)
    let shared = 0
    for (const w of b.words) {
      const n = count.get(w) ?? 0
      if (n > 0) {
        shared++
        count.set(w, n - 1)
      }
    }
    return (2 * shared) / (a.words.length + b.words.length)
  }
  const n = Math.min(a.shade.length, b.shade.length)
  if (n === 0) return 0.5
  let diff = 0
  let ink = 0
  for (let i = 0; i < n; i++) {
    diff += Math.abs(a.shade[i] - b.shade[i])
    ink += Math.max(a.shade[i], b.shade[i])
  }
  return ink === 0 ? 1 : 1 - diff / ink
}

export interface PagePair {
  /** Page number from 1, or null when the page exists in one document only. */
  before: number | null
  after: number | null
}

/** Below this likeness two pages count as different pages, unless both sit in the same gap. */
const MATCH = 0.35

/** Pairs pages in order, so an inserted page does not make every later page look changed. */
export function pairPages(before: readonly PageKey[], after: readonly PageKey[]): PagePair[] {
  const n = before.length
  const m = after.length
  const w = m + 1
  const score = new Float64Array((n + 1) * w)
  const like = new Float64Array(n * m)
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) like[i * m + j] = likeness(before[i], after[j])
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const s = like[i * m + j]
      score[i * w + j] = Math.max(s >= MATCH ? s + score[(i + 1) * w + j + 1] : -1, score[(i + 1) * w + j], score[i * w + j + 1])
    }
  }
  const pairs: PagePair[] = []
  let gapA: number[] = []
  let gapB: number[] = []
  // Pages left over on both sides at the same place are replacements of each other.
  const flush = () => {
    for (let k = 0; k < Math.max(gapA.length, gapB.length); k++) pairs.push({ before: gapA[k] ?? null, after: gapB[k] ?? null })
    gapA = []
    gapB = []
  }
  let i = 0
  let j = 0
  while (i < n && j < m) {
    const s = like[i * m + j]
    if (s >= MATCH && Math.abs(score[i * w + j] - (s + score[(i + 1) * w + j + 1])) < 1e-9) {
      flush()
      pairs.push({ before: ++i, after: ++j })
    } else if (score[(i + 1) * w + j] >= score[i * w + j + 1]) gapA.push(++i)
    else gapB.push(++j)
  }
  while (i < n) gapA.push(++i)
  while (j < m) gapB.push(++j)
  flush()
  return pairs
}
