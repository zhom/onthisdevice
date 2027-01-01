/** Cuts text into the pieces that the PDF painter draws, and says how each one is drawn. */

/**
 * plain:  in the standard PDF fonts (Western European letters)
 * single: one picture for each character (Greek, Cyrillic, Polish, Chinese, icons)
 * joined: one picture for the whole word, as its letters change their shape or order (Arabic, Hindi)
 * color:  emoji
 */
export type WordKind = 'plain' | 'single' | 'joined' | 'color'

export interface Word {
  text: string
  start: number
  kind: WordKind
}

/** The characters of Windows-1252 above ASCII, which the standard PDF fonts have. */
const WESTERN = '€‚ƒ„…†‡ˆ‰Š‹Œ\u017d‘’“”•–—˜™š›œ\u017e\u0178'
const isPlain = (c: number): boolean => (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff && c !== 0xad) || (c > 0xff && WESTERN.includes(String.fromCodePoint(c)))

const JOINED = /[\u0590-\u08ff\u0900-\u109f\u1780-\u18af\ufb1d-\ufdff\ufe70-\ufefc]/u
/** Scripts without spaces: a line can end after each character. */
const EAST = /[\u1100-\u11ff\u2e80-\u303f\u3040-\u31ff\u3200-\u9fff\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef\u{1b000}-\u{1b16f}\u{20000}-\u{3ffff}]/u
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f|\p{Regional_Indicator}/u

let segmenter: Intl.Segmenter | null | undefined
export function graphemes(text: string): string[] {
  segmenter ??= typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : [...text]
}

export function kindOf(text: string): WordKind {
  if (EMOJI.test(text)) return 'color'
  for (const ch of text) if (!isPlain(ch.codePointAt(0) ?? 0)) return JOINED.test(text) ? 'joined' : 'single'
  return 'plain'
}

const MIRROR: Record<string, string> = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«', '‹': '›', '›': '‹' }
/** Brackets as text from right to left shows them. */
export const mirrored = (text: string): string => text.replace(/[()[\]{}<>«»‹›]/g, (c) => MIRROR[c])

/** Words of a text without the spaces between them. East Asian characters and emoji are cut one by one. */
export function wordsOf(text: string): Word[] {
  const out: Word[] = []
  for (const m of text.matchAll(/[^\s\u200b\ufeff]+/gu)) {
    const from = m.index
    if (!EAST.test(m[0]) && !EMOJI.test(m[0])) {
      // In text from right to left, a sign after a word stands on its left, so it is drawn alone.
      const edges = JOINED.test(m[0]) ? /^([^\p{L}\p{N}\p{M}]*)(.*?)([^\p{L}\p{N}\p{M}]*)$/su.exec(m[0]) : null
      let start = from
      for (const part of edges ? edges.slice(1) : [m[0]]) {
        if (part) out.push({ text: part, start, kind: kindOf(part) })
        start += part.length
      }
      continue
    }
    let run = ''
    let at = from
    const flush = () => {
      if (run) out.push({ text: run, start: at - run.length, kind: kindOf(run) })
      run = ''
    }
    for (const g of graphemes(m[0])) {
      if (EAST.test(g) || EMOJI.test(g)) {
        flush()
        out.push({ text: g, start: at, kind: kindOf(g) })
      } else run += g
      at += g.length
    }
    flush()
  }
  return out
}
