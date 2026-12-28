/** Characters that show nothing, and a finder for them in pasted text. */

export interface Blank {
  id: string
  code: number
  name: string
  /** Has a width on the screen. */
  wide: boolean
  use: string
}

export const BLANKS: Blank[] = [
  { id: 'hangul', code: 0x3164, name: 'Hangul filler', wide: true, use: 'Counts as a letter, so many forms accept it as a name. The best first choice.' },
  { id: 'braille', code: 0x2800, name: 'Braille blank', wide: true, use: 'A symbol without dots. Works in chats that cut normal spaces.' },
  { id: 'hangul-half', code: 0xffa0, name: 'Halfwidth Hangul filler', wide: true, use: 'Narrower than the Hangul filler and also counts as a letter.' },
  { id: 'nbsp', code: 0x00a0, name: 'No-break space', wide: true, use: 'Looks like a space and keeps two words on one line.' },
  { id: 'em', code: 0x2003, name: 'Em space', wide: true, use: 'A wide space, as wide as the font size.' },
  { id: 'zwsp', code: 0x200b, name: 'Zero-width space', wide: false, use: 'No width. A long word can break at this place.' },
  { id: 'zwj', code: 0x200d, name: 'Zero-width joiner', wide: false, use: 'No width. Joins emoji and letters.' },
  { id: 'wj', code: 0x2060, name: 'Word joiner', wide: false, use: 'No width. Stops a line break at this place.' },
]

const HIDDEN = new Map<number, string>([
  ...BLANKS.map((b) => [b.code, b.name] as const),
  [0x00ad, 'Soft hyphen'],
  [0x034f, 'Combining grapheme joiner'],
  [0x061c, 'Arabic letter mark'],
  [0x115f, 'Hangul choseong filler'],
  [0x1160, 'Hangul jungseong filler'],
  [0x180e, 'Mongolian vowel separator'],
  [0x200c, 'Zero-width non-joiner'],
  [0x200e, 'Left-to-right mark'],
  [0x200f, 'Right-to-left mark'],
  [0x202a, 'Left-to-right embedding'],
  [0x202b, 'Right-to-left embedding'],
  [0x202c, 'End of direction'],
  [0x202d, 'Left-to-right override'],
  [0x202e, 'Right-to-left override'],
  [0x202f, 'Narrow no-break space'],
  [0x205f, 'Mathematical space'],
  [0x2066, 'Left-to-right isolate'],
  [0x2067, 'Right-to-left isolate'],
  [0x2068, 'First strong isolate'],
  [0x2069, 'End of isolate'],
  [0x3000, 'Ideographic space'],
  [0xfeff, 'Byte order mark'],
])

export const uPlus = (code: number): string => `U+${code.toString(16).toUpperCase().padStart(4, '0')}`

export function hiddenName(code: number): string | null {
  const n = HIDDEN.get(code)
  if (n) return n
  if (code >= 0x2000 && code <= 0x200a) return 'Special space'
  if (code >= 0xfe00 && code <= 0xfe0f) return 'Variation selector'
  if (code >= 0xe0000 && code <= 0xe007f) return 'Tag character'
  if (code < 0x20 && code !== 0x0a && code !== 0x0d && code !== 0x09) return 'Control character'
  return null
}

export interface Found {
  code: number
  name: string
  count: number
}
export type Piece = { text: string } | { code: number }

/** Splits a text into visible parts and hidden characters, with a count of each kind. */
export function findHidden(text: string): { pieces: Piece[]; found: Found[]; clean: string } {
  const pieces: Piece[] = []
  const counts = new Map<number, number>()
  let run = ''
  let clean = ''
  for (const c of text) {
    const code = c.codePointAt(0)!
    if (hiddenName(code) === null) {
      run += c
      clean += c
      continue
    }
    if (run) pieces.push({ text: run })
    run = ''
    pieces.push({ code })
    counts.set(code, (counts.get(code) ?? 0) + 1)
    // Spaces with a width become normal spaces, so words stay apart.
    if (/\s/.test(c) && code !== 0xfeff) clean += ' '
  }
  if (run) pieces.push({ text: run })
  return { pieces, found: [...counts].map(([code, count]) => ({ code, name: hiddenName(code)!, count })).sort((a, b) => b.count - a.count), clean }
}
