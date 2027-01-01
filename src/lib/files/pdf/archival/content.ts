/** Reads the drawing commands of a PDF page. */

export type Token = number | boolean | null | { name: string } | { bytes: Uint8Array } | Token[] | Map<string, Token>

export interface Command {
  op: string
  args: Token[]
  /** The settings of a picture that is written inside the page. */
  inline?: Map<string, Token>
  /** Place of the command with its values in the source. */
  from: number
  to: number
}

const WHITE = new Set([0, 9, 10, 12, 13, 32])
const DELIMITER = new Set([...'()<>[]{}/%'].map((c) => c.charCodeAt(0)))
const regular = (c: number | undefined): c is number => c !== undefined && !WHITE.has(c) && !DELIMITER.has(c)
const hexValue = (c: number): number => (c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1)
const latin = (b: Uint8Array): string => {
  let s = ''
  for (const c of b) s += String.fromCharCode(c)
  return s
}

const END = Symbol('end')
const CLOSE = Symbol('close')
interface Word {
  word: string
}
type Read = Token | typeof END | typeof CLOSE | Word
const isWord = (t: Read): t is Word => typeof t === 'object' && t !== null && 'word' in t

export const nameOf = (t: Token | undefined): string | null => (typeof t === 'object' && t !== null && 'name' in t ? t.name : null)
export const bytesOf = (t: Token | undefined): Uint8Array | null => (typeof t === 'object' && t !== null && 'bytes' in t ? t.bytes : null)

export function* commands(b: Uint8Array): Generator<Command> {
  let i = 0

  const text = (): Token => {
    const out: number[] = []
    let depth = 1
    i++
    for (; i < b.length; i++) {
      let c = b[i]
      if (c === 0x5c) {
        c = b[++i]
        if (c >= 48 && c <= 55) {
          let v = 0
          for (let k = 0; k < 3 && b[i] >= 48 && b[i] <= 55; k++) v = v * 8 + b[i++] - 48
          i--
          out.push(v & 255)
        } else if (c === 13 || c === 10) {
          if (c === 13 && b[i + 1] === 10) i++
        } else out.push({ 110: 10, 114: 13, 116: 9, 98: 8, 102: 12 }[c] ?? c)
        continue
      }
      if (c === 40) depth++
      if (c === 41 && --depth === 0) break
      out.push(c)
    }
    i++
    return { bytes: Uint8Array.from(out) }
  }

  const hexText = (): Token => {
    const out: number[] = []
    let high = -1
    for (i++; i < b.length && b[i] !== 62; i++) {
      const v = hexValue(b[i])
      if (v < 0) continue
      if (high < 0) high = v
      else {
        out.push(high * 16 + v)
        high = -1
      }
    }
    if (high >= 0) out.push(high * 16)
    i++
    return { bytes: Uint8Array.from(out) }
  }

  const read = (): Read => {
    for (;;) {
      while (WHITE.has(b[i])) i++
      if (b[i] !== 37) break
      while (i < b.length && b[i] !== 10 && b[i] !== 13) i++
    }
    if (i >= b.length) return END
    const c = b[i]
    if (c === 40) return text()
    if (c === 60 && b[i + 1] === 60) {
      i += 2
      return dictionary()
    }
    if (c === 60) return hexText()
    if (c === 62) {
      i += b[i + 1] === 62 ? 2 : 1
      return CLOSE
    }
    if (c === 91) {
      i++
      const list: Token[] = []
      for (let t = read(); t !== CLOSE && t !== END; t = read()) if (!isWord(t)) list.push(t)
      return list
    }
    if (c === 93 || c === 41 || c === 123 || c === 125) {
      i++
      return c === 93 ? CLOSE : read()
    }
    const start = i
    i++
    while (regular(b[i])) i++
    const word = latin(b.subarray(start, i))
    if (c === 47) return { name: word.slice(1).replace(/#([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16))) }
    if (/^[+-]*\d*\.?\d*(?:-\d*)?$/.test(word) && /\d/.test(word)) return parseFloat(word.replace(/^([+-])[+-]+/, '$1')) || 0
    if (word === 'true' || word === 'false') return word === 'true'
    return word === 'null' ? null : { word }
  }

  const dictionary = (): Map<string, Token> => {
    const map = new Map<string, Token>()
    for (let key = read(); key !== CLOSE && key !== END; key = read()) {
      const name = isWord(key) ? null : nameOf(key as Token)
      if (name === null) continue
      const value = read()
      if (value === CLOSE || value === END) break
      if (!isWord(value)) map.set(name, value)
    }
    return map
  }

  let args: Token[] = []
  let from = 0
  for (;;) {
    if (args.length === 0) {
      while (WHITE.has(b[i])) i++
      from = i
    }
    const t = read()
    if (t === END) return
    if (t === CLOSE) continue
    if (!isWord(t)) {
      args.push(t)
      continue
    }
    if (t.word === 'BI') {
      const inline = new Map<string, Token>()
      for (let key = read(); key !== END && !(isWord(key as Read) && (key as Word).word === 'ID'); key = read()) {
        const name = key === CLOSE || isWord(key) ? null : nameOf(key)
        const value = name === null ? null : read()
        if (name !== null && value !== END && value !== CLOSE && !isWord(value as Read)) inline.set(name, value as Token)
      }
      // The picture ends at "EI" between white space, with readable commands after it.
      for (i++; i < b.length; i++) {
        if (b[i] !== 69 || b[i + 1] !== 73 || !WHITE.has(b[i - 1]) || regular(b[i + 2])) continue
        if (b.subarray(i + 2, i + 14).every((c) => WHITE.has(c) || (c >= 32 && c < 127))) break
      }
      i += 2
      yield { op: 'BI', args: [], inline, from, to: i }
    } else yield { op: t.word, args, from, to: i }
    args = []
  }
}
