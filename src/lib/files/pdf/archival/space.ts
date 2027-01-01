/**
 * Many programs leave the space out of a font that they put into a PDF, as it has no shape, and
 * still write it on the page. PDF/A forbids a character without a shape in the font, so the page
 * gets a gap of the same width in its place.
 */
import { bytesOf, commands, nameOf, type Token } from './content'

/** Whether compact font data (CFF) has a glyph for the space. Null when the data cannot be read. */
export function cffHasSpace(b: Uint8Array): boolean | null {
  if (b[0] !== 1) return null
  try {
    const u16 = (at: number) => (b[at] << 8) | b[at + 1]
    /** Offsets of the items of a list, and the position after it. */
    const index = (at: number): { items: number[]; end: number } => {
      const count = u16(at)
      if (count === 0) return { items: [], end: at + 2 }
      const size = b[at + 2]
      const base = at + 3 + (count + 1) * size - 1
      const items = Array.from({ length: count + 1 }, (_, i) => {
        let v = 0
        for (let k = 0; k < size; k++) v = v * 256 + b[at + 3 + i * size + k]
        return base + v
      })
      return { items, end: items[count] }
    }
    const names = index(b[2])
    const top = index(names.end)
    let charset = 0
    let glyphList = 0
    let numbers: number[] = []
    for (let i = top.items[0]; i < top.items[1]; ) {
      const v = b[i++]
      if (v === 12) {
        // Operator 12 30 marks a font that numbers its characters: it has no names.
        if (b[i++] === 30) return null
        numbers = []
      } else if (v <= 21) {
        if (v === 15) charset = numbers[0]
        if (v === 17) glyphList = numbers[0]
        numbers = []
      } else if (v === 28) {
        numbers.push((u16(i) << 16) >> 16)
        i += 2
      } else if (v === 29) {
        numbers.push((u16(i) << 16) | u16(i + 2))
        i += 4
      } else if (v === 30) {
        while ((b[i] & 15) !== 15 && b[i] >> 4 !== 15) i++
        i++
        numbers.push(0)
      } else if (v <= 246) numbers.push(v - 139)
      else if (v <= 250) numbers.push((v - 247) * 256 + b[i++] + 108)
      else numbers.push(-(v - 251) * 256 - b[i++] - 108)
    }
    // The built-in character sets all have the space. It is number 1 in the list of standard names.
    if (charset <= 2) return true
    const glyphs = u16(glyphList)
    const format = b[charset]
    let at = charset + 1
    for (let g = 1; g < glyphs; ) {
      const first = u16(at)
      if (format === 0) {
        if (first === 1) return true
        at += 2
        g++
        continue
      }
      const more = format === 1 ? b[at + 2] : u16(at + 2)
      if (first <= 1 && first + more >= 1) return true
      at += format === 1 ? 3 : 4
      g += more + 1
    }
    return false
  } catch {
    return null
  }
}

/** The same for a Type 1 font, whose glyphs are in a part with a simple cipher. */
export function type1HasSpace(b: Uint8Array): boolean | null {
  const word = [0x65, 0x65, 0x78, 0x65, 0x63]
  let at = -1
  for (let i = b.indexOf(word[0]); i >= 0; i = b.indexOf(word[0], i + 1)) {
    if (word.every((c, k) => b[i + k] === c)) {
      at = i + 5
      break
    }
  }
  if (at < 0) return null
  while (b[at] === 32 || b[at] === 10 || b[at] === 13 || b[at] === 9) at++
  let data = b.subarray(at)
  const hex = (c: number) => (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102)
  if (data.subarray(0, 4).every(hex)) {
    const text = String.fromCharCode(...data.subarray(0, 200_000)).replace(/[^0-9a-f]/gi, '')
    data = Uint8Array.from({ length: text.length >> 1 }, (_, i) => parseInt(text.slice(i * 2, i * 2 + 2), 16))
  }
  let key = 55665
  let plain = ''
  for (const c of data) {
    plain += String.fromCharCode(c ^ (key >> 8))
    key = ((c + key) * 52845 + 22719) & 0xffff
  }
  return plain.includes('/CharStrings') ? /\/space\s/.test(plain) : null
}

export interface Blanks {
  codes: ReadonlySet<number>
  /** Width of a code in thousandths of the text size. */
  width: (code: number) => number
}

const escape = (bytes: Uint8Array): string => `<${Array.from(bytes, (v) => v.toString(16).padStart(2, '0')).join('')}>`

/** The commands with gaps in place of the blank characters. `fontOf` gives the blanks of a font name. */
export function withGaps(source: Uint8Array, fontOf: (name: string) => Blanks | null): Uint8Array | null {
  const out: Uint8Array[] = []
  const encoder = new TextEncoder()
  let copied = 0
  interface State {
    font: Blanks | null
    size: number
    letter: number
    word: number
  }
  let state: State = { font: null, size: 1, letter: 0, word: 0 }
  const stack: State[] = []

  const gaps = (parts: Token[]): string | null => {
    const { font, size, letter, word } = state
    if (!font) return null
    let found = false
    let list = ''
    for (const part of parts) {
      if (typeof part === 'number') {
        list += ` ${part}`
        continue
      }
      const text = bytesOf(part)
      if (!text) continue
      let from = 0
      for (let i = 0; i <= text.length; i++) {
        if (i < text.length && !font.codes.has(text[i])) continue
        if (i > from) list += ` ${escape(text.subarray(from, i))}`
        if (i < text.length) {
          found = true
          const extra = size === 0 ? 0 : ((letter + (text[i] === 32 ? word : 0)) * 1000) / size
          list += ` ${(-(font.width(text[i]) + extra)).toFixed(3)}`
        }
        from = i + 1
      }
    }
    return found ? `[${list} ] TJ` : null
  }

  for (const { op, args, from, to } of commands(source)) {
    let text: string | null = null
    if (op === 'q') stack.push({ ...state })
    else if (op === 'Q') state = stack.pop() ?? state
    else if (op === 'Tf') state = { ...state, font: fontOf(nameOf(args[0]) ?? ''), size: Number(args[1]) || 0 }
    else if (op === 'Tc') state = { ...state, letter: Number(args[0]) || 0 }
    else if (op === 'Tw') state = { ...state, word: Number(args[0]) || 0 }
    else if (op === 'Tj') text = gaps([args[0]])
    else if (op === 'TJ') text = gaps(Array.isArray(args[0]) ? args[0] : [])
    else if (op === "'") {
      const shown = gaps([args[0]])
      text = shown && `T* ${shown}`
    } else if (op === '"') {
      state = { ...state, word: Number(args[0]) || 0, letter: Number(args[1]) || 0 }
      const shown = gaps([args[2]])
      text = shown && `${state.word} Tw ${state.letter} Tc T* ${shown}`
    }
    if (text === null) continue
    out.push(source.subarray(copied, from), encoder.encode(`${text}\n`))
    copied = to
  }
  if (copied === 0) return null
  out.push(source.subarray(copied))
  const all = new Uint8Array(out.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of out) {
    all.set(p, at)
    at += p.length
  }
  return all
}
