import { extractPreview } from '../../src/lib/files/raw/extract.ts'
import { numbers, readTiff, text } from '../../src/lib/files/raw/tiff.ts'
import { readJpeg } from '../../src/lib/files/image/jpeg.ts'
import fs from 'node:fs'

const base = new Uint8Array(fs.readFileSync(new URL('../smoke/fixtures/sample.jpg', import.meta.url)))

/** A JPEG skeleton with a chosen size: the structure is complete, the picture data is short. */
export function fakeJpeg(width, height, sof = 0xc0, parts = 3) {
  const comps = Array.from({ length: parts }, (_, i) => [i + 1, 0x11, 0]).flat()
  return Uint8Array.from([0xff, 0xd8, 0xff, sof, 0, 8 + comps.length, 8, height >> 8, height & 255, width >> 8, width & 255, parts, ...comps, 0xff, 0xda, 0, 6 + parts * 2, parts, ...Array.from({ length: parts }, (_, i) => [i + 1, 0]).flat(), 0, 63, 0, 1, 2, 0xff, 0x00, 3, 0xff, 0xd0, 4, 0xff, 0xd9])
}

/** Builds a TIFF with directories: { tag: [type, values] }. `blobs` go to the end; use a function of their offsets for values. */
export function buildTiff(little, makeDirectories, blobs, magic = 42) {
  const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 }
  const layout = (offsets) => {
    const { main, subs } = makeDirectories(offsets)
    const parts = []
    let at = 8
    const write = (dir, next) => {
      const tags = Object.keys(dir).map(Number).sort((a, b) => a - b)
      const start = at
      const head = new Uint8Array(2 + tags.length * 12 + 4)
      const v = new DataView(head.buffer)
      v.setUint16(0, tags.length, little)
      let data = start + head.length
      const extra = []
      tags.forEach((tag, i) => {
        const [type, value] = dir[tag]
        const list = typeof value === 'string' ? [...new TextEncoder().encode(value + '\0')] : value
        const n = type === 5 ? list.length / 2 : list.length
        const raw = new Uint8Array(n * SIZE[type])
        const r = new DataView(raw.buffer)
        list.forEach((x, k) => (type === 3 ? r.setUint16(k * 2, x, little) : type === 4 || type === 5 ? r.setUint32(k * 4, x, little) : r.setUint8(k, x)))
        const p = 2 + i * 12
        v.setUint16(p, tag, little)
        v.setUint16(p + 2, type, little)
        v.setUint32(p + 4, n, little)
        if (raw.length <= 4) head.set(raw, p + 8)
        else {
          v.setUint32(p + 8, data, little)
          extra.push(raw)
          data += raw.length
        }
      })
      v.setUint32(2 + tags.length * 12, next ? data : 0, little)
      parts.push(head, ...extra)
      at = data
      return start
    }
    main.forEach((d, i) => write(d, i < main.length - 1))
    const subAt = subs.map((d) => write(d, false))
    return { parts, end: at, subAt }
  }
  // Two passes: the first finds the sizes, the second has the real offsets.
  const probe = layout({ blob: blobs.map(() => 0x7fffffff), sub: Array(8).fill(0x7fffffff) })
  let at = probe.end
  const blob = blobs.map((b) => {
    const o = at
    at += b.length
    return o
  })
  const real = layout({ blob, sub: probe.subAt })
  const head = new Uint8Array(8)
  const v = new DataView(head.buffer)
  head.set(little ? [0x49, 0x49] : [0x4d, 0x4d])
  v.setUint16(2, magic, little)
  v.setUint32(4, 8, little)
  return new Uint8Array(Buffer.concat([head, ...real.parts, ...blobs]))
}

/** The layout of a Canon CR2: IFD0 has the large JPEG in strips, a later IFD has lossless JPEG sensor data. */
export const cr2 = (orientation = 6, preview = base) =>
  buildTiff(
    true,
    ({ blob, sub }) => ({
      main: [
        { 256: [3, [5472]], 257: [3, [3648]], 259: [3, [6]], 271: [2, 'Canon'], 272: [2, 'Canon EOS 80D'], 273: [4, [blob[0]]], 274: [3, [orientation]], 279: [4, [preview.length]], 306: [2, '2026:03:04 05:06:07'], 34665: [4, [sub[0]]], 34853: [4, [sub[1]]] },
        { 513: [4, [blob[1]]], 514: [4, [60]] },
        { 256: [3, [6000]], 257: [3, [4000]], 259: [3, [6]], 273: [4, [blob[2]]] },
      ],
      subs: [{ 33434: [5, [1, 250]], 33437: [5, [28, 10]], 34855: [3, [400]], 36867: [2, '2026:03:04 05:06:07'], 37500: [1, Array(64).fill(7)] }, { 1: [2, 'N'], 2: [5, [52, 1, 30, 1, 0, 1]] }],
    }),
    [preview, fakeJpeg(160, 120), fakeJpeg(6000, 4000, 0xc3, 2)],
  )

const join = (parts) => new Uint8Array(Buffer.concat(parts))

export function run(t) {
  t.check('reads a real JPEG', readJpeg(base, 0)?.end === base.length)
  t.eq('lossless JPEG is not a picture', readJpeg(fakeJpeg(100, 100, 0xc3), 0), null)
  t.eq('cut JPEG', readJpeg(base.subarray(0, base.length - 100), 0), null)

  const info = readJpeg(base, 0)
  let r = extractPreview(cr2())
  t.eq('cr2 takes the large preview', [r.width, r.height, r.orientation, r.camera], [info.width, info.height, 6, 'Canon EOS 80D'])
  t.eq('cr2 sensor size', r.sensor, { width: 6000, height: 4000 })
  const out = join(r.jpeg)
  const again = readJpeg(out, 0)
  t.eq('result is a whole JPEG', [again.width, again.end], [info.width, out.length])
  const exif = readTiff(again.exif.slice())
  const tag = (d, n) => numbers(d.fields.get(n), exif.little)
  t.eq('exif photo', [text(exif.directories[0].fields.get(272)), tag(exif.directories[0], 274)], ['Canon EOS 80D', [6]])
  t.eq('exif exposure', [tag(exif.exif, 33434), tag(exif.exif, 34855), text(exif.exif.fields.get(36867))], [[1 / 250], [400], '2026:03:04 05:06:07'])
  t.eq('exif has the new size', [tag(exif.exif, 40962), tag(exif.exif, 40963)], [[info.width], [info.height]])
  t.eq('exif place', tag(exif.gps, 2), [52, 30, 0])
  t.check('maker note is left out', !exif.exif.fields.has(37500))
  const scan = (b) => Buffer.from(b.subarray(b.length - 2000)).toString('hex')
  t.check('picture data is unchanged', scan(out) === scan(base))

  // Nikon and Sony put previews in sub-directories; big-endian here.
  const nef = buildTiff(false, ({ blob, sub }) => ({ main: [{ 271: [2, 'NIKON CORPORATION'], 272: [2, 'NIKON D750'], 274: [3, [1]], 330: [4, [sub[0], sub[1]]] }], subs: [{ 513: [4, [blob[0]]], 514: [4, [100]] }, { 256: [4, [6032]], 257: [4, [4032]], 262: [3, [32803]], 273: [4, [blob[1]]] }] }), [fakeJpeg(6016, 4016), new Uint8Array(5000).fill(0xff)])
  r = extractPreview(nef)
  t.eq('nef', [r.width, r.height, r.camera, r.sensor], [6016, 4016, 'NIKON D750', { width: 6032, height: 4032 }])

  // A lossy DNG: the sensor tiles are JPEG too and must not win.
  const dng = buildTiff(true, ({ blob, sub }) => ({ main: [{ 271: [2, 'Google'], 272: [2, 'Pixel'], 274: [3, [1]], 330: [4, [sub[0]]] }], subs: [{ 256: [4, [8000]], 257: [4, [6000]], 262: [3, [34892]], 324: [4, [blob[1], blob[2]]] }] }), [fakeJpeg(1024, 768), fakeJpeg(4000, 6000), fakeJpeg(4000, 6000)])
  t.eq('dng tiles are skipped', extractPreview(dng).width, 1024)

  const portrait = extractPreview(cr2(8, fakeJpeg(3000, 4500)))
  t.eq('preview that is upright already', portrait.orientation, 1)

  // CR3 is a box file with TIFF blocks for the photo data.
  const cmt1 = buildTiff(true, () => ({ main: [{ 271: [2, 'Canon'], 272: [2, 'Canon EOS R6'], 274: [3, [8]] }], subs: [] }), [])
  const enc = (s) => new TextEncoder().encode(s)
  const cr3 = new Uint8Array(Buffer.concat([Uint8Array.from([0, 0, 0, 24]), enc('ftypcrx '), new Uint8Array(12), enc('CMT1'), cmt1, enc('mdat'), fakeJpeg(1620, 1080), fakeJpeg(6000, 4000)]))
  r = extractPreview(cr3)
  t.eq('cr3', [r.width, r.orientation, r.camera], [6000, 8, 'Canon EOS R6'])

  return Promise.all([
    t.fails('no preview', () => extractPreview(buildTiff(true, () => ({ main: [{ 271: [2, 'X'] }], subs: [] }), [])), /no JPG preview/),
    t.fails('other file', () => extractPreview(new Uint8Array(1000)), /not a RAW file/),
    t.fails('jpg with a raw name', () => extractPreview(base), /already a JPG/),
  ])
}
