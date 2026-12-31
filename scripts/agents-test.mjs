#!/usr/bin/env node
/**
 * Tests of what assistants and agents get: the markdown copy of a page (scripts/markdown.mjs), the
 * answers of the Worker for ".md" addresses and for addresses without a page (src/worker/), and the
 * key facts in the README.
 */
import fs from 'node:fs'
import { KEY_FACTS } from '../src/lib/facts.ts'
import { markdownCopy } from '../src/worker/markdown.ts'
import { answerMissing } from '../src/worker/missing.ts'
import { namesPath, pageOf, shardPath, wordsPath } from '../src/worker/pack.ts'
import { directoryOf, keyOf, wordsOf } from '../src/worker/similar.ts'
import { markdownOf } from './markdown.mjs'

let passed = 0
const failed = []
const eq = (name, got, want) => {
  const a = JSON.stringify(got)
  const b = JSON.stringify(want)
  if (a === b) passed++
  else failed.push(`${name}\n     got  ${a}\n     want ${b}`)
}

/* ── a page as markdown ── */
const page = (main, head = '') => `<html><head><title>Merge PDF: free</title><meta name="description" content="Join &amp; sort"${head}></head><body><header>Menu</header><main id="main">${main}</main></body></html>`
const text = (main, path = '/merge-pdf') => markdownOf(page(main), path)?.text.split('\n\n').slice(2).join('\n\n').trim()
eq('title, line and address', markdownOf(page('<a href="/category/pdf">PDF</a><h1><span>Merge PDFs</span></h1><p>One.</p>'), '/merge-pdf'), { title: 'Merge PDFs', line: 'Join & sort', text: '# Merge PDFs\n\nhttps://onthisdevice.com/merge-pdf\n\nOne.\n' })
eq('a page that is not for search engines', markdownOf(page('<h1>x</h1>', '><meta name="robots" content="noindex, follow"'), '/404'), null)
eq('the heading of the home page moves', markdownOf(page('<h1 aria-label="All">Remove</h1>'), '/').title, 'Merge PDF: free')
eq('links, code, bold and entities', text('<h1>x</h1><p>Use <a href="/split-pdf">Split</a>, <code>1-3</code> or <strong>all</strong>: 5&nbsp;&deg;C &rarr; <a href="#top">up</a></p>'), 'Use [Split](https://onthisdevice.com/split-pdf), `1-3` or **all**: 5 °C → up')
eq('lists', text('<h1>x</h1><ol><li>One</li><li>Two<ul><li>Deep</li></ul></li></ol>'), '1. One\n2. Two\n   - Deep')
eq('a table', text('<h1>x</h1><table><tr><th>A</th><th>B</th></tr><tr><td>1|2</td><td><span>a</span><span>b</span></td></tr></table>'), '| A | B |\n| --- | --- |\n| 1\\|2 | a b |')
eq('questions', text('<h1>x</h1><details><summary><span>Why?</span><svg></svg></summary><p>So.</p></details>'), '### Why?\n\nSo.')
eq('rows of links are one list', text('<h1>x</h1><div><a class="row-link" href="/a"><span><span>A</span><span>First</span></span></a><a class="row-link" href="/b"><span>B</span></a></div>'), '- [A](https://onthisdevice.com/a): First\n- [B](https://onthisdevice.com/b)')
eq('no controls', text('<h1>x</h1><div data-share><a href="https://x.com">X</a></div><button>Go</button><p class="sr-only">hidden</p><nav>On this page</nav><p aria-hidden="true">no</p><p>Yes</p>'), 'Yes')
eq('what files a tool takes', text('<h1>x</h1><astro-island props="{}"><div data-dropzone="true"><span>Drop here</span><span>MP4 or MOV.</span><span>up to 500 MB each. <span>You can also paste.</span></span></div><p>Other text of the tool</p></astro-island>'), 'MP4 or MOV. Up to 500 MB each. You can also paste.')
eq('a heading that links to a page', text('<h1>x</h1><h2> <a href="/integrations/n8n">Redact in <b>n8n</b></a> </h2><p>Free.</p>'), '## [Redact in **n8n**](https://onthisdevice.com/integrations/n8n)\n\nFree.')
eq('no heading at the end', text('<h1>x</h1><p>Text</p><h2>Search</h2><button>Go</button>'), 'Text')
eq('all tools without descriptions', text('<h1>x</h1><a class="row-link" href="/a"><span>A</span><span>First</span></a>', '/all-tools'), '- A: /a')

const rows = Array.from({ length: 400 }, (_, i) => `<a class="row-link" href="/t${i}"><span>T${i}</span><span>First 1.5 kg to lb. ${'Second. '.repeat(20)}</span></a>`).join('')
const long = text(`<h1>x</h1><div>${rows}</div>`, '/category/pdf')
eq('a long list has one sentence for each tool', [long.length < 50_000, long.split('\n')[1]], [true, '- [T1](https://onthisdevice.com/t1): First 1.5 kg to lb.'])

/* ── words of an address ── */
const same = (a, b) => eq(`${a} is ${b}`, keyOf(wordsOf(a)), keyOf(wordsOf(b)))
same('/pdf-merge', 'Merge PDFs')
same('/Merge_PDF.html', 'merge-pdf')
same('/jpg2pdf', 'JPEG to PDF')
same('/pdf-to-jpg-converter', 'pdf to jpg')
same('/free-online-pdf-merge', 'merge pdf')
same('/kg-to-pounds', 'kg to lbs')
same('/de/pdf-zusammenfugen'.slice(3), 'PDF zusammenfügen')
same('/हिन्दी-pdf', 'pdf हिन्दी')
eq('the direction counts', keyOf(wordsOf('pdf-to-jpg')) === keyOf(wordsOf('jpg-to-pdf')), false)

/* ── the Worker ── */
const entries = [
  { page: ['/', 'onthisdevice', 'Home'], names: [] },
  { page: ['/merge-pdf', 'Merge PDF files', 'Join files.'], names: ['combine pdf', 'join pdf'] },
  { page: ['/split-pdf', 'Split PDF', 'Cut <files>.'], names: ['cut pdf'] },
  { page: ['/mortgage-calculator', 'Mortgage calculator', 'Pay.'], names: ['home loan'] },
]
const directory = directoryOf(entries)
const files = { [shardPath('/merge-pdf')]: { '/merge-pdf': '# Merge\n' }, [shardPath('/')]: { '/': '# Home\n' }, [shardPath('/es')]: { '/es': '# Inicio\n' }, [wordsPath('en')]: directory.words }
for (const [key, path] of Object.entries(directory.names)) (files[namesPath('en', key)] ??= {})[key] = path
const env = { ASSETS: { fetch: async (request) => { const file = files[new URL(request.url).pathname]; return file ? Response.json(file) : new Response(null, { status: 404 }) } } }
const ask = (path, accept = '*/*', method = 'GET') => new Request(`https://onthisdevice.com${path}`, { method, headers: { accept } })
const copy = async (...args) => { const r = await markdownCopy(ask(...args), env); return r && [r.status, r.headers.get('content-type'), await r.text()] }
const MD = 'text/markdown; charset=utf-8'
eq('pages of addresses', ['/index.md', '/es/index.md', '/es.md', '/a/b.md', '/a/'].map(pageOf), ['/', '/es', '/es', '/a/b', '/a'])
eq('an address with .md', await copy('/merge-pdf.md'), [200, MD, '# Merge\n'])
eq('the home page', await copy('/index.md'), [200, MD, '# Home\n'])
eq('Accept: text/markdown', await copy('/merge-pdf', 'text/markdown, text/html;q=0.9, */*;q=0.8'), [200, MD, '# Merge\n'])
eq('a browser gets HTML', await copy('/merge-pdf', 'text/html,application/xhtml+xml,*/*;q=0.8'), null)
eq('a file is not a page', await copy('/llms.txt', 'text/markdown'), null)
eq('HEAD has no body', await copy('/merge-pdf.md', '*/*', 'HEAD'), [200, MD, ''])
eq('POST is not for the Worker', await copy('/merge-pdf.md', '*/*', 'POST'), null)
eq('no copy of an unknown page', await copy('/constructor.md'), null)

const html404 = '<main><section data-similar hidden><h2>Similar pages</h2><ul class="grid"></ul></section></main>'
const miss = async (...args) => answerMissing(ask(...args), env, new Response(html404, { status: 404, headers: { 'content-type': 'text/html', etag: '"1"' } }))
const goes = async (path) => { const r = await miss(path, 'text/html'); return [r.status, r.headers.get('location')] }
eq('other words for a tool', await goes('/combine-pdf?x=1'), [301, '/merge-pdf?x=1'])
eq('the markdown of other words', await goes('/pdf-merge.md'), [301, '/merge-pdf.md'])
const browser = await miss('/mortage', 'text/html')
const shown = await browser.text()
eq('a browser gets the page with the list', [browser.status, browser.headers.get('etag'), shown.includes('data-similar><h2>'), shown.includes('href="/mortgage-calculator"')], [404, null, true, true])
eq('text is escaped', (await (await miss('/split-file', 'text/html')).text()).includes('Cut &lt;files&gt;.'), true)
const agent = await miss('/split-pdf-pages')
eq('an agent gets markdown', [agent.status, agent.headers.get('content-type'), (await agent.text()).includes('- [Split PDF](https://onthisdevice.com/split-pdf): Cut')], [404, MD, true])
eq('nothing similar', (await (await miss('/zzzz')).text()).includes('Similar'), false)
eq('a browser that misses a file gets the page as it is', await (await miss('/openapi.json', 'text/html')).text(), html404)
const file = await (await miss('/openapi.json')).text()
eq('an agent that misses a file gets a short answer', [file.length < 300, file.includes('/llms.txt')], [true, true])
eq('a broken address stays a 404 page', await (await miss('/%E0%A4%A')).text(), html404)

/* ── the README ── */
const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8')
for (const { label, text: fact } of KEY_FACTS) eq(`README: ${label}`, readme.includes(`- ${label}: ${fact}\n`), true)

for (const f of failed) console.log(`  FAIL ${f}`)
console.log(`agents: ${passed} passed, ${failed.length} failed`)
process.exit(failed.length ? 1 : 0)
