import { GLYPHS, GLYPH_H, GLYPH_W } from '../clock/pixelfont'

/** Large text from characters. All styles come from the site's own 5 x 7 pixel font. */
export type StyleId = 'block' | 'half' | 'tiny' | 'hash' | 'self' | 'shadow' | 'outline' | 'slant'

export const STYLES: { value: StyleId; label: string; hint: string }[] = [
  { value: 'block', label: 'Blocks', hint: 'Full blocks, two per pixel. Reads best in a terminal.' },
  { value: 'half', label: 'Half blocks', hint: 'Half as wide and high as Blocks.' },
  { value: 'tiny', label: 'Braille dots', hint: 'The smallest style: two lines per letter.' },
  { value: 'hash', label: 'Hash signs', hint: 'Plain ASCII, safe for every font and every source file.' },
  { value: 'self', label: 'Own letters', hint: 'Each large letter is made of itself.' },
  { value: 'shadow', label: 'Shadow', hint: 'Blocks with a shadow to the lower right.' },
  { value: 'outline', label: 'Outline', hint: 'Lines around the shape of each letter.' },
  { value: 'slant', label: 'Slanted', hint: 'Slashes that lean to the right. Plain ASCII.' },
]

const without = (c: string) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Letters the font can draw; accents fall away. `missing` lists the characters that it cannot. */
export function drawable(text: string): { text: string; missing: string[] } {
  const missing = new Set<string>()
  let out = ''
  for (const c of text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/ß/g, 'ss')) {
    if (c === '\n') out += c
    else if (GLYPHS.has(c)) out += c
    else {
      const plain = without(c)
      if (plain.length && [...plain].every((p) => GLYPHS.has(p))) out += plain
      else missing.add(c)
    }
  }
  return { text: out, missing: [...missing] }
}

interface Bitmap {
  w: number
  h: number
  on: Uint8Array
  /** The letter that each column belongs to. */
  by: string[]
}

function bitmap(line: string, gap: number): Bitmap {
  const chars = [...line]
  const w = Math.max(0, chars.length * (GLYPH_W + gap) - gap)
  const on = new Uint8Array(w * GLYPH_H)
  const by = new Array<string>(w).fill(' ')
  chars.forEach((c, i) => {
    const g = GLYPHS.get(c)!
    const x0 = i * (GLYPH_W + gap)
    for (let x = 0; x < GLYPH_W; x++) {
      by[x0 + x] = c
      for (let y = 0; y < GLYPH_H; y++) if (g[y][x] === '#') on[y * w + x0 + x] = 1
    }
  })
  return { w, h: GLYPH_H, on, by }
}

/** Corner of a line drawing from the four cells around a point: upper left, upper right, lower left, lower right. */
function corner(a: number, b: number, c: number, d: number): string {
  const up = a !== b
  const down = c !== d
  const left = a !== c
  const right = b !== d
  const key = (up ? 8 : 0) | (down ? 4 : 0) | (left ? 2 : 0) | (right ? 1 : 0)
  // Index bits: up, down, left, right.
  return [' ', '╶', '╴', '─', '╷', '┌', '┐', '┬', '╵', '└', '┘', '┴', '│', '├', '┤', '┼'][key]
}

function render(style: StyleId, line: string): string[] {
  const m = bitmap(line, style === 'outline' ? 1 : 1)
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.on[y * m.w + x])
  const rows: string[] = []
  switch (style) {
    case 'block':
    case 'hash': {
      const c = style === 'block' ? '██' : '##'
      for (let y = 0; y < m.h; y++) rows.push(Array.from({ length: m.w }, (_, x) => (at(x, y) ? c : '  ')).join(''))
      break
    }
    case 'self':
      for (let y = 0; y < m.h; y++) rows.push(Array.from({ length: m.w }, (_, x) => (at(x, y) ? m.by[x].repeat(2) : '  ')).join(''))
      break
    case 'slant':
      for (let y = 0; y < m.h; y++) rows.push(' '.repeat(m.h - 1 - y) + Array.from({ length: m.w }, (_, x) => (at(x, y) ? '//' : '  ')).join(''))
      break
    case 'half':
      for (let y = 0; y < m.h; y += 2) rows.push(Array.from({ length: m.w }, (_, x) => ' ▀▄█'[at(x, y) + at(x, y + 1) * 2]).join(''))
      break
    case 'tiny': {
      const bits = [
        [0x01, 0x08],
        [0x02, 0x10],
        [0x04, 0x20],
        [0x40, 0x80],
      ]
      for (let y = 0; y < m.h; y += 4) {
        let s = ''
        for (let x = 0; x < m.w; x += 2) {
          let v = 0
          for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 2; dx++) if (at(x + dx, y + dy)) v |= bits[dy][dx]
          s += String.fromCharCode(0x2800 + v)
        }
        rows.push(s)
      }
      break
    }
    case 'shadow':
      for (let y = 0; y <= m.h; y++) rows.push(Array.from({ length: m.w * 2 + 1 }, (_, i) => (at(Math.floor(i / 2), y) && i < m.w * 2 ? '█' : i > 0 && at(Math.floor((i - 1) / 2), y - 1) ? '░' : ' ')).join(''))
      break
    case 'outline':
      for (let y = 0; y <= m.h; y++) {
        let s = ''
        for (let x = 0; x <= m.w; x++) {
          const a = at(x - 1, y - 1)
          const b = at(x, y - 1)
          const c = at(x - 1, y)
          const d = at(x, y)
          s += corner(a, b, c, d) + (b !== d ? '──' : '  ')
        }
        rows.push(s)
      }
      break
  }
  return rows.map((r) => r.replace(/[\s\u2800]+$/, ''))
}

/** Text of several lines. Lines wider than `width` columns break between letters, at spaces first. */
export function asciiArt(text: string, style: StyleId, width = Infinity): string {
  const per = { block: 12, hash: 12, self: 12, slant: 12, half: 6, tiny: 3, shadow: 12, outline: 18 }[style]
  const max = Math.max(1, Math.floor(width / per))
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let rest = [...para]
    while (rest.length > max) {
      let cut = rest.lastIndexOf(' ', max)
      if (cut <= 0) cut = max
      lines.push(rest.slice(0, cut).join('').trimEnd())
      rest = [...rest.slice(cut).join('').trimStart()]
    }
    lines.push(rest.join(''))
  }
  return lines.map((l) => render(style, l).join('\n')).join(style === 'tiny' || style === 'half' ? '\n' : '\n\n')
}

const COMMENTS = {
  none: (s: string) => s,
  slashes: (s: string) => s.split('\n').map((l) => `// ${l}`.trimEnd()).join('\n'),
  hash: (s: string) => s.split('\n').map((l) => `# ${l}`.trimEnd()).join('\n'),
  block: (s: string) => `/*\n${s.split('\n').map((l) => ` * ${l}`.trimEnd()).join('\n')}\n */`,
  html: (s: string) => `<!--\n${s}\n-->`,
}
export type CommentId = keyof typeof COMMENTS
export const asComment = (text: string, kind: CommentId): string => COMMENTS[kind](text)
