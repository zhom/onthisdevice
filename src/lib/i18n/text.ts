/**
 * The messages of the page, without React. Translated code calls these through ./runtime.ts;
 * the scripts of the layout import `t` and `h` from here by hand.
 *
 * The messages come with the page: in the build from i18n/integration.mjs, in the browser from a
 * JSON block in the HTML. There is no request, and an English page has no block at all.
 */
import { parseMessage } from './messages'
import type { Token } from './messages'

export interface PageMessages {
  /** URL prefix of the language: "/es", or "" for English. */
  prefix: string
  /** Tag for Intl. */
  intl: string
  /** Reading direction. */
  dir?: 'ltr' | 'rtl'
  messages: Record<string, string>
}

export const MESSAGES_ID = 'otd-messages'
const ENGLISH: PageMessages = { prefix: '', intl: '', messages: {} }
interface Store {
  __otdMessages?: PageMessages
  /** Build only: every text that the page has shown in its language, so the page brings them all. */
  __otdUsed?: Map<string, string>
  /** Build and tests only: finds texts of the whole site, such as tool names that a page hands to a tool. */
  __otdSay?: (text: string) => string | undefined
  /** Tests only (scripts/smoke/untranslated.mjs): texts that were asked for and have no message. */
  __otdUnsaid?: Set<string>
  /** How many modules are loading now (see `load`). */
  __otdLoading?: number
}
const store = globalThis as typeof globalThis & Store

function current(): PageMessages {
  if (store.__otdMessages) return store.__otdMessages
  if (typeof document === 'undefined') return ENGLISH
  const block = document.getElementById(MESSAGES_ID)?.textContent
  store.__otdMessages = block ? (JSON.parse(block) as PageMessages) : ENGLISH
  return store.__otdMessages
}

/** The message for an English text, or null when the page has none. */
export function find(key: string): string | null {
  const { messages } = current()
  const text = Object.hasOwn(messages, key) ? messages[key] : store.__otdSay?.(key)
  if (text === undefined) {
    store.__otdUnsaid?.add(key)
    return null
  }
  store.__otdUsed?.set(key, text)
  return text
}

function join(tokens: Token[], args: readonly unknown[]): string {
  return tokens.map((k) => (typeof k === 'string' ? k : k.inner ? join(k.inner, args) : String(d(args[k.index]) ?? ''))).join('')
}

/**
 * Text that is built while a module loads: the build loads a module once for all languages. It
 * stays English, and `d` finds its message and values here when it is shown.
 */
const built = new Map<string, () => string>()

/** The build step puts this around modules that build text while they load. */
export function load(on: boolean): void {
  store.__otdLoading = Math.max(0, (store.__otdLoading ?? 0) + (on ? 1 : -1))
}
export const isLoading = (): boolean => (store.__otdLoading ?? 0) > 0

/** Remembers how to say an English text, and gives the text. */
export function later(english: string, say: () => string): string {
  built.set(english, say)
  return english
}

/** A sentence as a string, with values for its placeholders. */
export function t(message: string, ...args: unknown[]): string {
  if (isLoading()) return args.length ? later(join(parseMessage(message), args), () => t(message, ...args)) : message
  const text = find(message) ?? message
  return args.length ? join(parseMessage(text), args) : text
}

/** A sentence that is added to another one starts with a space; its message does not. */
function trimmed(value: string): string | undefined {
  const own = value.trim()
  if (!own || own === value) return undefined
  const text = find(own)
  return text === null ? undefined : value.replace(own, () => text)
}

/** "Water" is a label and "water" the same word in a sentence: one message is enough for both. */
function otherCase(value: string): string | undefined {
  const first = value.charAt(0)
  const small = first === first.toLowerCase()
  const other = small ? first.toUpperCase() : first.toLowerCase()
  // Short ones are symbols: "m" and "M" are different units.
  if (value.length < 3 || other === first || (!small && value.charAt(1) !== value.charAt(1).toLowerCase())) return undefined
  const text = find(other + value.slice(1))
  store.__otdUnsaid?.delete(other + value.slice(1))
  if (text === null) return undefined
  const { intl } = current()
  // German nouns keep their capital, and a name such as "PDF" stays as it is.
  if (small && (intl.startsWith('de') || text.charAt(1) !== text.charAt(1).toLocaleLowerCase(intl))) return text
  return (small ? text.charAt(0).toLocaleLowerCase(intl) : text.charAt(0).toLocaleUpperCase(intl)) + text.slice(1)
}

/** "12 kg", "5 ft 7 in" or "3 years": the units are messages of their own. */
function amount(value: string): string | undefined {
  if (value.length > 60 || !/^[^\p{L}]*\d[^\p{L}]*\p{L}/u.test(value)) return undefined
  // Numbers with the signs around them, and the words between them.
  const parts = value.split(/([^\p{L}]*\d[^\p{L}]*)/u)
  const said = parts.map((part, i) => (i % 2 || !part ? part : find(part)))
  for (const [i, part] of parts.entries()) if (i % 2 === 0) store.__otdUnsaid?.delete(part)
  return said.includes(null) ? undefined : said.join('')
}

/** Text whose English comes from data: translated when the page has a message for it. */
export function d<T>(value: T): T {
  if (typeof value !== 'string' || !value || isLoading()) return value
  const known = find(value)
  if (known !== null) return known as T
  const text = current() === ENGLISH ? undefined : (built.get(value)?.() ?? trimmed(value) ?? otherCase(value) ?? amount(value))
  if (text === undefined) return value
  store.__otdUnsaid?.delete(value)
  // The browser may get this text from the page and never load the module that built it.
  store.__otdUsed?.set(value, text)
  return text as T
}

/**
 * Locale for numbers and dates: the language of the page. English pages use what the code asked
 * for, else US English, never the browser's own: the HTML from the build must match.
 */
export function l(asked?: string): string {
  return (isLoading() ? '' : current().intl) || asked || 'en-US'
}

/** Reading direction of the page, for components that handle arrow keys and positions. */
export function direction(): 'ltr' | 'rtl' {
  return current().dir ?? 'ltr'
}

/** Address of another page of the site, in the page's language. */
export function h(path: string): string {
  const { prefix } = current()
  if (!prefix || !path.startsWith('/') || /^\/(?:licenses|data|og|fonts|_astro)\/|\.\w{2,11}$/.test(path)) return path
  return path === '/' ? prefix : prefix + path
}
