#!/usr/bin/env node
/**
 * Checks the Worker (src/worker): what the visit count accepts and refuses, that only the listed
 * fields go to Micaforge, that crawlers are counted, and which paths wrangler.jsonc sends to it.
 *
 *   node scripts/worker-test.mjs
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import worker from '../src/worker/index.ts'

const SITE = 'https://onthisdevice.com'
const KEY = 'test-key'
const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36'

const sent = []
globalThis.fetch = async (url, init) => {
  const [, t, v1] = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(new Headers(init.headers).get('x-micaforge-signature'))
  assert.equal(v1, crypto.createHmac('sha256', KEY).update(`${t}.${init.body}`).digest('hex'), 'the signature is valid')
  assert.equal(String(url), 'https://api.micaforge.com/api/log/edge')
  sent.push(JSON.parse(init.body))
  return new Response(null, { status: 202 })
}

async function ask(path, init = {}, env = { MICAFORGE_INGEST_KEY: KEY }) {
  sent.length = 0
  const work = []
  const assets = []
  const response = await worker.fetch(
    new Request(SITE + path, init),
    {
      ...env,
      ASSETS: {
        fetch: async (request) => {
          assets.push(new URL(request.url).pathname)
          return new Response('page', { status: path === '/missing' ? 404 : 200, headers: { 'content-type': 'text/html' } })
        },
      },
    },
    { waitUntil: (promise) => work.push(promise) },
  )
  await Promise.all(work)
  return { status: response.status, assets, sent: [...sent] }
}

const post = (body, headers = {}) => {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    method: 'POST',
    body: text,
    headers: { origin: SITE, 'content-length': String(text.length), 'user-agent': BROWSER, 'cf-connecting-ip': '203.0.113.9', ...headers },
  }
}
const VISIT = { s: 61, t: 'pageview', u: `${SITE}/merge-pdf?value=secret#target=secret`, r: 'https://www.google.com/search?q=secret', l: 'en-US', tz: 'Europe/Berlin', d: 1200.4, sc: 80 }

const tests = {
  async 'a page view goes out with the listed fields only'() {
    const { status, sent, assets } = await ask('/api/track', post({ ...VISIT, p: { file: 'secret' }, id: 'secret', n: 'secret' }))
    assert.equal(status, 204)
    assert.deepEqual(assets, [])
    assert.equal(sent.length, 1)
    assert.equal(sent[0].site_id, 61)
    const { timestamp, sdk_version, ...event } = sent[0].events[0]
    assert.ok(timestamp && sdk_version)
    assert.deepEqual(event, {
      kind: 'pageview',
      hostname: 'onthisdevice.com',
      pathname: '/merge-pdf',
      referrer: 'https://www.google.com/search',
      language: 'en-US',
      timezone: 'Europe/Berlin',
      duration_ms: 1200,
      scroll_pct: 80,
      user_agent: BROWSER,
      ip: '203.0.113.9',
    })
    assert.ok(!JSON.stringify(sent).includes('secret'))
  },
  async 'other bodies are refused'() {
    const refused = [
      ['not json', 400],
      ['[]', 400],
      ['null', 400],
      [{ ...VISIT, t: 'custom' }, 400],
      [{ ...VISIT, t: 'file_download' }, 400],
      [{ ...VISIT, u: 'https://example.com/merge-pdf' }, 400],
      [{ ...VISIT, u: `${SITE}/${'a'.repeat(300)}` }, 400],
      ['x'.repeat(2049), 413],
    ]
    for (const [body, want] of refused) {
      const { status, sent } = await ask('/api/track', post(body))
      assert.equal(status, want, JSON.stringify(body).slice(0, 80))
      assert.equal(sent.length, 0)
    }
  },
  async 'a body without a length, another origin and another method are refused'() {
    const { 'content-length': _, ...headers } = post(VISIT).headers
    assert.equal((await ask('/api/track', { ...post(VISIT), headers })).status, 413)
    assert.equal((await ask('/api/track', post(VISIT, { origin: 'https://example.com' }))).status, 403)
    assert.equal((await ask('/api/track')).status, 405)
  },
  async 'a person gets the page and is not counted by the Worker'() {
    const { status, assets, sent } = await ask('/merge-pdf', { headers: { 'user-agent': BROWSER } })
    assert.deepEqual([status, assets, sent], [200, ['/merge-pdf'], []])
  },
  async 'a crawler is counted with its status, without the query'() {
    for (const [path, status] of [['/merge-pdf?value=secret', 200], ['/missing', 404]]) {
      const { sent } = await ask(path, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.3; +https://openai.com/gptbot)', accept: 'text/html', 'cf-connecting-ip': '203.0.113.9' } })
      const [hit] = sent[0].agent_events
      assert.deepEqual([hit.pathname, hit.status, hit.content_type, hit.ip], [path.split('?')[0], status, 'text/html', '203.0.113.9'])
      assert.ok(!JSON.stringify(sent).includes('secret'))
    }
  },
  async 'without the key the site works and nothing is sent'() {
    assert.deepEqual(await ask('/api/track', post(VISIT), {}), { status: 204, assets: [], sent: [] })
    assert.equal((await ask('/merge-pdf', { headers: { 'user-agent': 'GPTBot/1.3' } }, {})).status, 200)
  },
  async 'wrangler.jsonc sends pages to the Worker and page files past it'() {
    const text = fs.readFileSync('wrangler.jsonc', 'utf8')
    const config = JSON.parse(text.replace(/^\s*\/\/.*$/gm, ''))
    const rules = config.assets.run_worker_first
    const matches = (rule, path) => new RegExp(`^${rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(path)
    const first = (path) => {
      const [no, yes] = [rules.filter((r) => r.startsWith('!')).map((r) => r.slice(1)), rules.filter((r) => !r.startsWith('!'))]
      return !no.some((r) => matches(r, path)) && yes.some((r) => matches(r, path))
    }
    for (const path of ['/', '/merge-pdf', '/es', '/category/pdf', '/api/track', '/robots.txt', '/llms.txt', '/sitemap-0.xml']) assert.ok(first(path), path)
    for (const path of ['/es/merge-pdf', '/zh/category/pdf', '/_astro/a.js', '/data/x/y.json', '/ffmpeg/v/core.wasm', '/fonts/a.woff2', '/og/merge-pdf.png', '/menu', '/es/menu', '/es/search-index.json', '/sw.js', '/favicon.svg']) assert.ok(!first(path), path)
  },
}

let failed = 0
for (const [name, test] of Object.entries(tests)) {
  try {
    await test()
  } catch (error) {
    failed++
    console.log(`  FAIL ${name}\n    ${error.message.split('\n').slice(0, 12).join('\n    ')}`)
  }
}
console.log(`worker: ${Object.keys(tests).length} tests, ${failed} failed`)
process.exit(failed ? 1 : 0)
