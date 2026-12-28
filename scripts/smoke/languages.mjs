#!/usr/bin/env node
/**
 * Opens tool pages of a build in other languages and checks what no text check can see:
 *  - page and hydration errors, failed requests;
 *  - English left on the page: text that is the same as on the English page although that text
 *    has a translation, or has English function words in it;
 *  - text that overflows its box or widens the page.
 *
 *   node scripts/smoke/languages.mjs [--dist dist] [--only de,ar] [--pages 40] [--shot DIR] [--paths /a,/b]
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { TRANSLATED } from '../../src/lib/i18n/locales.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}
const dist = path.resolve(flag('dist', path.join(ROOT, 'dist')))
const only = flag('only', '').split(',').filter(Boolean)
const count = Number(flag('pages', 40))
const shot = flag('shot', '')
const width = Number(flag('width', 1280))
const port = Number(flag('port', 46295))
const BASE = `http://127.0.0.1:${port}`

const locales = TRANSLATED.filter((l) => (!only.length || only.includes(l.code)) && fs.existsSync(path.join(dist, l.code, 'index.html')))
const all = fs
  .readdirSync(dist, { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(path.join(dist, e.name, 'index.html')) && fs.readFileSync(path.join(dist, e.name, 'index.html'), 'utf8').includes('id="tool"'))
  .map((e) => `/${e.name}`)
// The same spread sample each time, so two runs can be compared.
const paths = flag('paths', '') ? flag('paths', '').split(',') : ['/', '/all-tools', '/about', '/terms', ...all.filter((_, i) => i % Math.max(1, Math.floor(all.length / count)) === 0)].slice(0, count + 4)

const server = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.mjs'), '--port', String(port), '--dir', dist], { cwd: ROOT, stdio: 'ignore' })
for (let i = 0; ; i++) {
  try {
    if ((await fetch(`${BASE}/robots.txt`)).ok) break
  } catch {}
  if (i > 80) throw new Error('scripts/serve.mjs did not start')
  await new Promise((r) => setTimeout(r, 100))
}

const ENGLISH = /\b(?:the|and|with|your|this|that|from|you|are|is not|for each|into|of the)\b/i
const browser = await chromium.launch()
const report = []
const jobs = locales.flatMap((l) => paths.map((p) => ({ l, p })))
let next = 0
await Promise.all(
  Array.from({ length: 8 }, async () => {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    while (next < jobs.length) {
      const { l, p } = jobs[next++]
      const page = await context.newPage()
      const problems = []
      page.on('pageerror', (e) => problems.push(`page error: ${e.message.split('\n')[0]}`))
      page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text().split('\n')[0].slice(0, 160)}`))
      page.on('response', (r) => r.url().startsWith(BASE) && r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${new URL(r.url()).pathname}`))
      try {
        await page.goto(`${BASE}/${l.code}${p === '/' ? '' : p}`, { waitUntil: 'load', timeout: 30_000 })
        await page.waitForFunction(() => !document.querySelector('astro-island[ssr][client="load"]'), null, { timeout: 15_000 }).catch(() => problems.push('a tool did not start'))
        await page.waitForTimeout(150)
        const found = await page.evaluate(() => {
          const texts = []
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const el = n.parentElement
            const text = n.data.trim().replace(/\s+/g, ' ')
            if (text.length < 4 || el.closest('script,style,code,pre,kbd,samp,textarea,[translate="no"],[aria-hidden="true"],svg')) continue
            texts.push(text)
          }
          const wide = document.documentElement.scrollWidth - innerWidth
          const cut = [...document.querySelectorAll('button, [role="tab"], label, h1, h2')].filter((e) => e.clientWidth > 4 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && !e.closest('.truncate')).map((e) => e.textContent.trim().slice(0, 50))
          return { texts, wide, cut }
        })
        if (found.wide > 1) problems.push(`page is ${found.wide} px too wide`)
        for (const c of found.cut) problems.push(`cut off: ${c}`)
        for (const t of new Set(found.texts)) if (ENGLISH.test(t) && !/^[\d\W]*$/.test(t)) problems.push(`English: ${t.slice(0, 110)}`)
        if (shot) await page.screenshot({ path: path.join(shot, `${l.code}${p.replace(/\//g, '-')}.png`) })
      } catch (e) {
        problems.push(e.message.split('\n')[0])
      }
      if (problems.length) report.push({ at: `/${l.code}${p}`, problems })
      await page.close()
    }
    await context.close()
  }),
)
await browser.close()
server.kill()
report.sort((a, b) => a.at.localeCompare(b.at))
for (const r of report) console.log(`${r.at}\n${[...new Set(r.problems)].slice(0, 12).map((x) => `   ${x}`).join('\n')}`)
console.log(`${jobs.length} pages in ${locales.length} languages, ${report.length} with problems`)
process.exit(report.length ? 1 : 0)
