/**
 * Astro integration: every page also in the languages of src/lib/i18n/locales.ts.
 *
 *  - tool code is rewritten to look up its text (./ast.mjs);
 *  - each page file gets a route per language (/es/merge-pdf);
 *  - the middleware (src/middleware.ts) renders such a route with the messages of its language and
 *    translates the fixed text of the HTML (./html.mjs).
 *
 * The English pages pass through unchanged.
 */
import fs from 'node:fs'
import path from 'node:path'
import { TRANSLATED, isEnglishOnly, splitPath } from '../src/lib/i18n/locales.ts'
import { transform } from './ast.mjs'
import { getAttr, translatePage } from './html.mjs'
import { idOf, loadFixed, loadKeywords, loadMessages, loadSenses } from './store.mjs'
import { SKIP, readStrings } from './strings.mjs'

const ORIGIN = 'https://onthisdevice.com'
/** Pages that are the same in every language. */
const SHARED = new Set(['robots.txt.ts', 'llms.txt.ts', 'search-vectors.bin.ts'])

/** Page files under src/pages: [file, route pattern]. */
export function pageRoutes(root) {
  const out = []
  const walk = (dir, prefix) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${dir}/${e.name}`, `${prefix}/${e.name}`)
      else if (/\.(?:astro|ts)$/.test(e.name) && !SHARED.has(e.name)) {
        const name = e.name.replace(/\.(?:astro|ts)$/, '')
        out.push([`${dir}/${e.name}`, name === 'index' ? prefix || '/' : `${prefix}/${name}`])
      }
    }
  }
  walk('src/pages', '')
  return out
}

export default function i18n() {
  let root = process.cwd()
  let strings = null
  let routes = []
  const books = new Map()
  /** Texts without a translation, per language, for the report at the end of a build. */
  const missing = new Map()

  /** Everything needed to print pages in one language. */
  function book(locale) {
    const known = books.get(locale.code)
    if (known) return known
    const messages = loadMessages(locale.code, root)
    const fixed = loadFixed(locale.code, root)
    const say = (text) => (Object.hasOwn(fixed, text) ? fixed[text] : messages[idOf(text)])
    const tools = {}
    for (const text of strings.all().keys()) {
      const t = say(text)
      if (t !== undefined && t !== text) tools[text] = t
    }
    const b = { say, tools, senses: loadSenses(locale.code, root), keywords: loadKeywords(locale.code, root), page: { prefix: `/${locale.code}`, intl: locale.intl, dir: locale.dir, messages: tools } }
    books.set(locale.code, b)
    return b
  }

  function entryOf(pathname) {
    const exact = routes.find(([, pattern]) => pattern === pathname)
    if (exact) return exact[0]
    const parent = pathname.slice(0, pathname.lastIndexOf('/'))
    return routes.find(([, pattern]) => pattern.startsWith(`${parent}/[`) && pattern.lastIndexOf('/') === parent.length)?.[0] ?? ''
  }

  /** The book for one tool, with the words that mean something else there (i18n/senses.json). */
  function forTool(b, slug) {
    const own = b.senses[slug]
    if (!own) return b
    const tools = { ...b.tools, ...own }
    return { ...b, tools, say: (text) => (Object.hasOwn(own, text) ? own[text] : b.say(text)), page: { ...b.page, messages: tools } }
  }

  function searchIndex(json, b) {
    const index = JSON.parse(json)
    const say = (text) => (text && b.say(text)) ?? text
    index.c = index.c.map(([id, title, slug, tagline]) => [id, say(title), slug, say(tagline)])
    // The English name and words stay searchable: people mix languages, above all for formats.
    index.t = index.t.map(([slug, title, cat, words, ...rest]) => [slug, say(title), cat, [...(b.keywords[slug] ?? []), title, words].filter(Boolean).join('|'), ...rest])
    return JSON.stringify(index)
  }

  /** Renders one request; see src/middleware.ts. */
  async function handle(context, next) {
    const { locale, path: english } = splitPath(context.url.pathname.replace(/(?<=.)\/$/, ''))
    if (locale.code === 'en') {
      globalThis.__otdMessages = undefined
      globalThis.__otdLoading = 0
      return next()
    }
    const slug = english.slice(1)
    const b = forTool(book(locale), slug)
    globalThis.__otdMessages = b.page
    globalThis.__otdLoading = 0
    globalThis.__otdSay = b.say
    const shown = (globalThis.__otdUsed = new Map())
    try {
      const response = await next()
      const type = response.headers.get('content-type') ?? ''
      const body = await response.text()
      const headers = new Headers(response.headers)
      headers.delete('content-length')
      const answer = (text) => new Response(text, { status: response.status, headers })
      if (english === '/search-index.json') return answer(searchIndex(body, b))
      if (!type.includes('text/html')) return answer(body)
      const note = (m) => {
        if (!missing.has(locale.code)) missing.set(locale.code, new Set())
        missing.get(locale.code).add(m)
      }
      let html = translatePage(body, locale, b.say, { missing: note, origin: ORIGIN })
      if (html.includes('</head>')) {
        const islands = [...body.matchAll(/<astro-island\b(?:"[^"]*"|[^">])*>/g)].map((m) => /"name":"(\w+)"/.exec(getAttr(m[0], 'opts') ?? '')?.[1]).filter(Boolean)
        const messages = {}
        // A word that stays the same ("bar") goes along too: without it, the page would look for
        // its other forms ("Bar"), and a unit would be missing from an amount.
        for (const [text, t] of shown) if (t !== text || text.length <= 60) messages[text] = t
        for (const text of strings.forPage(entryOf(english), islands, slug)) {
          const t = b.say(text)
          if (t === undefined) note(text)
          else if (t !== text || text.length <= 12) messages[text] = t
        }
        const block = JSON.stringify({ ...b.page, messages }).replace(/</g, '\\u003c')
        html = html.replace('</head>', () => `<script type="application/json" id="otd-messages">${block}</script></head>`)
      }
      return answer(html)
    } finally {
      globalThis.__otdUsed = undefined
      globalThis.__otdSay = undefined
      globalThis.__otdMessages = undefined
    }
  }

  // The dev server reads the translations once: watching them would restart it at each save.
  const refresh = (strict) => {
    strings = readStrings(root, { strict })
    books.clear()
  }

  return {
    name: 'otd-i18n',
    hooks: {
      'astro:config:setup': ({ command, config, injectRoute, addMiddleware, updateConfig }) => {
        root = path.resolve(new URL(config.root).pathname)
        refresh(command === 'build')
        routes = pageRoutes(root)
        globalThis.__otdI18n = { handle }
        addMiddleware({ order: 'pre', entrypoint: new URL('../src/i18n-middleware.ts', import.meta.url) })
        for (const locale of TRANSLATED) {
          const file = path.join(root, 'i18n/messages', `${locale.code}.json`)
          if (!fs.existsSync(file)) continue
          for (const [entry, pattern] of routes) if (!isEnglishOnly(pattern)) injectRoute({ pattern: pattern === '/' ? `/${locale.code}` : `/${locale.code}${pattern}`, entrypoint: path.join(root, entry), prerender: true })
        }
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'otd-i18n-text',
                enforce: 'pre',
                transform(code, id) {
                  const file = path.relative(root, id.split('?')[0]).split(path.sep).join('/')
                  if (!/^src\/.*\.tsx?$/.test(file) || SKIP.test(file) || id.includes('?raw') || id.includes('?url')) return null
                  const r = transform(file, code)
                  return r.changed ? { code: r.code, map: r.map } : null
                },
              },
            ],
          },
        })
      },
      'astro:build:done': ({ dir, logger }) => {
        // The host serves the nearest 404.html: /es/404.html for a wrong address under /es/.
        for (const { code } of TRANSLATED) {
          const from = new URL(`${code}/404/index.html`, dir)
          if (!fs.existsSync(from)) continue
          fs.renameSync(from, new URL(`${code}/404.html`, dir))
          fs.rmdirSync(new URL(`${code}/404`, dir))
        }
        const list = path.join(root, 'node_modules/.cache/i18n-missing.json')
        fs.mkdirSync(path.dirname(list), { recursive: true })
        fs.writeFileSync(list, JSON.stringify(Object.fromEntries([...missing].map(([code, texts]) => [code, [...texts]])), null, 1))
        for (const [code, texts] of missing) logger.warn(`${code}: ${texts.size} texts have no translation, for example ${JSON.stringify([...texts].slice(0, 3))}. All: ${path.relative(root, list)}`)
      },
    },
  }
}
