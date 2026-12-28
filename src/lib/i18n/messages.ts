/**
 * Message syntax, shared by the build step and the pages.
 *
 *   Selected {0} of <1>{2}</1> pages
 *
 * {0} is a value or an element that stays whole. <1>…</1> is an inline element whose text is part
 * of the sentence. A translation has the same placeholders, in the order its language needs.
 */
export type Token = string | { index: number; inner: Token[] | null }

const cache = new Map<string, Token[]>()

export function parseMessage(message: string): Token[] {
  const known = cache.get(message)
  if (known) return known
  const root: Token[] = []
  const stack: { index: number; list: Token[] }[] = [{ index: -1, list: root }]
  const re = /\{(\d+)\}|<(\d+)>|<\/(\d+)>/g
  let at = 0
  for (let m = re.exec(message); m; m = re.exec(message)) {
    const top = stack[stack.length - 1]
    if (m.index > at) top.list.push(message.slice(at, m.index))
    at = re.lastIndex
    if (m[1] !== undefined) top.list.push({ index: Number(m[1]), inner: null })
    else if (m[2] !== undefined) {
      const inner: Token[] = []
      top.list.push({ index: Number(m[2]), inner })
      stack.push({ index: Number(m[2]), list: inner })
    } else if (stack.length > 1 && top.index === Number(m[3])) stack.pop()
    else top.list.push(m[0])
  }
  if (at < message.length) stack[stack.length - 1].list.push(message.slice(at))
  cache.set(message, root)
  return root
}

/** Key of a countable noun in the messages. */
export const pluralKey = (one: string, other: string): string => `# ${one} | # ${other}`
