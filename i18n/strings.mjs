/**
 * Which messages belong to which tool. Reads all source files once: the messages of each file
 * (./ast.mjs), what each file imports, and the component names used in .astro files. A page then
 * gets the messages of its own tools and of the site's search, and no others.
 */
import fs from 'node:fs'
import path from 'node:path'
import { transform } from './ast.mjs'

const EXT = ['', '.ts', '.tsx', '.astro', '/index.ts', '/index.tsx']
/** Code that runs on every page. */
const EVERYWHERE = ['src/components/site/palette-mount.tsx', 'src/components/site/search/drop-mount.tsx', 'src/components/site/motion.ts', 'src/components/site/Header.astro', 'src/components/site/ShareBar.astro']
/** Holds no interface text, or only text that the pages print themselves. */
export const SKIP = /^src\/(?:data|worker|lib\/tools|lib\/i18n)\/|^src\/lib\/(?:facts|search\/(?:synonyms|build))\.ts$|^src\/lib\/files\/pdf\/(?:archival|paint)\/|^src\/lib\/files\/pdf\/(?:booklet|objects|repair|running-text|skew|split-size|web\/(?:book|collect|frame|mhtml|paginate|prepare|sources))\.ts$|\.d\.ts$/

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`
    if (e.isDirectory()) yield* walk(p)
    else if (/\.(?:tsx?|astro)$/.test(e.name)) yield p
  }
}

/** Client scripts of an .astro file, as one TypeScript source. */
const scriptsOf = (source) => [...source.matchAll(/<script(?![^>]*(?:is:inline|type=))[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n')

/** `strict` is off in the dev server: a file that is half written must not stop it. */
export function readStrings(root = process.cwd(), { strict = true } = {}) {
  const abs = (f) => path.join(root, f)
  const files = [...walk(abs('src'))].map((f) => path.relative(root, f).split(path.sep).join('/')).sort()
  const known = new Set(files)
  const resolve = (from, spec) => {
    const base = spec.startsWith('@/') ? `src/${spec.slice(2)}` : spec.startsWith('.') ? path.posix.join(path.posix.dirname(from), spec) : null
    if (!base) return null
    for (const e of EXT) if (known.has(base + e)) return base + e
    return null
  }
  // Slugs of all tools, from the registry source: data under a slug belongs to that tool only.
  const slugs = new Set()
  for (const f of files) if (f.startsWith('src/lib/tools/')) for (const m of fs.readFileSync(abs(f), 'utf8').matchAll(/\bslug: '([a-z0-9-]+)'/g)) slugs.add(m[1])

  const nodes = new Map()
  for (const f of files) {
    const source = fs.readFileSync(abs(f), 'utf8')
    const code = f.endsWith('.astro') ? scriptsOf(source) : source
    /** Code that runs in the browser with this file. */
    const imports = new Set()
    /** Other .astro files that this one renders. */
    const parts = new Set()
    const names = new Map()
    for (const m of source.matchAll(/(?:^|[;\n])\s*(?:import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s+['"]([^'"]+)['"]|new URL\(\s*['"]([^'"]+)['"]/g)) {
      const target = m[1] ? null : resolve(f, m[3] ?? m[4] ?? m[5] ?? m[6])
      if (!target) continue
      if (!f.endsWith('.astro')) imports.add(target)
      else if (target.endsWith('.astro')) parts.add(target)
      else if (code.includes(m[0].trim())) imports.add(target)
      const name = /^(\w+)/.exec(m[2] ?? '')?.[1]
      if (name && f.endsWith('.astro')) names.set(name, target)
    }
    let messages = []
    if (!SKIP.test(f) && code.trim()) {
      try {
        messages = transform(f.endsWith('.astro') ? `${f}.ts` : f, code, { slugs }).messages
      } catch (e) {
        if (strict) throw e
      }
    }
    nodes.set(f, { imports: SKIP.test(f) ? [] : [...imports], parts: [...parts], names, messages })
  }

  const closures = { imports: new Map(), parts: new Map() }
  const closure = (start, along = 'imports') => {
    const known = closures[along].get(start)
    if (known) return known
    const seen = new Set()
    const queue = [start]
    while (queue.length) {
      const f = queue.pop()
      if (seen.has(f) || !nodes.has(f)) continue
      seen.add(f)
      queue.push(...nodes.get(f)[along])
    }
    closures[along].set(start, seen)
    return seen
  }

  const textsOf = (set, slug) => {
    const texts = new Set()
    for (const f of set) for (const m of nodes.get(f).messages) if (!m.slug || !slug || m.slug === slug) texts.add(m.text)
    return texts
  }
  const everywhere = new Set(EVERYWHERE.filter((f) => nodes.has(f)).flatMap((f) => [...closure(f)]))

  /** Component name in a page's .astro files -> files with its code. */
  const components = new Map()
  for (const [f, node] of nodes)
    for (const [name, target] of node.names) {
      if (target.endsWith('.astro')) continue
      if (!components.has(name)) components.set(name, new Set())
      components.get(name).add(JSON.stringify([f, target]))
    }

  return {
    nodes,
    /** Every message of the tools: text -> { kind, files }. */
    all() {
      const out = new Map()
      for (const [f, node] of nodes)
        for (const m of node.messages) {
          const e = out.get(m.text) ?? { kind: m.kind, files: new Set() }
          if (m.kind !== 'data') e.kind = m.kind
          e.files.add(f)
          out.set(m.text, e)
        }
      return out
    },
    /**
     * Files whose code runs on a page.
     * @param {string} entry page file, for example src/pages/merge-pdf.astro
     * @param {string[]} islands component names of the page's islands
     */
    filesFor(entry, islands) {
      const files = new Set(everywhere)
      const reach = closure(entry, 'parts')
      for (const name of islands)
        for (const pair of components.get(name) ?? []) {
          const [from, target] = JSON.parse(pair)
          if (reach.has(from)) for (const f of closure(target)) files.add(f)
        }
      for (const f of reach) for (const g of closure(f)) files.add(g)
      return files
    },
    /** Texts that a page can show from its scripts; `slug` is the tool of the page, or "". */
    forPage(entry, islands, slug) {
      return textsOf(this.filesFor(entry, islands), slug)
    },
  }
}
