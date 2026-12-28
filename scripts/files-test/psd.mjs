import { decodePsd } from '../../src/lib/files/psd/decode.ts'

const be = (n, bytes) => Array.from({ length: bytes }, (_, i) => Number((BigInt(n) >> BigInt(8 * (bytes - 1 - i))) & 255n))

/** A PSD with one merged picture. `planes` holds the bytes of each channel. */
function psd({ width, height, depth = 8, mode = 3, planes, palette = [], resources = [], layerCount = null, rle = false, psb = false, compression }) {
  const L = psb ? 8 : 4
  const res = resources.flatMap(([id, body]) => [...be(0x3842494d, 4), ...be(id, 2), 0, 0, ...be(body.length, 4), ...body, ...(body.length % 2 ? [0] : [])])
  const layer = layerCount === null ? [] : [...be(4, L), ...be(layerCount & 0xffff, 2), 0, 0, 0, 0, 0, 0]
  const rowBytes = depth === 1 ? Math.ceil(width / 8) : (width * depth) / 8
  let data = planes.flat()
  if (rle) {
    const rows = planes.flatMap((p) => Array.from({ length: height }, (_, y) => pack(p.slice(y * rowBytes, (y + 1) * rowBytes))))
    data = [...rows.flatMap((r) => be(r.length, psb ? 4 : 2)), ...rows.flat()]
  }
  return Uint8Array.from([...be(0x38425053, 4), 0, psb ? 2 : 1, 0, 0, 0, 0, 0, 0, ...be(planes.length, 2), ...be(height, 4), ...be(width, 4), ...be(depth, 2), ...be(mode, 2), ...be(palette.length, 4), ...palette, ...be(res.length, 4), ...res, ...be(layer.length, L), ...layer, ...be(compression ?? (rle ? 1 : 0), 2), ...data])
}
/** PackBits with one run or one literal for each row. */
const pack = (row) => (row.every((b) => b === row[0]) && row.length > 1 ? [257 - row.length, row[0]] : [row.length - 1, ...row])
const px = (img, i) => [...img.rgba.slice(i * 4, i * 4 + 4)]

export async function run(t) {
  const rgb = { width: 2, height: 2, planes: [[255, 0, 0, 9], [0, 255, 0, 9], [0, 0, 255, 9]] }
  for (const [name, extra] of [['raw', {}], ['rle', { rle: true }], ['psb rle', { rle: true, psb: true }]]) {
    const img = decodePsd(psd({ ...rgb, ...extra }))
    t.eq(`rgb ${name}`, [px(img, 0), px(img, 1), px(img, 2), px(img, 3)], [[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [9, 9, 9, 255]])
  }
  t.eq('16 bits', px(decodePsd(psd({ width: 1, height: 1, depth: 16, planes: [[0xff, 0xff], [0x80, 0x80], [0, 0]] })), 0), [255, 128, 0, 255])
  t.eq('gray', px(decodePsd(psd({ width: 1, height: 1, mode: 1, planes: [[77]] })), 0), [77, 77, 77, 255])
  t.eq('bitmap', [0, 1].map((i) => px(decodePsd(psd({ width: 2, height: 1, depth: 1, mode: 0, planes: [[0b10000000]] })), i)[0]), [0, 255])
  t.eq('cmyk: no ink is white, full black is black', [[255, 255, 255, 255], [255, 255, 255, 0]].map((c) => px(decodePsd(psd({ width: 1, height: 1, mode: 4, planes: c.map((v) => [v]) })), 0).slice(0, 3)), [[255, 255, 255], [0, 0, 0]])
  const lab = px(decodePsd(psd({ width: 1, height: 1, mode: 9, planes: [[137], [208], [195]] })), 0)
  t.check('lab red', Math.abs(lab[0] - 254) < 6 && lab[1] < 20 && lab[2] < 20, String(lab))
  t.eq('indexed', px(decodePsd(psd({ width: 1, height: 1, mode: 2, planes: [[3]], palette: Array.from({ length: 768 }, (_, i) => (i % 256 === 3 ? 10 * (1 + Math.floor(i / 256)) : 0)) })), 0), [10, 20, 30, 255])
  // 50% black over white is stored as 127; the color without the white is black.
  const soft = decodePsd(psd({ width: 1, height: 1, planes: [[127], [127], [127], [128]], layerCount: -1 }))
  t.eq('transparency', [px(soft, 0), soft.transparent, soft.layers], [[0, 0, 0, 128], true, 1])
  t.eq('transparency with plain colors', px(decodePsd(psd({ width: 1, height: 1, planes: [[20], [90], [200], [128]], layerCount: -1 })), 0), [20, 90, 200, 128])
  t.eq('saved selection is not transparency', px(decodePsd(psd({ width: 1, height: 1, planes: [[5], [5], [5], [0]], layerCount: 2 })), 0), [5, 5, 5, 255])
  t.eq('unnamed extra channel of a flat file', px(decodePsd(psd({ width: 1, height: 1, planes: [[5], [5], [5], [99]] })), 0), [5, 5, 5, 99])
  t.eq('named extra channel of a flat file', px(decodePsd(psd({ width: 1, height: 1, planes: [[5], [5], [5], [99]], resources: [[1006, [1, 65]]] })), 0), [5, 5, 5, 255])
  await t.fails('no merged picture', () => decodePsd(psd({ ...rgb, resources: [[1057, [0, 0, 0, 1, 0]]], layerCount: 2 })), /Maximize Compatibility/)
  await t.fails('multichannel', () => decodePsd(psd({ ...rgb, mode: 7 })), /Multichannel/)
  await t.fails('hdr', () => decodePsd(psd({ ...rgb, depth: 32 })), /32 bits/)
  await t.fails('zip', () => decodePsd(psd({ ...rgb, compression: 2 })), /ZIP compression/)
  await t.fails('cut', () => decodePsd(psd(rgb).slice(0, -4)), /damaged/)
  await t.fails('other file', () => decodePsd(new Uint8Array(100)), /not a PSD/)
}
