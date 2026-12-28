/**
 * The text of a PDF page as lines and blocks with position, size, font and color. Input is what
 * pdf.js reads: text items (position, font) and the operator list (color, hidden text).
 */

/** The parts of a pdf.js TextItem that are used here. */
export interface RawItem {
  str: string
  dir: string
  width: number
  transform: number[]
  fontName: string
  hasEOL: boolean
}

export interface FontInfo {
  family: string
  bold: boolean
  italic: boolean
}

export interface TextRun {
  text: string
  /** Left end of the baseline, in points from the top left corner of the page. */
  x: number
  y: number
  width: number
  size: number
  /** Clockwise, in degrees. */
  angle: number
  rtl: boolean
  font: FontInfo
  color: string
  /** Text that the page does not paint itself, such as the text layer of a scan. */
  hidden: boolean
}

export interface TextLine {
  runs: TextRun[]
  x: number
  y: number
  width: number
  size: number
  angle: number
}

export interface TextBlock {
  lines: TextLine[]
  /** Distance between two baselines. */
  pitch: number
}

const KNOWN: [RegExp, string][] = [
  [/^(arial|helvetica|liberationsans|nimbussans)/i, 'Arial'],
  [/^(times|liberationserif|nimbusroman)/i, 'Times New Roman'],
  [/^(courier|liberationmono|nimbusmono)/i, 'Courier New'],
]

/** "ABCDEF+OpenSans-SemiBoldItalic" to the family "Open Sans", bold and italic. */
export function fontInfo(name: string, fallback = 'sans-serif'): FontInfo {
  const plain = name.replace(/^[A-Z]{6}\+/, '')
  const style = plain.replace(/^[^-,]*/, '')
  const bold = /bold|black|heavy|semibold|demi/i.test(style) || /(bold|black)(italic|oblique)?(mt|ps)*$/i.test(plain)
  const italic = /italic|oblique/i.test(plain)
  const known = KNOWN.find(([re]) => re.test(plain.replace(/[\s_]/g, '')))
  if (known) return { family: known[1], bold, italic }
  const family = plain
    .replace(/[-,].*$/, '')
    .replace(/(PS)?MT$/, '')
    .replace(/(Bold|Italic|Oblique|Regular)+$/, '')
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
  const generic = fallback === 'serif' ? 'Times New Roman' : fallback === 'monospace' ? 'Courier New' : 'Arial'
  const real = /^[\p{L}][\p{L}\p{N} ]+$/u.test(family) && !/^(g_|cid|font|f\d)/i.test(plain)
  return { family: real ? family : generic, bold, italic }
}

export interface PaintedText {
  /** All painted characters without spaces, in order. */
  chars: string
  /** One entry for each UTF-16 unit of `chars`. */
  colors: string[]
  hidden: boolean[]
}

const squash = (s: string): string => s.normalize('NFKC').replace(/\s+/g, '')

/**
 * Gives every item the color of its characters. Items and painted characters come in the same
 * order, so a moving search finds each item without any geometry.
 */
function paintOf(painted: PaintedText): (str: string) => { color: string; hidden: boolean } {
  let at = 0
  let last = { color: '#000000', hidden: false }
  return (str) => {
    const wanted = squash(str)
    if (wanted === '') return last
    const found = painted.chars.indexOf(wanted, at)
    if (found >= 0 && found - at < 2000) {
      last = { color: painted.colors[found], hidden: painted.hidden[found] }
      at = found + wanted.length
    }
    return last
  }
}

const multiply = (m: number[], n: number[]): number[] => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]

export function readRuns(items: readonly RawItem[], view: number[], fonts: ReadonlyMap<string, FontInfo>, painted: PaintedText): TextRun[] {
  const paint = paintOf(painted)
  const scale = Math.hypot(view[0], view[1])
  return items
    // pdf.js fills a gap with a space item of any width. The gap itself says more.
    .filter((i) => i.str.trim() !== '')
    .map((i) => {
      const m = multiply(view, i.transform)
      const angle = Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI * 10) / 10
      return {
        text: i.str,
        x: m[4],
        y: m[5],
        width: i.width * scale,
        size: Math.hypot(m[2], m[3]),
        angle: angle === -180 ? 180 : angle + 0,
        rtl: i.dir === 'rtl',
        font: fonts.get(i.fontName) ?? { family: 'Arial', bold: false, italic: false },
        ...paint(i.str),
      }
    })
}

/** Position of a run along its own text direction and across it. */
function along(r: { x: number; y: number }, angle: number): { u: number; v: number } {
  const a = (angle * Math.PI) / 180
  return { u: r.x * Math.cos(a) + r.y * Math.sin(a), v: -r.x * Math.sin(a) + r.y * Math.cos(a) }
}

const sameLook = (a: TextRun, b: TextRun): boolean => a.font.family === b.font.family && a.font.bold === b.font.bold && a.font.italic === b.font.italic && a.color === b.color && a.hidden === b.hidden && Math.abs(a.size - b.size) < 0.1

/** Joins runs that follow each other on one baseline. A gap wider than 1.2 letters starts a new line, as in a table. */
export function toLines(runs: readonly TextRun[]): TextLine[] {
  const lines: (TextLine & { end: number; v: number })[] = []
  for (const run of runs) {
    const { u, v } = along(run, run.angle)
    const line = lines.at(-1)
    const gap = line ? u - line.end : 0
    const big = line ? Math.max(line.size, run.size) : 0
    const joins = line && line.angle === run.angle && !run.rtl && !line.runs[0].rtl && Math.abs(v - line.v) < big * 0.35 && gap > -big * 0.4 && gap < big * 1.2
    if (joins) {
      const previous = line.runs[line.runs.length - 1]
      const spaced = gap > big * 0.18 && !/\s$/.test(previous.text) && !/^\s/.test(run.text)
      const text = (spaced ? ' ' : '') + run.text
      if (sameLook(previous, run)) previous.text += text
      else line.runs.push({ ...run, text })
      line.end = Math.max(line.end, u + run.width)
      line.width = line.end - along(line, line.angle).u
      line.size = big
    } else if (run.text.trim() !== '') {
      lines.push({ runs: [{ ...run }], x: run.x, y: run.y, width: run.width, size: run.size, angle: run.angle, end: u + run.width, v })
    }
  }
  return lines.map(({ end: _e, v: _v, ...line }) => {
    const last = line.runs[line.runs.length - 1]
    last.text = last.text.replace(/\s+$/, '')
    return line
  })
}

/** Joins lines of one size that start at the same edge with an even distance. */
export function toBlocks(lines: readonly TextLine[]): TextBlock[] {
  const blocks: TextBlock[] = []
  for (const line of lines) {
    const block = blocks.at(-1)
    const last = block?.lines.at(-1)
    if (block && last && last.angle === line.angle && !line.runs[0].rtl && !last.runs[0].rtl && Math.abs(last.size - line.size) < 0.3) {
      const a = along(last, last.angle)
      const b = along(line, line.angle)
      const pitch = b.v - a.v
      const even = block.lines.length === 1 || Math.abs(pitch - block.pitch) < line.size * 0.08
      if (Math.abs(a.u - b.u) < line.size * 0.15 && pitch > line.size * 0.9 && pitch < line.size * 1.7 && even) {
        block.lines.push(line)
        if (block.lines.length === 2) block.pitch = pitch
        continue
      }
    }
    blocks.push({ lines: [line], pitch: line.size * 1.2 })
  }
  return blocks
}

export const lineText = (line: TextLine): string => line.runs.map((r) => r.text).join('')
