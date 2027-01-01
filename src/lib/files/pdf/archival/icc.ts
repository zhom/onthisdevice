/** Makes the small color profiles that an archive PDF has to contain. */

const D50 = [0.9642, 1, 0.8249] as const
/** sRGB primaries as seen under D50, in rows for X, Y and Z. */
const TO_XYZ = [
  [0.4360747, 0.3850649, 0.1430804],
  [0.2225045, 0.7168786, 0.0606169],
  [0.0139322, 0.0971045, 0.7141733],
] as const

const ascii = (s: string): number[] => Array.from(s, (c) => c.charCodeAt(0))
const u16 = (v: number): number[] => [(v >> 8) & 255, v & 255]
const u32 = (v: number): number[] => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]
const fixed = (v: number): number[] => u32(Math.round(v * 65536))
const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

const xyz = (values: readonly number[]): number[] => [...ascii('XYZ '), ...u32(0), ...values.flatMap(fixed)]
const textTag = (s: string): number[] => [...ascii('text'), ...u32(0), ...ascii(s), 0]
const nameTag = (s: string): number[] => [...ascii('desc'), ...u32(0), ...u32(s.length + 1), ...ascii(s), 0, ...u32(0), ...u32(0), 0, 0, 0, ...new Array<number>(67).fill(0)]

function profile(kind: string, space: string, pcs: string, name: string, tags: [string, number[]][]): Uint8Array {
  const all: [string, number[]][] = [['desc', nameTag(name)], ['cprt', textTag('No copyright, use freely')], ['wtpt', xyz(D50)], ...tags]
  const table: number[] = [...u32(all.length)]
  const data: number[] = []
  const placed = new Map<number[], number>()
  for (const [tag, body] of all) {
    let at = placed.get(body)
    if (at === undefined) {
      at = 128 + 4 + all.length * 12 + data.length
      placed.set(body, at)
      for (const v of body) data.push(v)
      while (data.length % 4) data.push(0)
    }
    table.push(...ascii(tag), ...u32(at), ...u32(body.length))
  }
  const size = 128 + table.length + data.length
  const head = [
    ...u32(size), ...u32(0), ...u32(0x02100000), ...ascii(kind), ...ascii(space), ...ascii(pcs),
    ...[2027, 1, 1, 0, 0, 0].flatMap(u16), ...ascii('acsp'), ...u32(0), ...u32(0), ...u32(0), ...u32(0), ...u32(0), ...u32(0), ...u32(0), ...D50.flatMap(fixed), ...u32(0),
  ]
  while (head.length < 128) head.push(0)
  return Uint8Array.from([...head, ...table, ...data])
}

export function srgbProfile(): Uint8Array {
  const steps = 1024
  const curve = [...ascii('curv'), ...u32(0), ...u32(steps), ...Array.from({ length: steps }, (_, i) => u16(Math.round(linear(i / (steps - 1)) * 65535))).flat()]
  const column = (c: number) => xyz([TO_XYZ[0][c], TO_XYZ[1][c], TO_XYZ[2][c]])
  return profile('mntr', 'RGB ', 'XYZ ', 'sRGB', [['rXYZ', column(0)], ['gXYZ', column(1)], ['bXYZ', column(2)], ['rTRC', curve], ['gTRC', curve], ['bTRC', curve]])
}

/** Colors of the full inks and their overprints on coated paper, for cyan, magenta and yellow. */
const INKS: Record<string, readonly [number, number, number]> = {
  '000': [255, 255, 255], '100': [0, 174, 239], '010': [236, 0, 140], '001': [255, 242, 0],
  '110': [46, 49, 146], '101': [0, 166, 81], '011': [237, 28, 36], '111': [54, 52, 53],
}
const BLACK = [35, 31, 32] as const

/** Mixes the ink colors by the share of the paper that each combination covers. */
export function inkToRgb(c: number, m: number, y: number, k: number): [number, number, number] {
  const out = [0, 0, 0]
  // Light spreads in paper, so mixed dots look darker than their area says.
  const spread = 2
  for (const [key, color] of Object.entries(INKS)) {
    const share = (key[0] === '1' ? c : 1 - c) * (key[1] === '1' ? m : 1 - m) * (key[2] === '1' ? y : 1 - y)
    for (let i = 0; i < 3; i++) {
      out[i] += share * (1 - k) * linear(color[i] / 255) ** (1 / spread)
      out[i] += share * k * linear((BLACK[i] * color[i]) / 255 / 255) ** (1 / spread)
    }
  }
  return out.map((v) => v ** spread) as [number, number, number]
}

/** For CMYK pages: tells a viewer how the inks look, with a table of 9 steps for each ink. */
export function cmykProfile(): Uint8Array {
  const grid = 9
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389) / 27 / 116 + 16 / 116)
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  const table: number[] = []
  for (let c = 0; c < grid; c++) for (let m = 0; m < grid; m++) for (let y = 0; y < grid; y++) for (let k = 0; k < grid; k++) {
    const rgb = inkToRgb(c / (grid - 1), m / (grid - 1), y / (grid - 1), k / (grid - 1))
    const [X, Y, Z] = TO_XYZ.map((row, i) => f((row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]) / D50[i]))
    table.push(byte(((116 * Y - 16) / 100) * 255), byte(500 * (X - Y) + 128), byte(200 * (Y - Z) + 128))
  }
  const ramp = Array.from({ length: 256 }, (_, i) => i)
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1].flatMap(fixed)
  const lut = [...ascii('mft1'), ...u32(0), 4, 3, grid, 0, ...identity, ...ramp, ...ramp, ...ramp, ...ramp, ...table, ...ramp, ...ramp, ...ramp]
  return profile('scnr', 'CMYK', 'Lab ', 'CMYK coated', [['A2B0', lut]])
}

/** True for a profile that an archive PDF may contain for a color space with `parts` channels. */
export function validProfile(b: Uint8Array, parts: number, newest: number): boolean {
  if (b.length < 132 || String.fromCharCode(...b.subarray(36, 40)) !== 'acsp') return false
  const kind = String.fromCharCode(...b.subarray(12, 16))
  const space = String.fromCharCode(...b.subarray(16, 20)).trim()
  return b[8] <= newest && ['scnr', 'mntr', 'prtr', 'spac'].includes(kind) && ({ 1: ['GRAY'], 3: ['RGB', 'Lab'], 4: ['CMYK'] }[parts] ?? []).includes(space)
}

export function grayProfile(): Uint8Array {
  const steps = 256
  return profile('mntr', 'GRAY', 'XYZ ', 'Gray', [['kTRC', [...ascii('curv'), ...u32(0), ...u32(steps), ...Array.from({ length: steps }, (_, i) => u16(Math.round(linear(i / (steps - 1)) * 65535))).flat()]]])
}
