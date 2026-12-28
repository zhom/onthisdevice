import { compareWords, comparePixels, pairPages, wordsOf } from '../../src/lib/files/pdf/diff.ts'
import { fontInfo, readRuns, toBlocks, toLines, lineText } from '../../src/lib/files/pdf/text.ts'
import { slideSize, writePptx } from '../../src/lib/files/pdf/pptx.ts'
import { openArchive } from '../../src/lib/files/archive/open.ts'

const raster = (w, h, marks = []) => {
  const data = new Uint8ClampedArray(w * h * 4).fill(255)
  for (const [x, y, mw, mh] of marks) for (let j = y; j < y + mh; j++) for (let i = x; i < x + mw; i++) data.fill(0, (j * w + i) * 4, (j * w + i) * 4 + 3)
  return { data, width: w, height: h }
}
const key = (text) => ({ words: wordsOf(text), shade: [] })

export async function run(t) {
  t.eq('words', compareWords(wordsOf('the cat sat down'), wordsOf('the dog sat')), [
    { type: 'same', words: ['the'] },
    { type: 'removed', words: ['cat'] },
    { type: 'added', words: ['dog'] },
    { type: 'same', words: ['sat'] },
    { type: 'removed', words: ['down'] },
  ])

  t.eq('same picture', comparePixels(raster(200, 100, [[10, 10, 5, 5]]), raster(200, 100, [[10, 10, 5, 5]])), { boxes: [], share: 0 })
  const d = comparePixels(raster(200, 100), raster(200, 100, [[16, 16, 16, 8], [160, 80, 8, 8]]))
  t.eq('two areas', d.boxes, [{ x: 16, y: 16, width: 16, height: 8 }, { x: 160, y: 80, width: 8, height: 8 }])
  t.eq('one stray pixel', comparePixels(raster(50, 50), raster(50, 50, [[20, 20, 1, 1]])).boxes, [])
  t.eq('larger page', comparePixels(raster(40, 40), raster(80, 40, [[64, 8, 8, 8]])).boxes.length, 1)

  const p1 = key('alpha beta gamma delta epsilon one')
  const p2 = key('zeta eta theta iota kappa two')
  const p3 = key('lambda mu nu xi omicron three')
  const extra = key('totally other words stand here now')
  const nums = (pairs) => pairs.map((p) => [p.before, p.after])
  t.eq('page inserted', nums(pairPages([p1, p2, p3], [p1, extra, p2, p3])), [[1, 1], [null, 2], [2, 3], [3, 4]])
  t.eq('page removed', nums(pairPages([p1, p2, p3], [p1, p3])), [[1, 1], [2, null], [3, 2]])
  t.eq('page replaced', nums(pairPages([p1, p2, p3], [p1, extra, p3])), [[1, 1], [2, 2], [3, 3]])

  t.eq('font', fontInfo('ABCDEF+OpenSans-SemiBoldItalic'), { family: 'Open Sans', bold: true, italic: true })
  t.eq('font alias', fontInfo('BCDEEE+TimesNewRomanPS-BoldMT'), { family: 'Times New Roman', bold: true, italic: false })
  t.eq('font alias 2', fontInfo('ArialMT'), { family: 'Arial', bold: false, italic: false })
  t.eq('font without a name', fontInfo('g_d0_f1', 'serif').family, 'Times New Roman')

  const item = (str, x, y, width, size = 10, extraFields = {}) => ({ str, dir: 'ltr', width, transform: [size, 0, 0, size, x, y], fontName: 'f', hasEOL: false, ...extraFields })
  const fonts = new Map([['f', { family: 'Arial', bold: false, italic: false }]])
  const chars = 'HelloworldRedSecondA1'
  const painted = { chars, colors: [...chars].map((_, i) => (i >= 10 && i < 13 ? '#ff0000' : '#000000')), hidden: [...chars].map(() => false) }
  const runs = readRuns([item('Hello', 50, 700, 25), item(' ', 75, 700, 3), item('world', 78, 700, 25), item('Red', 105, 700, 15), item('Second', 50, 688, 30), item('A', 50, 600, 6), item(' ', 56, 600, 90), item('1', 150, 600, 6)], [1, 0, 0, -1, 0, 800], fonts, painted)
  t.eq('top left origin', [runs[0].x, runs[0].y, runs[0].size], [50, 100, 10])
  const lines = toLines(runs)
  t.eq('lines', lines.map(lineText), ['Hello world Red', 'Second', 'A', '1'])
  t.eq('color runs', lines[0].runs.map((r) => [r.text, r.color]), [['Hello world', '#000000'], [' Red', '#ff0000']])
  const blocks = toBlocks(lines)
  t.eq('blocks', blocks.map((b) => [b.lines.length, Math.round(b.pitch)]), [[2, 12], [1, 12], [1, 12]])

  t.eq('slide size', slideSize({ width: 960, height: 540 }), { width: 960, height: 540 })
  t.eq('huge page', Math.round(slideSize({ width: 8064, height: 4032 }).width), 4032)
  const pptx = await writePptx([{ width: 960, height: 540, image: { blob: new Blob(['x']), type: 'png' }, background: '#ffffff', blocks }], 'A & <b>')
  const zip = await openArchive(pptx, 'x.pptx')
  t.eq('content types first', zip.info.entries[0].path, '[Content_Types].xml')
  const read = async (path) => (await zip.extract(zip.info.entries.find((e) => e.path === path).id)).text()
  const slide = await read('ppt/slides/slide1.xml')
  t.check('slide text', slide.includes('<a:t>Hello world</a:t>') && slide.includes('val="FF0000"') && slide.includes('<a:br/>'))
  t.check('title is escaped', (await read('docProps/core.xml')).includes('<dc:title>A &amp; &lt;b&gt;</dc:title>'))
}
