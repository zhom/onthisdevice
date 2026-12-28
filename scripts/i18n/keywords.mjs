#!/usr/bin/env node
/**
 * Search phrases for each tool in each language, for the site's own search
 * (i18n/keywords/<code>.json). Asks only for tools that have none yet.
 *
 *   acct openrouter node scripts/i18n/keywords.mjs [--only es,de] [--parallel 40]
 */
import { idOf, loadKeywords, loadMessages, saveKeywords } from '../../i18n/store.mjs'
import { TRANSLATED } from '../../src/lib/i18n/locales.ts'
import '../search-test/loader.mjs'
import { MODEL, complete } from './model.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? fallback : args[i + 1]
}
const only = flag('only', '').split(',').filter(Boolean)
const parallel = Number(flag('parallel', 40))
const { TOOLS } = await import('../../src/lib/tools/index.ts')
const slugs = new Set(TOOLS.map((t) => t.slug))

const system = (locale) => `You know how people search the web in ${locale.english}. For each tool of a website, give the phrases that a native speaker types to find such a tool: 4 to 8 for each, 1 to 4 words each, lowercase, most common first. Use everyday words, also common misspellings or English loanwords when people really type them. Vary the words; do not repeat the tool's name with only the order changed. Keep file formats as they are (pdf, jpg). Input: a JSON object {"items": {slug: [English name, name in the language, English phrases]}}. Answer with only a JSON object {slug: [phrases]}.`

const state = []
const jobs = []
for (const locale of TRANSLATED.filter((l) => !only.length || only.includes(l.code))) {
  const words = Object.fromEntries(Object.entries(loadKeywords(locale.code)).filter(([slug]) => slugs.has(slug)))
  const messages = loadMessages(locale.code)
  const s = { locale, words, cost: 0 }
  state.push(s)
  const todo = TOOLS.filter((t) => !words[t.slug])
  for (let i = 0; i < todo.length; i += 25) jobs.push({ s, items: Object.fromEntries(todo.slice(i, i + 25).map((t) => [t.slug, [t.title, messages[idOf(t.title)] ?? t.title, t.keywords.slice(0, 6)]])) })
}
console.log(`${jobs.length} requests`)

let next = 0
await Promise.all(
  Array.from({ length: Math.min(parallel, jobs.length) }, async () => {
    while (next < jobs.length) {
      const { s, items } = jobs[next++]
      let left = items
      for (let round = 0; round < 3 && Object.keys(left).length; round++) {
        try {
          const r = await complete({ model: MODEL, system: system(s.locale), user: JSON.stringify({ items: left }), signal: AbortSignal.timeout(120_000) })
          s.cost += r.cost
          for (const slug of Object.keys(left)) {
            const list = r.json[slug]
            if (!Array.isArray(list)) continue
            const clean = [...new Set(list.filter((p) => typeof p === 'string').map((p) => p.trim().replace(/\|/g, ' ')))].filter((p) => p && p.length < 60).slice(0, 8)
            if (clean.length > 1) s.words[slug] = clean
          }
          left = Object.fromEntries(Object.entries(left).filter(([slug]) => !s.words[slug]))
        } catch (e) {
          if (e.status === 401 || e.status === 402 || e.status === 403) throw e
          await new Promise((ok) => setTimeout(ok, 2000 * (round + 1)))
        }
      }
    }
  }),
)
for (const s of state) {
  saveKeywords(s.locale.code, s.words)
  console.log(`${s.locale.code}: ${Object.keys(s.words).length} of ${TOOLS.length} tools, $${s.cost.toFixed(2)}`)
}
