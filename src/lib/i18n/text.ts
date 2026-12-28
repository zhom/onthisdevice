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
/** `__otdUsed`, build only: the messages a page has shown, so the page brings all of them. */
const store = globalThis as typeof globalThis & { __otdMessages?: PageMessages; __otdUsed?: Set<string> }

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
  if (!Object.hasOwn(messages, key)) return null
  store.__otdUsed?.add(key)
  return messages[key]
}

function join(tokens: Token[], args: readonly unknown[]): string {
  return tokens.map((k) => (typeof k === 'string' ? k : k.inner ? join(k.inner, args) : String(d(args[k.index]) ?? ''))).join('')
}

/**
 * Text that is built while a module loads: the build loads a module once for all languages. It
 * stays English, and `d` finds its message and values here when it is shown.
 */
const built = new Map<string, () => string>()
let loading = 0

/** The build step puts this around modules that build text while they load. */
export function load(on: boolean): void {
  loading = Math.max(0, loading + (on ? 1 : -1))
}
export const isLoading = (): boolean => loading > 0

/** Remembers how to say an English text, and gives the text. */
export function later(english: string, say: () => string): string {
  built.set(english, say)
  return english
}

/** A sentence as a string, with values for its placeholders. */
export function t(message: string, ...args: unknown[]): string {
  if (loading) return args.length ? later(join(parseMessage(message), args), () => t(message, ...args)) : message
  const text = find(message) ?? message
  return args.length ? join(parseMessage(text), args) : text
}

/** Text whose English comes from data: translated when the page has a message for it. */
export function d<T>(value: T): T {
  if (loading || typeof value !== 'string' || !value) return value
  return (find(value) ?? (current() === ENGLISH ? null : built.get(value)?.()) ?? value) as T
}

/**
 * Locale for numbers and dates: the language of the page. English pages use what the code asked
 * for, else US English, never the browser's own: the HTML from the build must match.
 */
export function l(asked?: string): string {
  return (loading ? '' : current().intl) || asked || 'en-US'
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
