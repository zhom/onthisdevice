/**
 * All texts of the site that need a translation, with the places they appear in:
 *  - messages of the tools, from the source (i18n/strings.mjs);
 *  - messages of the pages, from an English build (i18n/html.mjs).
 */
import fs from 'node:fs'
import path from 'node:path'
import { collect } from '../../i18n/html.mjs'
import { readStrings } from '../../i18n/strings.mjs'
import { TRANSLATED } from '../../src/lib/i18n/locales.ts'

const OTHER = new Set(TRANSLATED.map((l) => l.code))

/** @returns {Map<string, { kind: 'page' | 'text' | 'plural' | 'data', at: string }>} */
export function allTexts(dist, root = process.cwd()) {
  // A list that another machine made from its own build (see the end of this file).
  if (dist.endsWith('.json')) return new Map(JSON.parse(fs.readFileSync(dist, 'utf8')))
  // Written last: without it the build stopped half way, and most page texts would be missing.
  if (!fs.existsSync(path.join(dist, 'sitemap-index.xml'))) throw new Error(`${dist} is not a complete build`)
  const texts = new Map()
  for (const [text, { kind, files }] of readStrings(root).all()) texts.set(text, { kind, at: [...files][0] })
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) {
        if (dir !== dist || !(OTHER.has(e.name) || /^(?:_astro|data|og|models|ocr|ort|ffmpeg|fonts)$/.test(e.name))) walk(p)
      } else if (e.name.endsWith('.html')) {
        const at = `/${path.relative(dist, p).replace(/(?:\/|^)index\.html$|\.html$/, '')}`
        for (const text of collect(fs.readFileSync(p, 'utf8'))) {
          const known = texts.get(text)
          if (!known) texts.set(text, { kind: 'page', at })
          else if (known.kind === 'data') known.kind = 'text'
        }
      }
    }
  }
  walk(dist)
  return texts
}

// node scripts/i18n/texts.mjs DIST FILE.json: writes the list, for `--dist FILE.json` elsewhere.
if (process.argv[1] === import.meta.filename) {
  const texts = allTexts(path.resolve(process.argv[2]))
  fs.writeFileSync(process.argv[3], JSON.stringify([...texts]))
  console.log(`${texts.size} texts`)
}
