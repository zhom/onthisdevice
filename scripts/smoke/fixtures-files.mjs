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
