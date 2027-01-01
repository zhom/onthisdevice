import fs from 'node:fs'
import { commands } from '../../src/lib/files/pdf/archival/content.ts'
import { standardFile } from '../../src/lib/files/pdf/archival/fonts.ts'
import { cmykProfile, grayProfile, inkToRgb, srgbProfile, validProfile } from '../../src/lib/files/pdf/archival/icc.ts'
import { readSfnt, withWidths } from '../../src/lib/files/pdf/archival/sfnt.ts'
import { toArchive } from '../../src/lib/files/pdf/archival/convert.ts'
import { cffHasSpace, type1HasSpace, withGaps } from '../../src/lib/files/pdf/archival/space.ts'
import { imposition, makeBooklet } from '../../src/lib/files/pdf/booklet.ts'
import { mirrored, wordsOf } from '../../src/lib/files/pdf/paint/words.ts'
import { repairPdf } from '../../src/lib/files/pdf/repair.ts'
import { fill } from '../../src/lib/files/pdf/running-text.ts'
import { findSkew, straighten } from '../../src/lib/files/pdf/skew.ts'
import { splitBySize } from '../../src/lib/files/pdf/split-size.ts'
import { familyOf } from '../../src/lib/files/pdf/web/collect.ts'
import { readMhtml } from '../../src/lib/files/pdf/web/mhtml.ts'
import { paginate } from '../../src/lib/files/pdf/web/paginate.ts'
import { printMedia } from '../../src/lib/files/pdf/web/prepare.ts'
import { resolvePath, sourcesFrom } from '../../src/lib/files/pdf/web/sources.ts'

const lib = await import('pdf-lib')
const { PDFDocument, StandardFonts } = lib
const bytes = (s) => new TextEncoder().encode(s)
const latin = (b) => Buffer.from(b).toString('latin1')
const FONTS = new URL('../../node_modules/pdfjs-dist/standard_fonts/', import.meta.url)

async function sample(pages, { noise = 0, streams = true } = {}) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([300, 400])
    page.drawText(`Page number ${i}`, { font, x: 40, y: 300, size: 14 })
    if (noise) {
      const junk = new Uint8Array(noise)
      for (let k = 0, v = i; k < noise; k++) junk[k] = v = (v * 1103515245 + 12345) & 0x7fffffff
      page.node.set(lib.PDFName.of('Junk'), doc.context.register(doc.context.stream(junk)))
    }
  }
  return doc.save({ useObjectStreams: streams })
}
const count = async (b) => (await PDFDocument.load(b)).getPageCount()

export async function run(t) {
  // Layout of web pages
  t.eq('pages end between blocks', paginate(250, 100, [{ top: 90, bottom: 110 }, { top: 180, bottom: 195 }], []), [{ top: 0, bottom: 90 }, { top: 90, bottom: 180 }, { top: 180, bottom: 250 }])
  t.eq('forced page', paginate(150, 100, [], [30]), [{ top: 0, bottom: 30 }, { top: 30, bottom: 130 }, { top: 130, bottom: 150 }])
  t.eq('block taller than a page', paginate(230, 100, [{ top: 0, bottom: 230 }], []).length, 3)
  t.eq('print media', [printMedia('screen'), printMedia('print'), printMedia('print, screen and (min-width: 600px)'), printMedia('only screen and (max-width: 9px)'), printMedia('(min-width: 1px)'), printMedia('')], ['not all', 'all', 'all', 'not all', '(min-width: 1px)', 'all'])
  t.eq('paths', [resolvePath('../img/a%20b.png?v=1#x', 'x/y/c.html'), resolvePath('/s.css', 'x/y.html'), resolvePath('b.png', 'https://e.com/a/c.html'), resolvePath('#top', 'a.html'), resolvePath('//c.com/x.png', 'cid:1')], ['x/img/a b.png', 's.css', 'https://e.com/a/b.png', 'a.html', 'https://c.com/x.png'])
  const files = sourcesFrom([{ path: 'page_files/Logo.PNG', bytes: bytes('x'), mime: 'image/png' }])
  t.check('file by its name only', files.find('other/logo.png', 'page.html') !== null && files.find('https://e.com/logo.png', 'page.html') === null)
  t.eq('data address', latin(files.find('data:text/plain;base64,aGk=', '').bytes), 'hi')
  const saved = readMhtml(bytes('From: x\r\nContent-Type: multipart/related;\r\n\ttype="text/html"; boundary="B"\r\n\r\n--B\r\nContent-Type: text/html; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\nContent-Location: https://e.com/\r\n\r\n<p>caf=C3=A9 =\r\nok</p>\r\n--B\r\nContent-Type: image/png\r\nContent-Transfer-Encoding: base64\r\nContent-Location: https://e.com/a.png\r\n\r\naGk=\r\n--B--\r\n'))
  t.eq('web archive', [new TextDecoder().decode(saved.page.bytes), saved.page.path, latin(saved.files[1].bytes)], ['<p>café ok</p>', 'https://e.com/', 'hi'])
  t.eq('no page in it', readMhtml(bytes('Content-Type: text/plain\r\n\r\nx')), null)

  // Words
  t.eq('kinds of words', wordsOf('café Łódź 你好 (שלום). 👍').map((w) => [w.text, w.kind]), [['café', 'plain'], ['Łódź', 'single'], ['你', 'single'], ['好', 'single'], ['(', 'plain'], ['שלום', 'joined'], [').', 'plain'], ['👍', 'color']])
  t.eq('places of words', wordsOf('a  你b').map((w) => w.start), [0, 3, 4])
  t.eq('brackets', mirrored('(a]'), ')a[')
  t.eq('families', [familyOf('"Minion Pro", serif'), familyOf('"Open Sans", sans-serif'), familyOf('Menlo, monospace'), familyOf('Times New Roman')], ['serif', 'sans', 'mono', 'serif'])

  // Drawing commands
  const read = [...commands(bytes('q 1 0 0 1 5.5 -3 cm /F1 12 Tf (a\\(b\\)\\101) Tj [<4142> -20 (c)] TJ BI /W 2 /H 1 /BPC 8 /CS /G ID \x01EI\x02 EI Q % end\n/OC << /A [1 2] >> BDC'))]
  t.eq('commands', read.map((c) => c.op), ['q', 'cm', 'Tf', 'Tj', 'TJ', 'BI', 'Q', 'BDC'])
  t.eq('command values', [read[1].args[5], latin(read[3].args[0].bytes), latin(read[4].args[0][0].bytes), read[5].inline.get('W')], [-3, 'a(b)A', 'AB', 2])

  // Colors and fonts
  t.check('color profiles', validProfile(srgbProfile(), 3, 2) && validProfile(grayProfile(), 1, 2) && validProfile(cmykProfile(), 4, 2) && !validProfile(srgbProfile(), 4, 4))
  t.check('inks', inkToRgb(0, 0, 0, 0).every((v) => v > 0.999) && inkToRgb(0, 0, 0, 1).every((v) => v < 0.03) && inkToRgb(1, 0, 0, 0)[0] < 0.05)
  t.eq('standard fonts', ['ABCDEF+Arial-BoldMT', 'TimesNewRomanPS-ItalicMT', 'Courier New,Bold', 'Symbol', 'Calibri', 'Helvetica-Light', 'ArialNarrow'].map(standardFile), ['sans-bold', 'serif-italic', 'mono-bold', 'symbol', null, null, null])
  const ttf = new Uint8Array(fs.readFileSync(new URL('LiberationSans-Regular.ttf', FONTS)))
  const sfnt = readSfnt(ttf)
  const a = sfnt.glyph('3.1', 65)
  t.eq('font widths', [sfnt.unitsPerEm, sfnt.widths[a], sfnt.glyph('3.1', 0xe000)], [2048, 1366, 0])
  t.eq('changed width', readSfnt(withWidths(ttf, new Map([[a, 1000]]))).widths[a], 1000)

  const serif = new Uint8Array(fs.readFileSync(new URL('FoxitSerif.pfb', FONTS)))
  t.eq('font with a space', [cffHasSpace(serif), cffHasSpace(bytes('not a font')), type1HasSpace(bytes('no font'))], [true, null, null])
  const gaps = withGaps(bytes('BT /F 10 Tf 2 Tw 1 Tc (a b) Tj 0 Tw [(c) 5 (d )] TJ /G 1 Tf (e f) Tj ET'), (name) => (name === 'F' ? { codes: new Set([32]), width: () => 250 } : null))
  t.eq('gaps for spaces', latin(gaps).replace(/\s+/g, ' '), 'BT /F 10 Tf 2 Tw 1 Tc [ <61> -550.000 <62> ] TJ 0 Tw [ <63> 5 <64> -350.000 ] TJ /G 1 Tf (e f) Tj ET')
  t.eq('no spaces to change', withGaps(bytes('(ab) Tj'), () => null), null)

  const archive = await toArchive(lib, await sample(2), { part: 2, loadFont: async () => ttf, picture: () => Promise.reject(new Error('no picture needed')) })
  const text = latin(archive.bytes)
  t.check('archive file', archive.fonts === 1 && archive.pictures.length === 0 && text.includes('<pdfaid:part>2</pdfaid:part>') && (await count(archive.bytes)) === 2)

  // Booklet
  t.eq('8 pages', imposition(8, 0, false).map((s) => [s.front, s.back]), [[[8, 1], [2, 7]], [[6, 3], [4, 5]]])
  t.eq('6 pages', imposition(6, 0, false).map((s) => [s.front, s.back]), [[[null, 1], [2, null]], [[6, 3], [4, 5]]])
  t.eq('from right to left', imposition(4, 0, true)[0], { front: [1, 4], back: [3, 2], part: 1 })
  t.eq('two parts', imposition(16, 2, false).map((s) => [s.part, ...s.front]), [[1, 8, 1], [1, 6, 3], [2, 16, 9], [2, 14, 11]])
  const booklet = await makeBooklet(lib, await sample(5), { paper: { w: 595, h: 842 }, sheetsPerPart: 0, rightToLeft: false, margin: 14, fold: 10, longEdge: true, separate: false })
  t.eq('booklet', [booklet.blank, booklet.sheets.length, await count(booklet.files[0].bytes)], [3, 2, 4])

  // Split by size
  const large = await sample(9, { noise: 20_000 })
  const parts = await splitBySize(lib, large, 50_000)
  t.check('parts under the limit', parts.length === 5 && parts.every((p) => p.bytes.length <= 50_000 && !p.over), JSON.stringify(parts.map((p) => [p.from, p.to, p.bytes.length])))
  t.eq('page over the limit', (await splitBySize(lib, large, 10_000)).map((p) => p.over), Array(9).fill(true))

  // Repair
  const good = await sample(4, { streams: false })
  t.eq('nothing wrong', (({ damage, lost, partial, pages }) => ({ damage, lost, partial, pages }))(repairPdf(lib, good)), { damage: [], lost: 0, partial: 0, pages: 4 })
  const cut = repairPdf(lib, good.slice(0, Math.round(good.length * 0.9)))
  t.check('cut file', cut.pages === 4 && cut.damage.includes('end') && (await count(cut.bytes)) === 4, JSON.stringify(cut.damage))
  const moved = repairPdf(lib, Uint8Array.from([...bytes('HTTP/1.1 200 OK\r\n\r\n'), ...good]))
  t.eq('extra bytes before the file', [moved.pages, moved.damage], [4, ['start']])
  const broken = good.slice()
  broken.fill(32, lastIndex(broken, 'xref\n0'), broken.length)
  t.check('no table', repairPdf(lib, broken).pages === 4 && repairPdf(lib, broken).damage.includes('table'))
  const lostTree = Buffer.from(latin(good).replace('/Type /Pages', '/Type /Xages').replace(/\/Kids \[[^\]]*\]/, (m) => m.replace(/\d+ 0 R/g, (r) => r.replace(/./g, (c) => (/\d/.test(c) ? '9' : c)))), 'latin1')
  t.eq('pages without a list', repairPdf(lib, new Uint8Array(lostTree)).pages, 4)
  const packed = await sample(3)
  t.eq('packed objects without a table', repairPdf(lib, packed.slice(0, lastIndex(packed, 'startxref'))).pages, 3)
  const locked = new Uint8Array(fs.readFileSync(new URL('../smoke/fixtures/encrypted.pdf', import.meta.url)))
  await t.fails('locked file, repair', () => repairPdf(lib, locked), /has a password/)
  await t.fails('locked file, archive', () => toArchive(lib, locked, { part: 2 }), /has a password/)
  await t.fails('no PDF', () => repairPdf(lib, bytes('hello world, this is a text')), /no parts of a PDF/)

  // Deskew
  for (const lean of [0, 1.4, -3.3, 9]) {
    const w = 700
    const h = 900
    const data = new Uint8ClampedArray(w * h * 4).fill(255)
    const tan = Math.tan((lean * Math.PI) / 180)
    for (let line = 0; line < 24; line++) for (let x = 60; x < 640; x++) {
      if (x % 37 < 7) continue
      const y0 = 130 + line * 27 + (x - 350) * tan
      for (let k = 0; k < 9 + (x % 3) * 2; k++) data.fill(20, (Math.round(y0 - k) * w + x) * 4, (Math.round(y0 - k) * w + x) * 4 + 3)
    }
    const found = findSkew({ data, width: w, height: h })
    t.near(`lines at ${lean} degrees`, found.angle, lean, 0.15)
    t.check(`sure at ${lean} degrees`, found.sure)
  }
  t.eq('empty page', findSkew({ data: new Uint8ClampedArray(200 * 200 * 4).fill(255), width: 200, height: 200 }), { angle: 0, sure: false })
  const doc = await PDFDocument.load(good)
  straighten(lib, doc, new Map([[0, 2]]))
  t.eq('straight page is a PDF', await count(await doc.save()), 4)

  t.eq('values', fill('Page {page} of {total}, {FILE} {x}', { page: 3, total: 9, date: 'd', file: 'a.pdf', title: '' }), 'Page 3 of 9, a.pdf {x}')
}

function lastIndex(b, word) {
  return Buffer.from(b).lastIndexOf(word)
}
