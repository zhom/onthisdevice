import { inflateSync } from 'node:zlib'
import { gridTiles, sizeTiles } from '../../src/lib/files/image/grid.ts'
import { hexOf, hslOf, rgbOf, toOklab } from '../../src/lib/files/image/color.ts'
import { extractPalette, writeAse } from '../../src/lib/files/image/palette.ts'
import { dither } from '../../src/lib/files/image/dither.ts'
import { indexedPng } from '../../src/lib/files/image/indexed-png.ts'

const fill = (parts) => Uint8ClampedArray.from(parts.flatMap(([n, ...c]) => Array.from({ length: n }, () => (c.length === 4 ? c : [...c, 255]))).flat())
const BW = [[0, 0, 0], [255, 255, 255]]

export async function run(t) {
  const g = gridTiles(100, 50, { rows: 2, columns: 3, square: false, gap: 0 })
  t.eq('tiles', g.tiles.map((x) => [x.x, x.y, x.width, x.height]), [[0, 0, 33, 25], [33, 0, 34, 25], [67, 0, 33, 25], [0, 25, 33, 25], [33, 25, 34, 25], [67, 25, 33, 25]])
  t.eq('tiles cover all pixels', g.tiles.reduce((n, x) => n + x.width * x.height, 0), 5000)
  const s = gridTiles(1000, 700, { rows: 2, columns: 3, square: true, gap: 0 })
  t.eq('square tiles', [s.area, s.tiles.every((x) => x.width === 333 && x.height === 333)], [{ x: 0, y: 17, width: 999, height: 666 }, true])
  t.eq('gap', gridTiles(110, 10, { rows: 1, columns: 2, square: false, gap: 10 }).tiles.map((x) => [x.x, x.width]), [[0, 50], [60, 50]])
  t.eq('by size', sizeTiles(250, 100, 100, 100).tiles.map((x) => [x.x, x.width]), [[0, 100], [100, 100], [200, 50]])
  await t.fails('too many tiles', () => gridTiles(10, 10, { rows: 20, columns: 1, square: false, gap: 0 }), /smaller than one pixel/)

  t.eq('hex', [hexOf([255, 0, 128]), rgbOf('#ff0080')], ['#ff0080', [255, 0, 128]])
  t.eq('hsl', [hslOf([255, 0, 0]), hslOf([0, 128, 128]), hslOf([128, 128, 128])], [[0, 100, 50], [180, 100, 25], [0, 0, 50]])
  t.near('oklab white', toOklab([255, 255, 255])[0], 1, 0.001)

  const p = extractPalette(fill([[600, 200, 30, 30], [300, 20, 40, 200], [100, 250, 250, 250], [500, 0, 0, 0, 0]]), 3)
  t.eq('palette', p.map((c) => [hexOf(c.rgb), Number(c.share.toFixed(2))]), [['#c81e1e', 0.6], ['#1428c8', 0.3], ['#fafafa', 0.1]])
  t.eq('fewer colors than asked', extractPalette(fill([[10, 1, 2, 3]]), 8).length, 1)
  t.eq('transparent picture', extractPalette(fill([[10, 0, 0, 0, 0]]), 3), [])
  const small = extractPalette(fill([[990, 120, 120, 120], [10, 255, 0, 0]]), 2)
  t.eq('small accent is found', hexOf(small[1].rgb), '#ff0000')
  const ase = new Uint8Array(await writeAse([[255, 0, 0], [0, 0, 0]]).arrayBuffer())
  t.eq('ase', [new TextDecoder().decode(ase.subarray(0, 4)), ase[11], ase.length], ['ASEF', 2, 12 + 2 * (6 + 36)])

  // An sRGB gray of 188 has half the light of white, so half of the dots are white.
  const gray = fill([[64 * 64, 188, 188, 188]])
  for (const method of ['floyd-steinberg', 'stucki', 'bayer4', 'bayer8']) {
    const { indexes } = dither(gray, 64, 64, { method, palette: BW, brightness: 0, contrast: 0 })
    t.near(`${method} keeps the brightness`, indexes.reduce((n, v) => n + v, 0) / 4096, 0.5, 0.02)
  }
  t.eq('threshold', [...dither(fill([[1, 10, 10, 10], [1, 240, 240, 240]]), 2, 1, { method: 'none', palette: BW, brightness: 0, contrast: 0 }).indexes], [0, 1])
  const color = dither(fill([[100, 250, 10, 10], [100, 10, 10, 250]]), 200, 1, { method: 'atkinson', palette: [[0, 0, 255], [255, 0, 0]], brightness: 0, contrast: 0 }).indexes
  t.check('colors', color.subarray(0, 95).every((v) => v === 1) && color.subarray(105).every((v) => v === 0))
  const clear = dither(fill([[1, 0, 0, 0, 0], [1, 255, 255, 255]]), 2, 1, { method: 'floyd-steinberg', palette: BW, brightness: 0, contrast: 0 })
  t.eq('transparent pixels', [[...clear.indexes], clear.hasTransparency], [[2, 1], true])

  const png = Buffer.from(await indexedPng(Uint8Array.from([0, 1, 1, 0]), 2, 2, BW, false, 3).arrayBuffer())
  t.eq('png size and depth', [png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]], [6, 6, 1, 3])
  const at = png.indexOf('IDAT')
  t.eq('png rows', [...inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)))], [0, 0b00011100, 0, 0b00011100, 0, 0b00011100, 0, 0b11100000, 0, 0b11100000, 0, 0b11100000])
}
