#!/usr/bin/env node
/**
 * Lists the texts that have no translation yet, and saves the translations that somebody wrote
 * into those lists. Calls no service: the agent or person who changed the text translates it.
 *
 *   npm run build
 *   node scripts/i18n/translate.mjs [--only es,de]   # writes scripts/.tmp/i18n/<code>.json
 *   (fill each "translation" and each list of "phrases", by the rules in i18n/STYLE.md)
 *   node scripts/i18n/translate.mjs --save           # checks and stores them
 *   node scripts/i18n/translate.mjs --prune          # drops translations that no page uses
 *
 * --dist DIR reads another build. A refused translation stays in its list with the reason.
 */
import fs from 'node:fs'
import path from 'node:path'
import { idOf, loadFixed, loadKeywords, loadMessages, saveKeywords, saveMessages } from '../../i18n/store.mjs'
import { TRANSLATED } from '../../src/lib/i18n/locales.ts'
import '../search-test/loader.mjs'
import { fault, pluralForms } from './check.mjs'
import { allTexts } from './texts.mjs'

const LISTS = 'scripts/.tmp/i18n'
const args = process.argv.slice(2)
const value = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined)
const only = value('only')?.split(',')
const locales = TRANSLATED.filter((l) => !only || only.includes(l.code))
const list = (code) => path.join(LISTS, `${code}.json`)
const write = (code, data) => fs.writeFileSync(list(code), `${JSON.stringify(data, null, 2)}\n`)

if (args.includes('--save')) save()
else await find()

async function find() {
  const { TOOLS, CATEGORIES } = await import('../../src/lib/tools/index.ts')
  const texts = allTexts(path.resolve(value('dist') ?? 'dist'))
  const names = [...TOOLS, ...CATEGORIES].map((t) => t.title)
  for (const name of names) texts.set(name, { at: 'name of a tool or category' })
  for (const c of CATEGORIES) if (!texts.has(c.tagline)) texts.set(c.tagline, { at: 'category page' })
  const used = new Set([...texts.keys()].map(idOf))
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const long = names.filter((n) => n.length > 5).sort((a, b) => b.length - a.length)
  const namePattern = new RegExp(`(?<![\\w-])(?:${long.map(escape).join('|')})(?![\\w-])`, 'g')

  fs.mkdirSync(LISTS, { recursive: true })
  for (const locale of locales) {
    const messages = loadMessages(locale.code)
    const fixed = loadFixed(locale.code)
    const unused = Object.keys(messages).filter((id) => !used.has(id))
    if (args.includes('--prune')) {
      for (const id of unused) delete messages[id]
      saveMessages(locale.code, messages)
    }
    const todo = [...texts].filter(([text]) => !Object.hasOwn(fixed, text) && (messages[idOf(text)] === undefined || fault(text, messages[idOf(text)], locale)))
    const phrases = loadKeywords(locale.code)
    write(locale.code, {
      texts: todo.map(([text, { at }]) => {
        // A tool keeps the name that it has in all other texts.
        const terms = Object.fromEntries([...text.matchAll(namePattern)].map(([name]) => [name, messages[idOf(name)]]).filter(([name, t]) => t && name !== text))
        return {
          text,
          in: at,
          ...(Object.keys(terms).length ? { terms } : {}),
          ...(/^# .* \| # /.test(text) ? { plural: pluralForms(locale).join(', ') } : {}),
          translation: '',
        }
      }),
      search: TOOLS.filter((t) => !phrases[t.slug]).map((t) => ({ slug: t.slug, name: t.title, english: t.keywords, phrases: [] })),
    })
    console.log(`${locale.code}: ${todo.length} texts to translate, ${unused.length} unused${args.includes('--prune') ? ' and dropped' : ''} (${list(locale.code)})`)
  }
}

function save() {
  let refused = 0
  for (const locale of locales.filter((l) => fs.existsSync(list(l.code)))) {
    const { texts, search } = JSON.parse(fs.readFileSync(list(locale.code), 'utf8'))
    const messages = loadMessages(locale.code)
    const phrases = loadKeywords(locale.code)
    const left = []
    for (const { refused: _, ...entry } of texts) {
      const reason = fault(entry.text, entry.translation, locale)
      if (reason) left.push({ ...entry, refused: reason })
      else messages[idOf(entry.text)] = entry.translation.trim()
    }
    const open = []
    for (const entry of search) {
      const clean = [...new Set(entry.phrases.map((p) => p.trim().toLowerCase()))].filter((p) => p && p.length < 60 && !p.includes('|'))
      if (clean.length > 1) phrases[entry.slug] = clean.slice(0, 8)
      else open.push(entry)
    }
    saveMessages(locale.code, messages)
    saveKeywords(locale.code, phrases)
    write(locale.code, { texts: left, search: open })
    refused += left.length + open.length
    console.log(`${locale.code}: ${texts.length - left.length} texts and ${search.length - open.length} tools saved, ${left.length + open.length} left`)
    for (const e of left.slice(0, 5)) console.log(`   ${e.refused}: ${JSON.stringify(e.text.slice(0, 100))}`)
  }
  process.exitCode = refused ? 1 : 0
}
