/** Finds the character encoding of a text file and decodes it. */

export interface Decoded {
  text: string
  /** Name for TextDecoder. */
  encoding: string
  /** True when the bytes do not prove the encoding. */
  guessed: boolean
}

/** Encodings that a visitor can choose when the guess is wrong. */
export const ENCODINGS = [
  { value: 'utf-8', label: 'UTF-8' },
  { value: 'utf-16le', label: 'UTF-16 LE' },
  { value: 'utf-16be', label: 'UTF-16 BE' },
  { value: 'windows-1252', label: 'Western European (Windows-1252)' },
  { value: 'windows-1250', label: 'Central European (Windows-1250)' },
  { value: 'windows-1251', label: 'Cyrillic (Windows-1251)' },
  { value: 'windows-1253', label: 'Greek (Windows-1253)' },
  { value: 'windows-1254', label: 'Turkish (Windows-1254)' },
  { value: 'windows-1255', label: 'Hebrew (Windows-1255)' },
  { value: 'windows-1256', label: 'Arabic (Windows-1256)' },
  { value: 'gb18030', label: 'Chinese (GB18030)' },
  { value: 'big5', label: 'Chinese (Big5)' },
  { value: 'shift_jis', label: 'Japanese (Shift JIS)' },
  { value: 'euc-kr', label: 'Korean (EUC-KR)' },
] as const

export const encodingLabel = (id: string): string => ENCODINGS.find((e) => e.value === id)?.label ?? id

/** `partial` means that the bytes are only the start of a file, so a letter can be cut at the end. */
export function detectEncoding(bytes: Uint8Array, partial = false): { encoding: string; guessed: boolean } {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return { encoding: 'utf-8', guessed: false }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { encoding: 'utf-16le', guessed: false }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return { encoding: 'utf-16be', guessed: false }
  // UTF-16 without a mark: every second byte of Latin text, digits and line ends is zero.
  const sample = bytes.subarray(0, 4000)
  let even = 0
  let odd = 0
  sample.forEach((b, i) => {
    if (b === 0) i % 2 ? odd++ : even++
  })
  if (odd > sample.length * 0.1 && even < odd / 10) return { encoding: 'utf-16le', guessed: false }
  if (even > sample.length * 0.1 && odd < even / 10) return { encoding: 'utf-16be', guessed: false }
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: partial })
    return { encoding: 'utf-8', guessed: false }
  } catch {
    return { encoding: 'windows-1252', guessed: true }
  }
}

export function decodeText(bytes: Uint8Array, encoding?: string): Decoded {
  const found = encoding ? { encoding, guessed: false } : detectEncoding(bytes)
  return { ...found, text: new TextDecoder(found.encoding).decode(bytes) }
}
