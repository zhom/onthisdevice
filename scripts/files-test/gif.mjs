import { unzlibSync } from 'fflate'
import { encodeApng } from '../../src/lib/convert/image/apng.ts'
import { gifFrames, gifInfo } from '../../src/lib/convert/image/gif.ts'

/** A GIF with uncompressed codes: 2 bits for each pixel and a clear code after every second one. */
function gif(width, height, frames, loops) {
  const out = [...'GIF89a'].map((c) => c.charCodeAt(0))
  out.push(width, 0, height, 0, 0xf1, 0, 0, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255)
  if (loops !== undefined) out.push(0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1, loops, 0, 0)
  for (const f of frames) {
    out.push(0x21, 0xf9, 4, (f.disposal << 2) | (f.transparent === undefined ? 0 : 1), f.delay, 0, f.transparent ?? 0, 0)
    out.push(0x2c, f.x ?? 0, 0, f.y ?? 0, 0, f.w ?? width, 0, f.h ?? height, 0, 0, 2)
    const codes = [4]
    f.pixels.forEach((p, i) => codes.push(...(i > 0 && i % 2 === 0 ? [4, p] : [p])))
    codes.push(5)
    const packed = []
    let buffer = 0
    let bits = 0
    for (const c of codes) {
      buffer |= c << bits
      bits += 3
      while (bits >= 8) {
        packed.push(buffer & 255)
        buffer >>= 8
        bits -= 8
      }
    }
    packed.push(buffer)
    out.push(packed.length, ...packed, 0)
  }
  out.push(0x3b)
  return Uint8Array.from(out)
}

const letters = (data) => {
  let s = ''
  for (let i = 0; i < data.length; i += 4) s += data[i + 3] === 0 ? '.' : data[i] ? 'r' : data[i + 1] ? 'g' : data[i + 2] ? 'b' : 'k'
  return s
}

function chunksOf(png) {
  const v = new DataView(png.buffer)
  const out = []
  for (let at = 8; at < png.length; at += 12 + v.getUint32(at)) out.push({ type: String.fromCharCode(...png.subarray(at + 4, at + 8)), body: png.subarray(at + 8, at + 8 + v.getUint32(at)) })
  return out
}

export async function run(t) {
  const file = gif(2, 2, [
    { delay: 5, disposal: 1, pixels: [1, 1, 1, 1] },
    { delay: 0, disposal: 2, transparent: 0, pixels: [0, 2, 0, 0] },
    { delay: 20, disposal: 3, x: 1, y: 1, w: 1, h: 1, pixels: [3] },
    { delay: 20, disposal: 1, x: 0, y: 0, w: 1, h: 1, pixels: [2] },
  ], 2)
  t.eq('facts', gifInfo(file), { width: 2, height: 2, frames: 4, plays: 3 })
  const shown = []
  const times = []
  for (const f of gifFrames(file)) {
    shown.push(letters(f.data))
    times.push(f.durationMs)
  }
  t.eq('frames', shown, ['rrrr', 'rgrr', '...b', 'g...'])
  t.eq('times', times, [50, 100, 200, 200])
  t.eq('plays once', gifInfo(gif(2, 2, [{ delay: 5, disposal: 0, pixels: [1, 1, 1, 1] }])).plays, 1)

  const png = encodeApng({ ...gifInfo(file), frames: () => gifFrames(file) })
  const chunks = chunksOf(png)
  t.eq('chunks', chunks.map((c) => c.type), ['IHDR', 'acTL', 'PLTE', 'tRNS', 'fcTL', 'IDAT', 'fcTL', 'fdAT', 'fcTL', 'fdAT', 'fcTL', 'fdAT', 'IEND'])
  t.eq('frames and loops', [...chunks[1].body], [0, 0, 0, 4, 0, 0, 0, 3])
  t.eq('second frame holds one pixel', [...chunks[6].body.subarray(4, 20)], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0])
  t.eq('that pixel', unzlibSync(chunks[7].body.subarray(4)).length, 2)

  const still = encodeApng({ width: 1, height: 1, plays: 0, *frames() {
    const data = Uint8ClampedArray.from([9, 9, 9, 255])
    yield { data, durationMs: 40 }
    yield { data, durationMs: 60 }
  } })
  const one = chunksOf(still)
  t.eq('equal frames become one', [one.filter((c) => c.type === 'fcTL').length, new DataView(one.find((c) => c.type === 'fcTL').body.slice().buffer).getUint16(20)], [1, 100])
}
