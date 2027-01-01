/** Reads what an archive PDF needs to know about a TrueType font, and corrects its widths. */

export interface Sfnt {
  unitsPerEm: number
  glyphs: number
  /** Which character tables the font has, as "platform.encoding". */
  tables: Set<string>
  /** Advance widths in font units. */
  widths: Uint16Array
  /** Glyph number for a code in a character table, or 0. */
  glyph(table: string, code: number): number
}

interface Entry {
  at: number
  length: number
}

function directory(b: Uint8Array): Map<string, Entry> | null {
  if (b.length < 12) return null
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const kind = v.getUint32(0)
  if (kind !== 0x00010000 && kind !== 0x74727565 && kind !== 0x4f54544f) return null
  const out = new Map<string, Entry>()
  for (let i = 0; i < v.getUint16(4); i++) {
    const at = 12 + i * 16
    if (at + 16 > b.length) return null
    out.set(String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]), { at: v.getUint32(at + 8), length: v.getUint32(at + 12) })
  }
  return out
}

function lookup(v: DataView, at: number, code: number): number {
  const format = v.getUint16(at)
  if (format === 0) return code < 256 ? v.getUint8(at + 6 + code) : 0
  if (format === 6) {
    const first = v.getUint16(at + 6)
    const count = v.getUint16(at + 8)
    return code >= first && code < first + count ? v.getUint16(at + 10 + (code - first) * 2) : 0
  }
  if (format === 4) {
    const n = v.getUint16(at + 6)
    for (let i = 0; i < n; i += 2) {
      if (code > v.getUint16(at + 14 + i)) continue
      const start = v.getUint16(at + 16 + n + i)
      if (code < start) return 0
      const delta = v.getUint16(at + 16 + 2 * n + i)
      const rangeAt = at + 16 + 3 * n + i
      const range = v.getUint16(rangeAt)
      if (range === 0) return (code + delta) & 0xffff
      const g = v.getUint16(rangeAt + range + (code - start) * 2)
      return g === 0 ? 0 : (g + delta) & 0xffff
    }
    return 0
  }
  if (format === 12) {
    for (let i = 0; i < v.getUint32(at + 12); i++) {
      const g = at + 16 + i * 12
      if (code >= v.getUint32(g) && code <= v.getUint32(g + 4)) return v.getUint32(g + 8) + code - v.getUint32(g)
    }
  }
  return 0
}

export function readSfnt(b: Uint8Array): Sfnt | null {
  try {
    const dir = directory(b)
    const head = dir?.get('head')
    const hhea = dir?.get('hhea')
    const hmtx = dir?.get('hmtx')
    const maxp = dir?.get('maxp')
    if (!dir || !head || !hhea || !hmtx || !maxp) return null
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
    const glyphs = v.getUint16(maxp.at + 4)
    const long = v.getUint16(hhea.at + 34)
    const widths = new Uint16Array(glyphs)
    for (let g = 0; g < glyphs; g++) widths[g] = v.getUint16(hmtx.at + Math.min(g, long - 1) * 4)
    const maps = new Map<string, number>()
    const cmap = dir.get('cmap')
    if (cmap) for (let i = 0; i < v.getUint16(cmap.at + 2); i++) {
      const at = cmap.at + 4 + i * 8
      maps.set(`${v.getUint16(at)}.${v.getUint16(at + 2)}`, cmap.at + v.getUint32(at + 4))
    }
    return {
      unitsPerEm: v.getUint16(head.at + 18) || 1000,
      glyphs,
      tables: new Set(maps.keys()),
      widths,
      glyph(table, code) {
        const at = maps.get(table)
        try {
          return at === undefined ? 0 : lookup(v, at, code)
        } catch {
          return 0
        }
      },
    }
  } catch {
    return null
  }
}

/** The same font with other advance widths for some glyphs. Null when the font has no room for them. */
export function withWidths(b: Uint8Array, widths: ReadonlyMap<number, number>): Uint8Array | null {
  const dir = directory(b)
  const hhea = dir?.get('hhea')
  const hmtx = dir?.get('hmtx')
  if (!hhea || !hmtx) return null
  const out = b.slice()
  const v = new DataView(out.buffer)
  const long = v.getUint16(hhea.at + 34)
  for (const [glyph, width] of widths) {
    if (glyph >= long) return null
    v.setUint16(hmtx.at + glyph * 4, width)
  }
  return out
}
