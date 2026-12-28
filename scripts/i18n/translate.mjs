#!/usr/bin/env node
/**
 * Translates every text that has no translation yet. With --prune it also drops the translations
 * that no page uses.
 *
 *   npx astro build                                       # English pages, the source of the texts
 *   acct openrouter node scripts/i18n/translate.mjs [--only es,de] [--dist dist] [--dry] [--prune] [--parallel 60]
 *
 * Needs OPENROUTER_ONTHISDEVICE_KEY. Safe to stop and run again: finished texts are saved as it
 * goes. Tool names come first and are then given as fixed terms, so a tool has one name in all
 * texts of a language.
 */
import path from 'node:path'
import { idOf, loadMessages, saveMessages } from '../../i18n/store.mjs'
import { TRANSLATED } from '../../src/lib/i18n/locales.ts'
import '../search-test/loader.mjs'
import { MODEL, SECOND_MODEL, ask, fault } from './model.mjs'
import { allTexts } from './texts.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? fallback : args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]
}
const only = String(flag('only', '')).split(',').filter(Boolean)
const locales = TRANSLATED.filter((l) => !only.length || only.includes(l.code))
const parallel = Number(flag('parallel', 60))
const BATCH_ITEMS = 40
const BATCH_CHARS = 3600

const { TOOLS, CATEGORIES, GROUPS } = await import('../../src/lib/tools/index.ts')
const texts = allTexts(path.resolve(String(flag('dist', 'dist'))))
const names = new Set([...TOOLS.map((t) => t.title), ...CATEGORIES.map((c) => c.title)])
for (const name of names) texts.set(name, { kind: 'name', at: 'names of tools and categories' })
// One or two words in the bar at the top of each page.
for (const g of GROUPS) texts.set(g.title, { kind: 'name', at: 'short headings of the main menu, not tool names' })
for (const c of CATEGORIES) if (!texts.has(c.tagline)) texts.set(c.tagline, { kind: 'text', at: 'category page' })
const used = new Set([...texts.keys()].map(idOf))

/** Neighbours stay together: the texts of one page or component explain each other. */
function batches(list) {
  const out = []
  let cur = []
  let size = 0
  for (const text of list) {
    if (cur.length && (cur.length >= BATCH_ITEMS || size + text.length > BATCH_CHARS)) {
      out.push(cur)
      cur = []
      size = 0
    }
    cur.push(text)
    size += text.length
  }
  if (cur.length) out.push(cur)
  return out
}

const place = (at) => at.replace(/^src\/(?:components\/|pages\/|lib\/)?/, '').replace(/\.\w+$/, '')
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const longNames = [...names].filter((n) => n.length > 5).sort((a, b) => b.length - a.length)
const namePattern = new RegExp(`(?<![\\w-])(?:${longNames.map(escape).join('|')})(?![\\w-])`, 'g')

const prune = Boolean(flag('prune', false))
const state = new Map()
for (const locale of locales) {
  const saved = loadMessages(locale.code)
  const messages = prune ? Object.fromEntries(Object.entries(saved).filter(([id]) => used.has(id))) : saved
  // Also the ones that an older, weaker check let through.
  const todo = [...texts].filter(([text]) => messages[idOf(text)] === undefined || fault(text, messages[idOf(text)], locale))
  state.set(locale.code, { locale, messages, todo, cost: 0, failed: [] })
  console.log(`${locale.code}: ${todo.length} of ${texts.size} texts to translate, ${Object.keys(saved).filter((id) => !used.has(id)).length} unused${prune ? ' and dropped' : ''}`)
}
if (flag('dry', false)) process.exit(0)

let stop = false
process.on('SIGINT', () => (stop = true))
process.on('SIGTERM', () => (stop = true))

const saveAll = () => {
  for (const s of state.values()) saveMessages(s.locale.code, s.messages)
}

/** One batch: what fails its check is asked again, alone in the last rounds. */
async function work({ s, items }) {
  let left = items
  for (let round = 0; round < 4 && left.length && !stop; round++) {
    const again = []
    for (const group of round < 2 ? [left] : left.map((t) => [t])) {
      const terms = {}
      for (const text of group)
        for (const m of text.matchAll(namePattern)) {
          const t = s.messages[idOf(m[0])]
          if (t && m[0] !== text) terms[m[0]] = t
        }
      const where = [...new Set(group.map((t) => place(texts.get(t).at)))].slice(0, 6).join(', ')
      try {
        const r = await ask({ locale: s.locale, items: group, where, terms, model: round < 3 ? MODEL : SECOND_MODEL, effort: round ? 'medium' : 'low', signal: AbortSignal.timeout(120_000) })
        s.cost += r.cost
        group.forEach((text, i) => {
          if (fault(text, r.answers[i], s.locale)) again.push(text)
          else s.messages[idOf(text)] = r.answers[i].trim()
        })
      } catch (e) {
        if (e.status === 401 || e.status === 402 || e.status === 403) throw e
        again.push(...group)
        await new Promise((ok) => setTimeout(ok, 1500 * (round + 1)))
      }
    }
    left = again
  }
  s.failed.push(...left)
}

async function run(jobs) {
  const started = Date.now()
  let done = 0
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(parallel, jobs.length) }, async () => {
      while (next < jobs.length && !stop) {
        await work(jobs[next++])
        if (++done % 200 && done !== jobs.length) continue
        saveAll()
        const cost = [...state.values()].reduce((a, s) => a + s.cost, 0)
        console.log(`${done}/${jobs.length} requests, ${Math.round((Date.now() - started) / 1000)} s, $${cost.toFixed(2)}`)
      }
    }),
  )
  saveAll()
}

for (const wanted of [true, false]) {
  const perLocale = [...state.values()].map((s) => {
    const list = s.todo.filter(([, t]) => (t.kind === 'name') === wanted).sort((a, b) => a[1].at.localeCompare(b[1].at))
    return batches(list.map(([text]) => text)).map((items) => ({ s, items }))
  })
  // Take turns, so all languages move forward together.
  const jobs = []
  for (let i = 0; perLocale.some((l) => i < l.length); i++) for (const l of perLocale) if (l[i]) jobs.push(l[i])
  if (!jobs.length || stop) continue
  console.log(`${wanted ? 'names' : 'texts'}: ${jobs.length} requests`)
  await run(jobs)
}
for (const s of state.values()) {
  console.log(`${s.locale.code}: $${s.cost.toFixed(2)}, ${s.failed.length} without a usable answer`)
  for (const t of s.failed.slice(0, 5)) console.log(`   ${JSON.stringify(t.slice(0, 120))}`)
}
