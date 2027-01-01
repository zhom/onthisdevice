/** Cuts a long layout into pages without cutting through a line of text or a picture. */
import type { Block } from './collect'

export interface PageCut {
  top: number
  bottom: number
}

/**
 * `limit` is the height of a page. A block that is taller than most of a page may be cut.
 * `breaks` are places where a new page has to start.
 */
export function paginate(height: number, limit: number, blocks: readonly Block[], breaks: readonly number[]): PageCut[] {
  const solid = blocks.filter((b) => b.bottom - b.top <= limit * 0.98 && b.bottom > b.top).sort((a, b) => a.top - b.top)
  const forced = [...new Set(breaks.filter((b) => b > 0.5 && b < height - 0.5))].sort((a, b) => a - b)
  const pages: PageCut[] = []
  let top = 0
  let next = 0
  while (top < height - 0.5) {
    while (next < forced.length && forced[next] <= top + 0.5) next++
    let cut = top + limit
    if (next < forced.length && forced[next] <= cut) {
      pages.push({ top, bottom: forced[next] })
      top = forced[next]
      continue
    }
    if (cut >= height - 0.5) {
      pages.push({ top, bottom: height })
      break
    }
    // Move the cut up to the start of each block that it goes through, until it goes through none.
    for (let moved = true; moved; ) {
      moved = false
      for (const b of solid) {
        if (b.top >= cut - 0.5) break
        if (b.bottom > cut + 0.5 && b.top > top + 0.5) {
          cut = b.top
          moved = true
          break
        }
      }
    }
    // A chain of blocks that leaves the page almost empty gives way.
    if (cut < top + limit * 0.1) cut = top + limit
    pages.push({ top, bottom: cut })
    top = cut
  }
  return pages.length > 0 ? pages : [{ top: 0, bottom: limit }]
}
