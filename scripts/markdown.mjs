/**
 * Markdown copies of the built pages, for assistants and coding agents: the content of <main>
 * without navigation, controls and styling, in each language. src/worker/markdown.ts serves them
 * at the page address plus ".md". Runs in scripts/postbuild.mjs, so no page is left out.
 */
import fs from 'node:fs'
import path from 'node:path'
import { decode as decodeBasic, getAttr, parse } from '../i18n/html.mjs'
import { LOCALES, splitPath } from '../src/lib/i18n/locales.ts'
import { namesPath, shardPath, wordsPath } from '../src/worker/pack.ts'
import { directoryOf } from '../src/worker/similar.ts'

const ORIGIN = 'https://onthisdevice.com'

/** Entities that the page files use besides the five of XML, which i18n/html.mjs decodes. */
const NAMED = { deg: '°', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', times: '×', divide: '÷', rarr: '→', asymp: '≈', sup2: '²', sup3: '³', frac14: '¼', frac12: '½', frac34: '¾', plusmn: '±', minus: '−', middot: '·', pi: 'π', hellip: '…', le: '≤', ge: '≥', ne: '≠', micro: 'µ', copy: '©' }
const decode = (s) => decodeBasic(s.replace(/&(\w+);/g, (all, name) => NAMED[name] ?? all))

const DROP = new Set(['script', 'style', 'svg', 'template', 'button', 'input', 'select', 'textarea', 'label', 'nav', 'noscript', 'canvas', 'video', 'audio', 'img', 'form'])
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr'])

const attr = (node, name) => (node.open ? getAttr(node.open, name) : null)
const has = (node, name) => new RegExp(`\\s${name}(?:[\\s=/>])`).test(node.open ?? '')
const classes = (node) => ` ${attr(node, 'class') ?? ''} `
const dropped = (node) => DROP.has(node.tag) || attr(node, 'aria-hidden') === 'true' || has(node, 'hidden') || has(node, 'data-share') || classes(node).includes(' sr-only ')
const isCard = (node) => node.tag === 'a' && (classes(node).includes(' row-link ') || has(node, 'data-vt-tool'))
const isInline = (node) => node.text !== undefined || node.raw !== undefined || (INLINE.has(node.tag) && !isCard(node) && node.children.every((c) => isInline(c) || dropped(c)))

const squash = (s) => s.replace(/[\s\u00a0]+/g, ' ')
const absolute = (href) => (href.startsWith('/') ? ORIGIN + href : href)

function* all(node, test) {
  if (test(node)) yield node
  for (const c of node.children ?? []) yield* all(c, test)
}

/** Every text of a node, also of blocks inside it. */
const plain = (node) => (node.text !== undefined ? decode(node.text) : node.raw !== undefined || dropped(node) ? '' : node.children.map(plain).join(INLINE.has(node.tag) ? '' : ' '))

function inline(node) {
  if (node.text !== undefined) return squash(decode(node.text))
  if (node.raw !== undefined || dropped(node)) return ''
  const inner = node.children.map(inline).join('')
  const text = inner.trim()
  if (node.tag === 'br') return '\n'
  if (!text) return inner
  const wrap = (a, b = a) => inner.replace(text, () => a + text + b)
  if (node.tag === 'a') {
    const href = attr(node, 'href')
    return href && !href.startsWith('#') ? wrap('[', `](${absolute(href)})`) : inner
  }
  if (['code', 'kbd', 'samp'].includes(node.tag)) return wrap('`')
  if (node.tag === 'strong' || node.tag === 'b') return wrap('**')
  if (node.tag === 'sup') return `^${text}`
  if (node.tag === 'sub') return `_${text}`
  return inner
}

/** A row that links to a page: its first text is the name, the rest describes it. */
function card(node) {
  const texts = []
  const leaf = (n) => {
    if (dropped(n) || n.raw !== undefined) return
    if (n.text !== undefined || n.children.every((c) => c.text !== undefined || c.raw !== undefined)) {
      const t = squash(plain(n)).trim()
      if (t) texts.push(t)
    } else n.children.forEach(leaf)
  }
  leaf(node)
  const [name = '', ...rest] = texts
  return `- [${name}](${absolute(attr(node, 'href') ?? '')})${rest.length ? `: ${rest.join('. ')}` : ''}`
}

/** Texts of a cell that stand in their own elements get a space between them. */
const cell = (node) => squash(node.children.some((c) => c.text?.trim()) ? inline({ ...node, tag: 'span' }) : node.children.map((c) => (isInline(c) ? inline(c) : plain(c))).join(' ')).trim()

function table(node) {
  const rows = [...all(node, (n) => n.tag === 'tr')].map((tr) => tr.children.filter((c) => c.tag === 'th' || c.tag === 'td').map((c) => cell(c).replace(/\|/g, '\\|')))
  const width = Math.max(0, ...rows.map((r) => r.length))
  if (rows.length < 2 || !width) return []
  const line = (r) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`
  return [[line(rows[0]), `|${' --- |'.repeat(width)}`, ...rows.slice(1).map(line)].join('\n')]
}

function list(node) {
  const items = node.children.filter((c) => c.tag === 'li' && !dropped(c))
  return items
    .map((li, i) => {
      const own = blocks(li)
      if (!own.length) return ''
      if (own.length === 1 && own[0].startsWith('- ')) return own[0]
      const mark = node.tag === 'ol' ? `${i + 1}. ` : '- '
      return mark + own.join('\n').replace(/\n/g, `\n${' '.repeat(mark.length)}`)
    })
    .filter(Boolean)
    .join('\n')
}

/** From a tool itself: its table when the page has the data in it, and what files it takes. */
function island(node) {
  const out = []
  for (const zone of all(node, (n) => has(n, 'data-dropzone'))) {
    // The hint has full sentences ("PDF, up to 500 MB each."); the prompt and the button do not.
    const texts = [...new Set([...all(zone, (n) => n.tag === 'span' && !dropped(n) && n.children.some((c) => c.text?.trim()))].map((n) => squash(plain(n)).trim()))]
    const hint = texts.filter((t, i) => /[.。।]$/.test(t) && !texts.some((other, j) => j !== i && other.includes(t)))
    // The page shows them as separate lines, so the second one starts in lower case.
    if (hint.length) out.push(hint.join(' ').replace(/(^|\. )(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase()))
  }
  // A short table shows the example that the tool starts with.
  for (const t of all(node, (n) => n.tag === 'table')) if ([...all(t, (n) => n.tag === 'tr')].length > 40) out.push(...table(t))
  return out
}

/** @returns {string[]} the paragraphs, headings, lists and tables of a node */
function blocks(node) {
  if (node.text !== undefined || node.raw !== undefined || isInline(node)) {
    const text = dropped(node) ? '' : inline(node).trim()
    return text ? [text] : []
  }
  if (dropped(node)) return []
  if (node.tag === 'astro-island') return island(node)
  if (/^h[1-6]$/.test(node.tag)) {
    // The page title is a name in lists too. Other headings can link to the page that they name.
    const text = squash(node.tag === 'h1' ? plain(node) : inline({ ...node, tag: 'span' })).trim()
    return text ? [`${'#'.repeat(Number(node.tag[1]))} ${text}`] : []
  }
  if (node.tag === 'pre') return [`\`\`\`\n${decode(node.children.map(function text(n) { return n.text ?? (n.children ?? []).map(text).join('') }).join('')).trim()}\n\`\`\``]
  if (node.tag === 'table') return table(node)
  if (node.tag === 'ul' || node.tag === 'ol') return [list(node)].filter(Boolean)
  if (node.tag === 'details') {
    const summary = node.children.find((c) => c.tag === 'summary')
    return [`### ${squash(summary ? plain(summary) : '').trim()}`, ...node.children.filter((c) => c !== summary).flatMap(blocks)]
  }
  if (node.tag === 'dl') {
    const terms = [...all(node, (n) => n.tag === 'dt')]
    const values = [...all(node, (n) => n.tag === 'dd')]
    return [terms.map((t, i) => `- ${squash(plain(t)).trim()}: ${values[i] ? squash(inline({ ...values[i], tag: 'span' })).trim() : ''}`).join('\n')]
  }
  if (isCard(node)) return [card(node)]
  const out = []
  let run = []
  const flush = () => {
    const text = run.map(inline).join('').trim()
    if (text) out.push(text)
    run = []
  }
  for (const c of node.children) {
    if (isInline(c)) run.push(c)
    else {
      flush()
      out.push(...blocks(c))
    }
  }
  flush()
  return out
}

/** Rows of links come as separate blocks: they are one list. */
const join = (parts) => parts.map((p, i) => (i && p.startsWith('- ') && parts[i - 1].startsWith('- ') ? '\n' : i ? '\n\n' : '') + p).join('')

const meta = (html, name) => decode(new RegExp(`<meta name="${name}" content="([^"]*)"`).exec(html)?.[1] ?? '')

/** The markdown of a built page, or null for a page that search engines may not list. */
export function markdownOf(html, page) {
  const start = html.indexOf('<main')
  if (start < 0 || /<meta name="robots" content="noindex/.test(html)) return null
  const main = html.slice(start, html.indexOf('</main>', start) + 7)
  const parts = blocks(parse(main))
  // A heading above a control, such as the last search field, has nothing under it here.
  while (/^##+ [^\n]*$/.test(parts.at(-1) ?? '')) parts.pop()
  const h1 = parts.findIndex((p) => p.startsWith('# '))
  const body = page.endsWith('/all-tools') ? shortList(parts.slice(h1 + 1)) : parts.slice(h1 + 1)
  // The heading of the home page changes while it plays, so the page title names it.
  const title = h1 < 0 || /<h1[^>]*aria-label=/.test(main) ? decode(/<title>([^<]*)/.exec(html)?.[1] ?? '') : parts[h1].slice(2)
  const text = (list) => `${join([`# ${title}`, ORIGIN + page, ...list])}\n`
  const full = text(body)
  return { title, line: meta(html, 'description'), text: full.length > LIMIT ? text(firstSentences(body)) : full }
}

/** Longer pages do not fit in one read of many assistants. */
const LIMIT = 50_000

/** A long list of tools keeps one sentence for each. */
const firstSentences = (parts) => parts.map((p) => p.replace(/^(- \[.*?\]\(\S*?\): .*?[.。।])(?:\s.*|(?<=。).*)$/gm, '$1'))

/** The list of all tools without the descriptions, which the category pages have. */
const shortList = (parts) => parts.map((p) => p.replace(/^- \[(.*?)\]\(https:\/\/onthisdevice\.com(.*?)\).*$/gm, '- $1: $2'))

/** Pages of a build: [path, file]. */
function* builtPages(dist) {
  const walk = function* (dir, prefix) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) yield* walk(path.join(dir, e.name), `${prefix}/${e.name}`)
      else if (e.name === 'index.html') yield [prefix || '/', path.join(dir, e.name)]
    }
  }
  yield* walk(dist, '')
}

/** The search words of each tool, by slug, in one language. */
function namesOfTools(dist, code) {
  const file = path.join(dist, code === 'en' ? '' : code, 'search-index.json')
  const { t } = JSON.parse(fs.readFileSync(file, 'utf8'))
  return new Map(t.map(([slug, title, , words]) => [slug, [title, ...words.split('|')]]))
}

/** Writes the packs into dist/_md. */
export function packMarkdown(dist) {
  const shards = new Map()
  const pages = new Map(LOCALES.map((l) => [l.code, []]))
  for (const [page, file] of builtPages(dist)) {
    const made = markdownOf(fs.readFileSync(file, 'utf8'), page)
    if (!made) continue
    const at = shardPath(page)
    if (!shards.has(at)) shards.set(at, {})
    shards.get(at)[page] = made.text
    pages.get(splitPath(page).locale.code).push([page, made.title, made.line])
  }
  const files = new Map([...shards])
  for (const [code, list] of pages) {
    if (!list.length) continue
    const names = namesOfTools(dist, code)
    const directory = directoryOf(list.map((page) => ({ page, names: names.get(splitPath(page[0]).path.slice(1)) ?? [] })))
    for (const [key, page] of Object.entries(directory.names)) {
      const at = namesPath(code, key)
      if (!files.has(at)) files.set(at, {})
      files.get(at)[key] = page
    }
    files.set(wordsPath(code), directory.words)
  }
  for (const [at, data] of files) {
    fs.mkdirSync(path.join(dist, path.dirname(at)), { recursive: true })
    fs.writeFileSync(path.join(dist, at), JSON.stringify(data))
  }
  return { pages: [...pages.values()].flat().length, files: files.size }
}
