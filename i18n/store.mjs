/**
 * The translations on disk: i18n/messages/<code>.json maps the id of an English text to its
 * translation, and i18n/keywords/<code>.json maps a tool's slug to phrases people search for.
 * The id is a hash of the English text, so a changed text has no translation until
 * scripts/i18n/translate.mjs makes one, and the page shows the English text until then.
 *
 * i18n/fixed.json holds translations chosen by a person, by their English text. They win over the
 * messages, and the scripts never change them: correct a translation there.
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const idOf = (text) => createHash('sha256').update(text).digest('base64url').slice(0, 9)

const file = (root, kind, code) => path.join(root, 'i18n', kind, `${code}.json`)
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {})
export const loadMessages = (code, root = process.cwd()) => read(file(root, 'messages', code))
export const loadKeywords = (code, root = process.cwd()) => read(file(root, 'keywords', code))

/** Texts with a translation chosen by a person: English text -> translation. */
export function loadFixed(code, root = process.cwd()) {
  const all = read(path.join(root, 'i18n', 'fixed.json'))
  return Object.fromEntries(Object.entries(all).flatMap(([text, by]) => (by[code] ? [[text, by[code]]] : [])))
}

/** One entry per line, sorted, so a change shows as a small diff. */
function save(f, data) {
  const lines = Object.keys(data)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${JSON.stringify(data[k])}`)
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(`${f}.new`, `{\n${lines.join(',\n')}\n}\n`)
  fs.renameSync(`${f}.new`, f)
}
export const saveMessages = (code, data, root = process.cwd()) => save(file(root, 'messages', code), data)
export const saveKeywords = (code, data, root = process.cwd()) => save(file(root, 'keywords', code), data)
