/** Cuts a picture into a grid. All cuts are on whole pixels, and the tiles cover every pixel once. */
import { UserError } from '../jobs'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Tile extends Rect {
  row: number
  column: number
}

export interface GridWish {
  rows: number
  columns: number
  /** Cut the edges of the picture so that every tile is square. */
  square: boolean
  /** Pixels between two tiles that are left out. */
  gap: number
}

const edges = (length: number, parts: number, gap: number): { start: number; size: number }[] => {
  const usable = length - gap * (parts - 1)
  return Array.from({ length: parts }, (_, i) => {
    const a = Math.round((usable * i) / parts)
    const b = Math.round((usable * (i + 1)) / parts)
    return { start: a + gap * i, size: b - a }
  })
}

export function gridTiles(width: number, height: number, wish: GridWish): { area: Rect; tiles: Tile[] } {
  const { rows, columns, gap } = wish
  let area: Rect = { x: 0, y: 0, width, height }
  if (wish.square) {
    const side = Math.floor(Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows))
    const w = side * columns + gap * (columns - 1)
    const h = side * rows + gap * (rows - 1)
    area = { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h }
  }
  const xs = edges(area.width, columns, gap)
  const ys = edges(area.height, rows, gap)
  if (xs.some((e) => e.size < 1) || ys.some((e) => e.size < 1)) throw new UserError('The tiles would be smaller than one pixel. Use fewer rows and columns, or a smaller gap.')
  return { area, tiles: ys.flatMap((y, row) => xs.map((x, column) => ({ row, column, x: area.x + x.start, y: area.y + y.start, width: x.size, height: y.size }))) }
}

/** Splits by a fixed tile size. The last tiles in a row or column can be smaller. */
export function sizeTiles(width: number, height: number, tileWidth: number, tileHeight: number): { area: Rect; tiles: Tile[] } {
  const tiles: Tile[] = []
  for (let y = 0, row = 0; y < height; y += tileHeight, row++) for (let x = 0, column = 0; x < width; x += tileWidth, column++) tiles.push({ row, column, x, y, width: Math.min(tileWidth, width - x), height: Math.min(tileHeight, height - y) })
  return { area: { x: 0, y: 0, width, height }, tiles }
}
