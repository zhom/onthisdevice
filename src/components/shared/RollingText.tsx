import { useEffect, useRef } from 'react'

/** Changes that follow each other faster than this (typing, a dragged slider) do not roll. */
const SETTLE_MS = 220
const MAX_CHARS = 16

/** Short results with a digit in them roll; sentences and long values just change. */
export const rolls = (value: unknown): value is string => typeof value === 'string' && value.length <= MAX_CHARS && /\d/.test(value)

/**
 * A short result in which only the characters that changed roll in (.roll in motion.css).
 * Characters are compared from the right, so the ones digit stays itself when a number grows.
 * Screen readers get the whole text.
 */
export function RollingText({ text }: { text: string }) {
  const last = useRef({ text, at: 0 })
  const before = last.current.text
  const settled = typeof performance !== 'undefined' && performance.now() - last.current.at > SETTLE_MS
  useEffect(() => {
    if (last.current.text !== text) last.current = { text, at: performance.now() }
  }, [text])

  const chars = Array.from(text)
  return (
    <span className="relative" translate="no">
      <span className="sr-only select-none">{text}</span>
      <span aria-hidden="true" dir="ltr">
        {chars.map((ch, i) => {
          const place = chars.length - i
          const changed = before !== text && settled && before[before.length - place] !== ch
          return (
            <span key={`${place}${ch}`} className={changed ? 'roll inline-block' : 'inline-block whitespace-pre'}>
              {ch}
            </span>
          )
        })}
      </span>
    </span>
  )
}
