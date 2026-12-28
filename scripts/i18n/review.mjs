#!/usr/bin/env node
/**
 * A second model reads the translations next to the English and corrects the wrong ones.
 *
 *   acct openrouter node scripts/i18n/review.mjs [--only es,de] [--dist dist] [--parallel 40]
 *
 * Reviewed texts are remembered in scripts/.tmp/i18n-reviewed/<code>.json, so a later run reads
 * only what is new.
 */
import fs from 'node:fs'
import path from 'node:path'
import { idOf, loadMessages, saveMessages } from '../../i18n/store.mjs'
import { TRANSLATED } from '../../src/lib/i18n/locales.ts'
import { SECOND_MODEL, complete, fault, systemPrompt } from './model.mjs'
import { allTexts } from './texts.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? fallback : args[i + 1]
}
const only = flag('only', '').split(',').filter(Boolean)
const MODEL = flag('model', SECOND_MODEL)
const parallel = Number(flag('parallel', 40))
const texts = allTexts(path.resolve(flag('dist', 'dist')))
const place = (at) => at.replace(/^src\/(?:components\/|pages\/|lib\/)?/, '').replace(/\.\w+$/, '')

const prompt = (locale) => `${systemPrompt(locale)}

You now review translations that another translator made with these rules. "items" maps a number to [English, translation]. Answer with a JSON object that has only the numbers whose translation is wrong, each with the corrected translation. Answer {} when all are right.

Correct these: a meaning that changed or is reversed; a word taken in the wrong sense for its place (for example "round" the shape or "round" the verb); a missing fact, limit or warning; English left in a sentence that should be translated; grammar and agreement errors; a phrase no native speaker would write; a wrong form of address.
Leave a translation alone when it is only a matter of taste.`

const state = []
const jobs = []
for (const locale of TRANSLATED.filter((l) => !only.length || only.includes(l.code))) {
  const file = `scripts/.tmp/i18n-reviewed/${locale.code}.json`
  const seen = new Set(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [])
  const messages = loadMessages(locale.code)
  const s = { locale, file, seen, messages, fixed: 0, cost: 0, unread: 0, samples: [] }
  state.push(s)
  const list = [...texts]
    .filter(([text]) => messages[idOf(text)] !== undefined && !seen.has(idOf(text) + idOf(messages[idOf(text)])) && !/^# .* \| # /.test(text))
    .sort((a, b) => a[1].at.localeCompare(b[1].at))
    .map(([text]) => text)
  let cur = []
  let size = 0
  for (const text of list) {
    if (cur.length >= 50 || size > 7000) {
      jobs.push({ s, items: cur })
      cur = []
      size = 0
    }
    cur.push(text)
    size += text.length * 2
  }
  if (cur.length) jobs.push({ s, items: cur })
}
console.log(`${jobs.length} requests`)

const saveAll = () => {
  fs.mkdirSync('scripts/.tmp/i18n-reviewed', { recursive: true })
  for (const s of state) {
    saveMessages(s.locale.code, s.messages)
    fs.writeFileSync(s.file, JSON.stringify([...s.seen]))
  }
}
const started = Date.now()
let next = 0
let done = 0
await Promise.all(
  Array.from({ length: Math.min(parallel, jobs.length) }, async () => {
    while (next < jobs.length) {
      const { s, items } = jobs[next++]
      const where = [...new Set(items.map((t) => place(texts.get(t).at)))].slice(0, 6).join(', ')
      const user = JSON.stringify({ in: where, items: Object.fromEntries(items.map((t, i) => [i, [t, s.messages[idOf(t)]]])) })
      let read = false
      for (let round = 0; round < 6 && !read; round++) {
        try {
          const r = await complete({ model: MODEL, system: prompt(s.locale), user, effort: 'low', signal: AbortSignal.timeout(120_000) })
          s.cost += r.cost
          for (const [i, better] of Object.entries(r.json)) {
            const text = items[Number(i)]
            const old = text && s.messages[idOf(text)]
            if (!text || typeof better !== 'string' || better.trim() === old || fault(text, better, s.locale)) continue
            s.messages[idOf(text)] = better.trim()
            s.fixed++
            if (s.samples.length < 6 && Math.random() < 0.02) s.samples.push([text, old, better])
          }
          for (const t of items) s.seen.add(idOf(t) + idOf(s.messages[idOf(t)]))
          read = true
        } catch (e) {
          if (e.status === 401 || e.status === 402 || e.status === 403) throw e
          // 429: too many requests at once. Wait longer each time, not all at the same moment.
          await new Promise((ok) => setTimeout(ok, (e.status === 429 ? 5000 : 2000) * (round + 1) * (0.5 + Math.random())))
        }
      }
      if (!read) s.unread += items.length
      if (++done % 100 === 0) {
        saveAll()
        console.log(`${done}/${jobs.length}, ${Math.round((Date.now() - started) / 1000)} s, $${state.reduce((a, s) => a + s.cost, 0).toFixed(2)}`)
      }
    }
  }),
)
saveAll()
for (const s of state) {
  console.log(`${s.locale.code}: ${s.fixed} corrected, ${s.unread} not read (run again), $${s.cost.toFixed(2)}`)
  for (const x of s.samples) console.log(`   ${x.map((t) => t.slice(0, 110)).join('\n      ')}`)
}
