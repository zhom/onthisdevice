/**
 * The messages of the page, without React. Translated code calls these through ./runtime.ts;
 * the scripts of the layout import `t` and `h` from here by hand.
 *
 * The messages come with the page: in the build through `setPageMessages`, in the browser from a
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
const store = globalThis as typeof globalThis & { __otdMessages?: PageMessages }

function current(): PageMessages {
  if (store.__otdMessages) return store.__otdMessages
  if (typeof document === 'undefined') return ENGLISH
  const block = document.getElementById(MESSAGES_ID)?.textContent
  store.__otdMessages = block ? (JSON.parse(block) as PageMessages) : ENGLISH
  return store.__otdMessages
}

/** Build only: pages are rendered one at a time, each with its own messages. */
export function setPageMessages(page: PageMessages | null): void {
  store.__otdMessages = page ?? ENGLISH
}

/** The message for an English text, or null when the page has none. */
export function find(key: string): string | null {
  const { messages } = current()
  return Object.hasOwn(messages, key) ? messages[key] : null
}

function join(tokens: Token[], args: readonly unknown[]): string {
  return tokens.map((k) => (typeof k === 'string' ? k : k.inner ? join(k.inner, args) : String(d(args[k.index]) ?? ''))).join('')
}

/** A sentence as a string, with values for its placeholders. */
export function t(message: string, ...args: unknown[]): string {
  const text = find(message) ?? message
  return args.length ? join(parseMessage(text), args) : text
}

/** Text whose English comes from data: translated when the page has a message for it. */
export function d<T>(value: T): T {
  return typeof value === 'string' && value ? ((find(value) ?? value) as T) : value
}

/** Locale for numbers and dates: the page's language, or what the code asked for on English pages. */
export function l(asked?: string): string | undefined {
  return current().intl || asked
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
