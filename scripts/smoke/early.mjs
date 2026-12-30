#!/usr/bin/env node
/**
 * Gives a tool a file or a value before its code has started, as on a slow phone or from an agent,
 * and checks that the tool has it when it runs (src/components/site/EarlyInput.astro).
 *
 *   npm run build && node scripts/smoke/early.mjs [--base https://onthisdevice.com]
 */
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FIXTURES = path.join(ROOT, 'scripts/smoke/fixtures')
const given = process.argv.indexOf('--base')
const PORT = 46293
const BASE = given > 0 ? process.argv[given + 1] : `http://127.0.0.1:${PORT}`

const CASES = [
  { page: '/merge-pdf', give: (p) => p.setInputFiles('#tool input[type=file]', [`${FIXTURES}/sample.pdf`, `${FIXTURES}/sample-2.pdf`]), shows: /Merge \d+ pages/ },
  { page: '/km-to-miles', give: (p) => p.locator('#tool input').first().fill('42.195'), value: '42.195', shows: /42\.195/ },
  { page: '/word-counter', give: (p) => p.locator('#tool textarea').first().fill('one two three'), value: 'one two three', shows: /Words\s*3\b/ },
]

const server = given > 0 ? null : spawn(process.execPath, [path.join(ROOT, 'scripts/serve.mjs'), '--port', String(PORT)], { cwd: ROOT, stdio: 'ignore' })
for (let i = 0; server; i++) {
  try {
    if ((await fetch(`${BASE}/robots.txt`)).ok) break
  } catch {}
  if (i > 100) throw new Error('scripts/serve.mjs did not start')
  await new Promise((r) => setTimeout(r, 100))
}

const browser = await chromium.launch()
let failed = 0
for (const { page: at, give, value, shows } of CASES) {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  // The code of the tool waits until the input is there.
  let release = () => {}
  const given = new Promise((r) => (release = r))
  await page.route('**/_astro/*.js', async (route) => {
    await given
    await route.continue()
  })
  try {
    await page.goto(BASE + at, { waitUntil: 'commit', timeout: 60_000 })
    await page.waitForSelector('#tool input, #tool textarea', { state: 'attached', timeout: 60_000 })
    await give(page)
    release()
    await page.waitForSelector('#tool[data-ready]', { timeout: 60_000 })
    await page.waitForFunction((source) => new RegExp(source).test(document.querySelector('#tool').innerText), shows.source, { timeout: 20_000 })
    const kept = value === undefined ? value : await page.locator('#tool input, #tool textarea').first().inputValue()
    if (kept !== value) throw new Error(`the field has ${JSON.stringify(kept)}`)
  } catch (e) {
    failed++
    console.log(`  FAIL ${at}: ${e.message.split('\n')[0]}`)
  }
  release()
  await context.close()
}
await browser.close()
server?.kill()
console.log(`early input: ${CASES.length} tools, ${failed} failed`)
process.exit(failed ? 1 : 0)
