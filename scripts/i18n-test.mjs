#!/usr/bin/env node
/**
 * Tests of the translation step (i18n/, src/lib/i18n): the rewrite of tool code, the walk over
 * page HTML, addresses, placeholders and the stored messages.
 */
import './search-test/loader.mjs'
import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { transformWithOxc } from 'vite'
import { isProse, transform } from '../i18n/ast.mjs'
import { collect, fitTitle, localUrl, translatePage } from '../i18n/html.mjs'
import { loadMessages, loadSenses } from '../i18n/store.mjs'
import { readStrings } from '../i18n/strings.mjs'
import { TRANSLATED, inLocale, splitPath, switchTo } from '../src/lib/i18n/locales.ts'
import { parseMessage, pluralKey } from '../src/lib/i18n/messages.ts'
import { fault } from './i18n/check.mjs'

const runtime = await import('../src/lib/i18n/runtime.ts')
const { countOf } = await import('../src/lib/i18n/count.ts')
let passed = 0
const failed = []
const eq = (name, got, want) => {
  const a = JSON.stringify(got)
  const b = JSON.stringify(want)
  if (a === b) passed++
  else failed.push(`${name}\n     got  ${a}\n     want ${b}`)
}
const es = TRANSLATED.find((l) => l.code === 'es')
const ar = TRANSLATED.find((l) => l.code === 'ar')
const ru = TRANSLATED.find((l) => l.code === 'ru')
const speak = (messages, locale = es) => {
  globalThis.__otdMessages = messages ? { prefix: `/${locale.code}`, intl: locale.intl, dir: locale.dir, messages } : undefined
}

/* ── tool code ── */
const texts = (code) => transform('t.tsx', code).messages.map((m) => `${m.kind}: ${m.text}`)
eq('a sentence with values and an inline element', texts('const A = () => <p>Selected {n} of <b>{m} big</b> pages, see <a href="/x">the guide</a>.</p>'), ['text: Selected {0} of <1>{2} big</1> pages, see <3>the guide</3>.'])
eq('attributes and templates', texts('const A = () => <i aria-label={`Remove ${name}`} title="Close" className="flex gap-2" />'), ['text: Remove {0}', 'text: Close'])
eq('both sides of a choice', texts("const A = () => <b>{busy ? 'Working' : 'Start again'}</b>"), ['text: Working', 'text: Start again'])
eq('messages for the visitor', texts('function f() { toast.error(`Page ${n} is empty`); throw new Error("The file is damaged.") }'), ['text: Page {0} is empty', 'text: The file is damaged.'])
eq('data is collected, code is not', texts("const M = [{ value: 'a4', label: 'A4 paper', className: 'flex gap-2', id: 'Some id' }]"), ['data: A4 paper'])
eq('a count', texts("const A = () => <p>{countOf(n, 'page', 'pages')}</p>"), ['plural: # page | # pages'])
eq('nothing inside code or translate="no"', texts('const A = () => <div><code>Some code here</code><span translate="no">Your own file</span></div>'), [])
eq('data under a slug belongs to that tool', transform('t.ts', "const S = [{ slug: 'merge-pdf', label: 'Merge them' }]", { slugs: new Set(['merge-pdf']) }).messages, [{ text: 'Merge them', kind: 'data', slug: 'merge-pdf' }])
const formats = (code) => transform('t.ts', `const f = (n, d) => ${code}`).code.replace(/^import[^;]*;/, '').replace(/^const f = \(n, d\) => /, '')
eq('numbers and dates follow the page', ["n.toLocaleString('en-US', { x: 1 })", 'n.toLocaleString()', 'n.toLocaleString(LOCALE)', "new Intl.DateTimeFormat('en-GB', {}).format(d)", "n.toLocaleString('de')", "new Intl.DateTimeFormat('en-US', {}).formatToParts(d)"].map(formats), ["n.toLocaleString(__l('en-US'), { x: 1 })", 'n.toLocaleString(__l())', 'n.toLocaleString(__l(LOCALE))', "new Intl.DateTimeFormat(__l('en-GB'), {}).format(d)", "n.toLocaleString('de')", "new Intl.DateTimeFormat('en-US', {}).formatToParts(d)"])
for (const [text, want] of [['flex items-center gap-2', false], ['Medium', true], ['auto', false], ['image/png', false], ['Drop a file here', true], ['https://a.b/c', false], ['principal, interest and tax', true], ['0 1px 2px rgb(0 0 0)', false], ['Fixed rates on both loans; no taxes', true], ['930, 9:30, 9.30am and 9 30 are the same time.', true], ['color:red;margin:0', false]]) eq(`prose: ${text}`, isProse(text), want)

/* ── the rewritten code runs, in English and in another language ── */
const source = `
import { useState } from 'react'
import { countOf } from '@/lib/i18n/count'
const MODES = [{ value: 'a', label: 'Fast mode' }]
export default function T({ n, m, name }) {
  return <div aria-label={\`Remove \${name}\`}><p>Selected {n} of <b className="x">{m} big</b> pages.</p><span>{MODES[0].label}</span><option value="q">Up to {n} px</option><i>{countOf(n, 'page', 'pages')}</i><a href="/merge-pdf">Go</a><span translate="no">{name}</span></div>
}`
const js = await transformWithOxc(transform('t.tsx', source).code, 't.tsx', { jsx: { runtime: 'automatic' } })
const file = new URL(`./.tmp/i18n-test-${process.pid}.mjs`, import.meta.url)
fs.mkdirSync(new URL('./.tmp/', import.meta.url), { recursive: true })
fs.writeFileSync(file, js.code)
const T = (await import(file.href)).default
fs.unlinkSync(file)
const html = () => renderToStaticMarkup(createElement(T, { n: 3, m: 1200, name: 'Fast mode' }))
speak(null)
eq('English is unchanged', html(), '<div aria-label="Remove Fast mode"><p>Selected 3 of <b class="x">1200 big</b> pages.</p><span>Fast mode</span><option value="q">Up to 3 px</option><i>3 pages</i><a href="/merge-pdf">Go</a><span translate="no">Fast mode</span></div>')
speak({
  'Remove {0}': 'Quitar {0}',
  'Selected {0} of <1>{2} big</1> pages.': 'De <1>{2} grandes</1> páginas, {0} elegidas.',
  'Fast mode': 'Modo rápido',
  'Up to {0} px': 'Hasta {0} px',
  [pluralKey('page', 'pages')]: '{"one":"# página","many":"# páginas","other":"# páginas"}',
  Go: 'Ir',
})
eq('another word order', html(), '<div aria-label="Quitar Modo rápido"><p>De <b class="x">1200 grandes</b> páginas, 3 elegidas.</p><span>Modo rápido</span><option value="q">Hasta 3 px</option><i>3 páginas</i><a href="/es/merge-pdf">Ir</a><span translate="no">Fast mode</span></div>')
speak({ [pluralKey('page', 'pages')]: '{"one":"# страница","few":"# страницы","many":"# страниц","other":"# страницы"}' }, ru)
eq('Russian plurals', [1, 3, 5, 21, 112].map((n) => countOf(n, 'page', 'pages')), ['1 страница', '3 страницы', '5 страниц', '21 страница', '112 страниц'])
eq('files keep their address', [runtime.h('/licenses/README.txt'), runtime.h('/all-tools?q=a.b'), runtime.h('/')], ['/licenses/README.txt', '/ru/all-tools?q=a.b', '/ru'])
speak(null)

/* ── one message for a word at the start and inside of a sentence ── */
{
  const keep = globalThis.__otdMessages
  const word = (intl, messages, ...values) => {
    globalThis.__otdMessages = { prefix: '/x', intl, messages }
    return values.map((v) => runtime.d(v))
  }
  eq('a label inside a sentence', word('es', { Water: 'Agua', PDF: 'PDF' }, 'water', 'Water', 'pDF'), ['agua', 'Agua', 'PDF'])
  eq('a word as a label', word('ru', { meters: 'метры' }, 'Meters', 'METERS'), ['Метры', 'METERS'])
  eq('German nouns', word('de', { Water: 'Wasser' }, 'water'), ['Wasser'])
  eq('an amount', word('ru', { kg: 'кг', ft: 'фут', in: 'дюйм', years: 'лет', 'fl oz': 'жидк. унц.' }, '12 kg', '5 ft 7 in', '−3 years', '1 kg = 2 fl oz', '3 cats', 'kg 3'), ['12 кг', '5 фут 7 дюйм', '−3 лет', '1 кг = 2 жидк. унц.', '3 cats', 'kg 3'])
  eq('symbols keep their case', word('ru', { m: 'м' }, 'M'), ['M'])
  globalThis.__otdMessages = keep
}

/* ── text that a module builds while it loads ── */
{
  const early = transform('t.ts', "const name = (n: number) => `Class of ${n} years`\nexport const LIST = [3, 5].map((n) => ({ label: name(n) }))\nexport const show = (i: number) => name(i)")
  const code = (await transformWithOxc(early.code, 't.ts')).code
  const at = new URL(`./.tmp/i18n-early-${process.pid}.mjs`, import.meta.url)
  fs.writeFileSync(at, code)
  speak({ 'Class of {0} years': 'Clase de {0} años' })
  const { LIST, show } = await import(at.href)
  fs.unlinkSync(at)
  eq('built early, said late', [LIST[0].label, runtime.d(LIST[0].label), show(7)], ['Class of 3 years', 'Clase de 3 años', 'Clase de 7 años'])
  speak(null)
  eq('and in English as it is', runtime.d(LIST[1].label), 'Class of 5 years')
}

/* ── page HTML ── */
const page = `<!doctype html><html lang="en" class="a"><head><title>Merge PDF | onthisdevice</title><link rel="canonical" href="https://onthisdevice.com/merge-pdf"><meta property="og:url" content="https://onthisdevice.com/merge-pdf"><script type="application/ld+json">{"@graph":[{"@id":"https://onthisdevice.com/#website","url":"https://onthisdevice.com/","name":"onthisdevice","inLanguage":"en"},{"@id":"https://onthisdevice.com/merge-pdf#app","name":"Merge PDF"}]}</script></head><body><button aria-label="Search 1,260 tools"></button><p>Merge <strong>two</strong> files &amp; more, see <a href="/split-pdf">Split PDF</a>.</p><a href="/x" class="flex"><svg><title>Icon</title></svg><span>Name</span><span>42</span></a><p>1,260 free tools.</p><a href="/licenses/a.txt">Text</a><a hreflang="es" href="/es/merge-pdf">Español</a><astro-island props="{}"><p>Merge a tool</p></astro-island><pre>Merge code</pre></body></html>`
const found = collect(page)
eq('one message per sentence', found.includes('Merge <0>two</0> files & more, see <1>Split PDF</1>.'), true)
eq('separate boxes are separate messages', [found.includes('Name'), found.some((m) => m.includes('42'))], [true, false])
eq('the number of tools is a stand-in', found.includes('1,234 free tools.'), true)
eq('texts handed to a tool are found', collect('<astro-island props="{&quot;hint&quot;:[0,&quot;WebM video or audio&quot;],&quot;slug&quot;:[0,&quot;webm-to-mp3&quot;]}"></astro-island>'), ['WebM video or audio'])
eq('tools and code are left out', found.some((m) => /tool$|code/.test(m)), false)
const messages = { 'Merge <0>two</0> files & more, see <1>Split PDF</1>.': 'Mira <1>Dividir PDF</1> y une <0>dos</0> archivos < 3 & más.', '1,234 free tools.': '1.234 herramientas gratis.', 'Merge PDF': 'Unir PDF' }
const missing = []
const out = translatePage(page, es, (m) => messages[m], { origin: 'https://onthisdevice.com', missing: (m) => missing.push(m) })
eq('elements move with the sentence and text is escaped', out.includes('<p>Mira <a href="/es/split-pdf">Dividir PDF</a> y une <strong>dos</strong> archivos &lt; 3 &amp; más.</p>'), true)
eq('the number is written in the language', out.includes('<p>1260 herramientas gratis.</p>') || out.includes('<p>1.260 herramientas gratis.</p>'), true)
eq('language, direction and addresses', [/<html[^>]*>/.exec(out)[0], out.includes('rel="canonical" href="https://onthisdevice.com/es/merge-pdf"'), out.includes('content="https://onthisdevice.com/es/merge-pdf"'), out.includes('href="/licenses/a.txt"'), out.includes('hreflang="es" href="/es/merge-pdf"')], ['<html lang="es" class="a" dir="ltr">', true, true, true, true])
eq('structured data', JSON.parse(/ld\+json">(.*?)<\/script>/.exec(out)[1])['@graph'], [{ '@id': 'https://onthisdevice.com/#website', url: 'https://onthisdevice.com/es', name: 'onthisdevice', inLanguage: 'es' }, { '@id': 'https://onthisdevice.com/es/merge-pdf#app', name: 'Unir PDF' }])
eq('tools and code are not touched', out.includes('<astro-island props="{}"><p>Merge a tool</p></astro-island><pre>Merge code</pre>'), true)
eq('missing texts are reported', missing.includes('Name'), true)
eq('Arabic reads right to left', /<html[^>]*>/.exec(translatePage(page, ar, () => undefined, { origin: 'https://onthisdevice.com' }))[0], '<html lang="ar" class="a" dir="rtl">')

/* ── addresses ── */
eq('split', ['/es/merge-pdf', '/es', '/merge-pdf', '/essay', '/'].map((p) => [splitPath(p).locale.code, splitPath(p).path]), [['es', '/merge-pdf'], ['es', '/'], ['en', '/merge-pdf'], ['en', '/essay'], ['en', '/']])
eq('build', [inLocale('/', es), inLocale('/merge-pdf', es)], ['/es', '/es/merge-pdf'])
eq('English-only pages keep their address', [inLocale('/compare/x', es), switchTo('/guides', es), switchTo('/merge-pdf', es)], ['/compare/x', '/es', '/es/merge-pdf'])
eq('a long title drops the site name', ['Unir PDF: gratis | onthisdevice', 'Eliminar información confidencial de PDF: gratis, sin subir archivos | onthisdevice'].map(fitTitle), ['Unir PDF: gratis | onthisdevice', 'Eliminar información confidencial de PDF: gratis, sin subir archivos'])
eq('links', ['/a?q=1#b', '//x.y', 'mailto:a@b.c', '#top', '/og/a.png', '/es/a', '/search-index.json?v=1', '/index.md', '/merge-pdf.md'].map((u) => localUrl(u, es, 'https://onthisdevice.com')), ['/es/a?q=1#b', '//x.y', 'mailto:a@b.c', '#top', '/og/a.png', '/es/a', '/es/search-index.json?v=1', '/es/index.md', '/es/merge-pdf.md'])

/* ── the check of a translation ── */
eq('placeholders must match', [fault('Use {0} of <1>{2}</1>', '<1>{2}</1> de {0}', es), fault('Use {0}', 'Usa', es), fault('See <0>this</0>', 'Mira esto', es), fault('{0} <1>Press</1>', '{0}Pulsa</2> <1>ya</1>', es)], [null, 'placeholders differ', 'placeholders differ', 'a tag without its partner'])
eq('plural forms must be complete', [fault('# page | # pages', '{"one":"# a","few":"# b","many":"# c","other":"# d"}', ru), Boolean(fault('# page | # pages', '{"one":"# a","other":"# d"}', ru))], [null, true])

eq('no plural forms for a plain text', fault('tons of refrigeration', '{"other":"冷凍トン"}', TRANSLATED.find((l) => l.code === 'ja')), 'plural forms for a plain text')

/* ── words that look like code, but are shown ── */
const words = (source) => transform('a.ts', source).messages.map((m) => m.text)
eq('names of a unit', words("const u = { id: 'm', name: 'meter', plural: 'meters', symbol: 'm', factor: '1' }"), ['meter', 'meters', 'm'])
eq('lines of a calculation', words("const s = (n) => ({ working: ['pay = hours × rate', `Annual = ${n} × 12`, `= ${n} V`] })"), ['pay = hours × rate', 'Annual = {0} × 12'])
eq('names around a sign', /x: `\$\{__d\(a\.label\)\} → \$\{__d\(b\.label\)\}`, id: `\$\{a\.label\} \$\{b\}`, y: `\$\{a\.x\}-\$\{b\.name\}`/.test(transform('a.ts', "const s = (a, b) => ({ x: `${a.label} → ${b.label}`, id: `${a.label} ${b}`, y: `${a.x}-${b.name}` })").code), true)
eq('a list of labels', transform('a.ts', "const s = (p) => `Bar of ${p.map((x) => x.label).join(', ')}`").code.includes('(x) => __d(x.label)'), true)
eq('a label of one word', words("const c = [{ id: 'x', label: 'lines', sort: 'lines' }]"), ['lines'])
eq('a sentence in place of a value', words("const r = (v) => ({ label: 'Total', value: v ? `${v} A` : 'Add a voltage', state: v ? 'Not set' : 'x' })").includes('Add a voltage'), true)

/* ── words with another meaning in some tools ── */
{
  const senses = JSON.parse(fs.readFileSync(new URL('../i18n/senses.json', import.meta.url), 'utf8'))
  const known = readStrings().all()
  const all = Object.entries(senses).flatMap(([text, list]) => list.map((s) => ({ text, ...s })))
  eq('each has a translation in every language', all.filter((s) => TRANSLATED.some((l) => !s[l.code]?.trim())).map((s) => s.text), [])
  eq('each text is in use', Object.keys(senses).filter((t) => !known.has(t)), [])
  eq('a tool has one meaning of a text', Object.entries(senses).filter(([, list]) => new Set(list.flatMap((s) => s.tools)).size !== list.flatMap((s) => s.tools).length).map(([t]) => t), [])
  eq('by tool', loadSenses('de')['find-and-replace'].Find, 'Suchen')
}

/* ── the stored translations can be read by the page ── */
for (const locale of TRANSLATED) {
  let bad = 0
  for (const text of Object.values(loadMessages(locale.code))) {
    if (typeof text !== 'string' || !text.trim()) bad++
    else if (/^\{"(?:zero|one|two|few|many|other)"/.test(text)) {
      try {
        if (!JSON.parse(text).other) bad++
      } catch {
        bad++
      }
    } else if (parseMessage(text).some((t) => typeof t === 'string' && /<\/?\d+>/.test(t))) bad++
  }
  eq(`${locale.code}: messages are well formed`, bad, 0)
}

for (const f of failed) console.log(`FAIL ${f}`)
console.log(`i18n: ${passed} passed, ${failed.length} failed`)
process.exit(failed.length ? 1 : 0)
