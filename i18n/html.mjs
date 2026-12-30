/**
 * Translates the fixed text of a built page: everything outside the interactive tools, which
 * translate themselves (./ast.mjs). Works on the HTML that Astro renders, so the pages, the tool
 * registry and the layouts stay plain English source.
 *
 * A message is a run of inline content with text of its own: `Merge <0>two</0> files`. The same
 * walk collects messages from the English pages (`collect`) and writes them in a language
 * (`translatePage`).
 */
import { inLocale, splitPath } from '../src/lib/i18n/locales.ts'
import { isProse } from './ast.mjs'
import { parseMessage } from '../src/lib/i18n/messages.ts'

const LETTER = /\p{L}/u
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const RAW = new Set(['script', 'style'])
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'img', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'svg', 'time', 'u', 'var', 'wbr'])
/** Stay whole inside a sentence. */
const WHOLE = new Set(['br', 'code', 'img', 'kbd', 'samp', 'svg', 'var', 'wbr'])
/** Never searched for text. */
const SKIP = new Set(['astro-island', 'code', 'kbd', 'pre', 'samp', 'script', 'style', 'svg', 'template', 'textarea', 'var'])
const TEXT_ATTRS = ['title', 'alt', 'aria-label', 'placeholder', 'data-title', 'data-text']
const URL_ATTRS = ['data-url', 'data-menus', 'data-index']
const META = new Set(['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt'])
const JSON_TEXT = new Set(['name', 'description', 'text', 'headline', 'applicationSubCategory'])
const JSON_URL = new Set(['url', 'item', '@id', 'urlTemplate'])

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }
export const decode = (s) =>
  s.includes('&') ? s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, d, x, n) => (d ? String.fromCodePoint(Number(d)) : x ? String.fromCodePoint(parseInt(x, 16)) : (NAMED[n] ?? all))) : s
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const squash = (s) => s.replace(/[ \t\r\n\f]+/g, ' ')

/* ── a small tree of the page ─────────────────────────────────────────── */

/** @typedef {{ tag: string, open: string, children: any[], close: string } | { text: string } | { raw: string }} Node */

export function parse(html) {
  const root = { tag: '', open: '', children: [], close: '' }
  const stack = [root]
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi
  let at = 0
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const top = stack[stack.length - 1]
    if (m.index > at) top.children.push({ text: html.slice(at, m.index) })
    at = re.lastIndex
    if (m[1]) {
      const tag = m[1].toLowerCase()
      let i = stack.length - 1
      while (i > 0 && stack[i].tag !== tag) i--
      if (i > 0) {
        stack[i].close = m[0]
        stack.length = i
      } else top.children.push({ raw: m[0] })
    } else if (m[2]) {
      const tag = m[2].toLowerCase()
      const node = { tag, open: m[0], children: [], close: '' }
      top.children.push(node)
      if (VOID.has(tag) || m[3].endsWith('/')) continue
      if (RAW.has(tag)) {
        const end = html.toLowerCase().indexOf(`</${tag}`, at)
        const stop = html.indexOf('>', end) + 1
        node.children.push({ raw: html.slice(at, end) })
        node.close = html.slice(end, stop)
        at = re.lastIndex = stop
      } else stack.push(node)
    } else top.children.push({ raw: m[0] })
  }
  if (at < html.length) stack[stack.length - 1].children.push({ text: html.slice(at) })
  return root
}

const print = (n) => (n.text !== undefined ? n.text : n.raw !== undefined ? n.raw : n.open + n.children.map(print).join('') + n.close)

const patterns = new Map()
const attrPattern = (name) => patterns.get(name) ?? patterns.set(name, new RegExp(`(\\s${name}=)(?:"([^"]*)"|'([^']*)')`)).get(name)

export function getAttr(open, name) {
  if (!open.includes(name)) return null
  const m = attrPattern(name).exec(open)
  return m ? decode(m[2] ?? m[3]) : null
}
const setAttr = (open, name, value) => open.replace(attrPattern(name), (_, head) => `${head}"${escapeAttr(value)}"`)

const isBox = (open) => /\sclass="(?:[^"]*\s)?(?:block|flex|inline-flex|grid|absolute|sr-only)(?:\s[^"]*)?"/.test(open)
const isInline = (n) => n.text !== undefined || (n.raw !== undefined && n.raw.startsWith('<!--')) || (INLINE.has(n.tag) && !isBox(n.open) && n.children.every(isInline)) || n.tag === 'svg'
const verbatim = (n) => n.tag !== undefined && /\stranslate="no"/.test(n.open)
const hasLetters = (n) => (n.text !== undefined ? LETTER.test(decode(n.text)) : n.children !== undefined && !SKIP.has(n.tag) && !verbatim(n) && n.children.some(hasLetters))

/**
 * Walks the page. `say(message)` returns the text to print for a message.
 * @param {(message: string) => string} say
 */
function walk(node, say) {
  if (node.children === undefined || SKIP.has(node.tag) || verbatim(node)) return
  const kids = node.children
  let run = []
  const flush = (end) => {
    if (run.length) sentence(kids, end - run.length, run, say)
    run = []
  }
  for (let i = 0; i < kids.length; i++) {
    if (isInline(kids[i])) run.push(kids[i])
    else {
      const before = kids.length
      flush(i)
      i += kids.length - before
      walk(kids[i], say)
    }
  }
  flush(kids.length)
}

function sentence(kids, start, run, say) {
  // Text only inside separate elements (a title and a count side by side): each is its own message.
  if (!run.some((n) => n.text !== undefined && LETTER.test(decode(n.text)))) {
    for (const n of run) walk(n, say)
    return
  }
  // Icons and spaces around the sentence stay where they are.
  let a = 0
  let b = run.length
  const plain = (n) => (n.text !== undefined ? !n.text.trim() : !hasLetters(n) && !(n.tag === 'code' || n.tag === 'kbd'))
  while (a < b && plain(run[a])) a++
  while (b > a && plain(run[b - 1])) b--
  const nodes = []
  const write = (list) =>
    list
      .map((n) => {
        if (n.text !== undefined) return squash(decode(n.text))
        if (n.raw !== undefined) return ''
        const i = nodes.push(n) - 1
        return WHOLE.has(n.tag) || verbatim(n) || !n.children.length ? `{${i}}` : `<${i}>${write(n.children)}</${i}>`
      })
      .join('')
  const full = write(run.slice(a, b))
  const message = full.trim()
  const text = say(message)
  if (text === message) return
  // The elements stay part of the tree: their links and attributes are still to be translated.
  const build = (tokens) =>
    tokens.map((t) => {
      if (typeof t === 'string') return { text: escapeText(t) }
      const n = nodes[t.index]
      return t.inner ? { ...n, children: build(t.inner) } : n
    })
  const space = (yes) => (yes ? [{ text: ' ' }] : [])
  kids.splice(start + a, b - a, ...space(/^\s/.test(full)), ...build(parseMessage(text)), ...space(/\s$/.test(full)))
}

function attributes(node, say) {
  if (node.children === undefined || node.tag === 'astro-island') return
  if (node.open && !verbatim(node)) {
    if (node.tag === 'meta') {
      const name = getAttr(node.open, 'name') ?? getAttr(node.open, 'property')
      if (META.has(name)) node.open = setAttr(node.open, 'content', say(squash(getAttr(node.open, 'content')).trim()))
    } else
      for (const name of TEXT_ATTRS) {
        if (!node.open.includes(name)) continue
        const value = getAttr(node.open, name)
        if (value && LETTER.test(value)) node.open = setAttr(node.open, name, say(squash(value).trim()))
      }
  }
  for (const c of node.children) attributes(c, say)
}

/** Text in the structured data. */
function structured(json, onText, onUrl, onLanguage) {
  const data = JSON.parse(json)
  const visit = (v) => {
    if (Array.isArray(v)) v.forEach(visit)
    else if (v && typeof v === 'object')
      for (const k of Object.keys(v)) {
        if (typeof v[k] !== 'string') visit(v[k])
        else if (JSON_TEXT.has(k) && LETTER.test(v[k])) v[k] = onText(squash(v[k]).trim())
        else if (JSON_URL.has(k)) v[k] = onUrl(v[k])
        else if (k === 'inLanguage') v[k] = onLanguage
      }
  }
  visit(data)
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

const everyScript = (node, fn) => {
  if (node.tag === 'script') fn(node)
  else for (const c of node.children ?? []) everyScript(c, fn)
}

/**
 * The number of tools is in many sentences and changes with each new tool. Messages hold a fixed
 * number in its place, and the page puts the real one back in the style of its language.
 */
const STAND_IN = '1,234'
const toolCount = (html) => /aria-label="Search ([\d,]+) tools"/.exec(html)?.[1] ?? null

/** Texts that a page hands to a tool, such as a hint: strings in the island's own props. */
function handedOver(node, say) {
  if (node.tag === 'astro-island') {
    const visit = (v) => {
      if (typeof v === 'string') {
        if (isProse(v)) say(v)
      } else if (v && typeof v === 'object') Object.values(v).forEach(visit)
    }
    visit(JSON.parse(getAttr(node.open, 'props') ?? '{}'))
  }
  for (const c of node.children ?? []) handedOver(c, say)
}

/** Messages of an English page. */
export function collect(html) {
  const found = new Set()
  const count = toolCount(html)
  const say = (text) => {
    const m = count ? text.replaceAll(count, STAND_IN) : text
    if (LETTER.test(m.replace(/\{\d+\}|<\/?\d+>/g, ''))) found.add(m)
    return text
  }
  const tree = parse(html)
  walk(tree, say)
  attributes(tree, say)
  handedOver(tree, say)
  everyScript(tree, (s) => {
    if (s.open.includes('application/ld+json')) structured(s.children[0].raw, say, (u) => u, 'en')
  })
  return [...found]
}

/* ── links ────────────────────────────────────────────────────────────── */

/** The search index and the markdown copies are files, but each language has its own. */
/** Encoded addresses in share links. */
const share = (href, from, to) => (/^(?:https:\/\/|mailto:)/.test(href) && from ? href.replaceAll(encodeURIComponent(from), encodeURIComponent(to)) : href)
const FILE = /^\/(?:_astro|data|ffmpeg|fonts|icons|licenses|models|ocr|og|ort)\/|^(?!\/search-index\.json$|.*\.md$).*\.\w{2,11}$/

/** An address of this site in another language; files are the same for all. */
export function localUrl(url, locale, origin) {
  const own = url.startsWith(origin) ? origin : ''
  const rest = url.slice(own.length)
  if (own ? rest && !/^[/?#]/.test(rest) : !rest.startsWith('/') || rest.startsWith('//')) return url
  const [, path, query] = /^([^?#]*)(.*)$/.exec(rest)
  if (own && (path === '/' || path === '') && query.startsWith('#')) return url // ids of the site as a whole
  if (FILE.test(path) || splitPath(path).locale.code !== 'en') return url
  return own + inLocale(path || '/', locale) + query
}

const BRAND = ' | onthisdevice'
/** A search result shows about 60 characters of a title, and the site name on its own. */
export const fitTitle = (title) => (title.length > 60 && title.endsWith(BRAND) ? title.slice(0, -BRAND.length) : title)

function titles(node) {
  if (node.tag === 'title') for (const c of node.children) if (c.text) c.text = fitTitle(c.text)
  if (node.tag === 'meta' && /"(?:og|twitter):title"/.test(node.open)) node.open = setAttr(node.open, 'content', fitTitle(getAttr(node.open, 'content')))
  if (node.tag !== 'body') for (const c of node.children ?? []) titles(c)
}

/**
 * The page in another language.
 * @param {string} html an English page whose tools already speak `locale`
 * @param {(message: string) => string | undefined} message
 * @param {{ missing?: (message: string) => void, origin: string, keep?: Set<string> }} options
 */
export function translatePage(html, locale, message, { missing, origin }) {
  const count = toolCount(html)
  const number = count && Number(count.replace(/,/g, '')).toLocaleString(locale.intl)
  const say = (text) => {
    const m = count ? text.replaceAll(count, STAND_IN) : text
    const t = m === text ? message(m) : message(m)?.replace(/1[.,\s\u00a0\u202f]?234/, number)
    if (t === undefined && LETTER.test(m.replace(/\{\d+\}|<\/?\d+>/g, ''))) missing?.(m)
    return t ?? text
  }
  const tree = parse(html)
  walk(tree, say)
  attributes(tree, say)
  titles(tree)
  const own = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? ''
  const links = (node) => {
    if (node.children === undefined) return
    if (node.tag === 'html') node.open = setAttr(node.open, 'lang', locale.tag).replace(/>$/, ` dir="${locale.dir}">`)
    else if (node.tag === 'a' && !/\shreflang=/.test(node.open)) {
      const href = getAttr(node.open, 'href')
      if (href) node.open = setAttr(node.open, 'href', share(localUrl(href, locale, origin), own, localUrl(own, locale, origin)))
    } else if (node.tag === 'link' && /\s(?:rel="canonical"|type="text\/markdown")/.test(node.open)) node.open = setAttr(node.open, 'href', localUrl(getAttr(node.open, 'href'), locale, origin))
    else if (node.tag === 'meta' && /\sproperty="og:url"/.test(node.open)) node.open = setAttr(node.open, 'content', localUrl(getAttr(node.open, 'content'), locale, origin))
    else if (node.tag === 'meta' && /\sproperty="og:locale"/.test(node.open)) node.open = setAttr(node.open, 'content', locale.og)
    else if (node.tag === 'astro-island') return
    for (const name of URL_ATTRS) if (node.open?.includes(name)) node.open = setAttr(node.open, name, localUrl(getAttr(node.open, name), locale, origin))
    for (const c of node.children) links(c)
  }
  links(tree)
  everyScript(tree, (s) => {
    if (s.open.includes('application/ld+json')) s.children[0].raw = structured(s.children[0].raw, say, (u) => localUrl(u, locale, origin), locale.tag)
  })
  return print(tree)
}
