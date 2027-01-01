/**
 * Input files for the archive, camera, design, subtitle, video and data tools. fixtures.mjs
 * runs this at its end.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'
import '../search-test/loader.mjs'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures')
const out = (name) => path.join(OUT, name)

await QRCode.toFile(out('code.png'), 'https://example.com/menu?table=4', { width: 300 })
await QRCode.toFile(out('code-2.png'), 'WIFI:T:WPA;S:Home;P:secret123;;', { width: 300 })

// Camera files with the layout of a CR2. The tools go by the content, not by the extension.
const { cr2 } = await import('../files-test/raw.mjs')
const raw = cr2(6, new Uint8Array(fs.readFileSync(out('sample.jpg'))))
for (const ext of ['cr2', 'nef', 'arw', 'dng']) fs.writeFileSync(out(`sample.${ext}`), raw)

// A PSD without layers: 64 × 64 pixels, RGB, not compressed.
const head = Buffer.alloc(26 + 12 + 2)
head.write('8BPS', 0, 'latin1')
head.writeUInt16BE(1, 4)
head.writeUInt16BE(3, 12)
head.writeUInt32BE(64, 14)
head.writeUInt32BE(64, 18)
head.writeUInt16BE(8, 22)
head.writeUInt16BE(3, 24)
const plane = (f) => Buffer.from(Array.from({ length: 4096 }, (_, i) => f(i % 64, i >> 6)))
fs.writeFileSync(out('sample.psd'), Buffer.concat([head, plane((x) => x * 4), plane((_, y) => y * 4), plane(() => 128)]))

fs.writeFileSync(
  out('sample.har'),
  JSON.stringify({ log: { version: '1.2', creator: { name: 'smoke', version: '1' }, entries: [{ request: { method: 'GET', url: 'https://example.com/?token=abc123&page=2', headers: [{ name: 'Cookie', value: 'sid=1' }], cookies: [], queryString: [] }, response: { status: 200, headers: [], cookies: [], content: { size: 2, mimeType: 'text/plain', text: 'ok' } } }] } }),
)

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' })
// Two tones with a pause of 1.5 seconds.
ffmpeg('-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,2.5),0,0.4*sin(2*PI*300*t))':s=22050:d=3.5", out('pause.wav'))

// A book of two chapters with a table of contents and a picture.
const { zipSync } = await import('fflate')
const bytes = (s) => new TextEncoder().encode(s)
const chapter = (title, body) => bytes(`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head><body><h1>${title}</h1>${body}</body></html>`)
fs.writeFileSync(
  out('sample.epub'),
  zipSync({
    mimetype: [bytes('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': bytes('<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    'book/book.opf': bytes('<package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Smoke book</dc:title><dc:creator>A. Writer</dc:creator><dc:language>en</dc:language></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="one" href="one.xhtml" media-type="application/xhtml+xml"/><item id="two" href="two.xhtml" media-type="application/xhtml+xml"/><item id="picture" href="picture.jpg" media-type="image/jpeg"/></manifest><spine><itemref idref="one"/><itemref idref="two"/></spine></package>'),
    'book/nav.xhtml': bytes('<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="one.xhtml">The start</a></li><li><a href="two.xhtml">Глава 2</a></li></ol></nav></body></html>'),
    'book/one.xhtml': chapter('The start', `<p><img src="picture.jpg" alt="" width="300"/></p>${'<p>It was a clear morning, and the harbor was still empty. A gull walked along the wall as if it owned the place.</p>'.repeat(30)}`),
    'book/two.xhtml': chapter('Глава 2', '<p>Утро было ясным, и гавань ещё пустовала.</p><p dir="rtl">كان الصباح صافيا.</p><p>清晨，港口还空着。</p>'),
    'book/picture.jpg': new Uint8Array(fs.readFileSync(out('sample.jpg'))),
  }),
)

// A PDF whose download stopped, and one whose lines lean by 2 degrees.
const whole = fs.readFileSync(out('sample.pdf'))
fs.writeFileSync(out('cut.pdf'), whole.subarray(0, whole.lastIndexOf('startxref')))
const { PDFDocument, StandardFonts, degrees } = await import('pdf-lib')
const leaning = await PDFDocument.create()
const font = await leaning.embedFont(StandardFonts.Helvetica)
for (let page = 0; page < 2; page++) {
  const sheet = leaning.addPage()
  for (let i = 0; i < 30; i++) sheet.drawText('The quick brown fox jumps over the lazy dog and runs away.', { font, size: 12, x: 70 - i * 0.7, y: 740 - i * 21, rotate: degrees(page === 0 ? -2 : 0) })
}
fs.writeFileSync(out('leaning.pdf'), await leaning.save())
