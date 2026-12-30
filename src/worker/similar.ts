/**
 * Finds the page that a wrong address means. Assistants and people make up addresses from the
 * name of a job ("/combine-pdf", "/pdf-merge"), and the search words of the tools know most of them.
 *
 * The build makes the index (`directoryOf`, called by scripts/markdown.mjs), because the Worker has
 * 10 ms for a request.
 */

/** Words that say nothing about the job. */
const FILLER = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'of', 'in', 'my', 'your', 'online', 'free', 'tool', 'app', 'web', 'best', 'how'])
/** Two words for one thing, after the plural is gone. */
const SAME = new Map([['jpeg', 'jpg'], ['lb', 'pound'], ['lbs', 'pound'], ['yml', 'yaml'], ['tif', 'tiff'], ['kilogram', 'kg'], ['bg', 'background']])

const single = (word: string): string => {
  if (word.length < 4 || !/[a-z]s$/.test(word) || word.endsWith('ss')) return word
  return word.replace(/(ch|sh|x)es$|s$/, '$1')
}

/** The words of an address or a name: "/Merge_PDFs.html" is merge, pdf. */
export function wordsOf(text: string): string[] {
  const words = text
    .toLowerCase()
    // Addresses are often typed without accents: "zusammenfügen" is "zusammenfugen".
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(/\.(?:md|html?)$/, '')
    // "jpg2pdf" is "jpg to pdf".
    .replace(/(\p{L})2(?=\p{L})/gu, '$1 to ')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => SAME.get(single(w)) ?? single(w))
  const useful = words.filter((w) => !FILLER.has(w))
  return useful.length ? useful : words
}

/** The same for every order of the words, except around "to": pdf-to-jpg is not jpg-to-pdf. */
export function keyOf(words: string[]): string {
  const at = words.indexOf('to')
  if (at < 0) return [...words].sort().join(' ')
  const side = (list: string[]) => list.filter((w) => w !== 'convert' && w !== 'converter').sort().join(' ')
  return `${side(words.slice(0, at))}>${side(words.slice(at + 1))}`
}

/** A page of the 404 list: path, title, one line. */
export type PageEntry = [path: string, title: string, line: string]

/** Key of an address or a name, to the path of the one page that has it. */
export type Names = Record<string, string>

export interface Words {
  /** Each page, with the weight of the words in its address. */
  pages: [...PageEntry, number][]
  /** What a word tells (rare words more), the pages with it in the address, and those with it in a name. */
  words: Record<string, [weight: number, address: number[], name: number[]]>
}

const lastPart = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

/** @param entries every page with its other names, such as the search words of a tool */
export function directoryOf(entries: { page: PageEntry; names: string[] }[]): { names: Names; words: Words } {
  const byAddress = new Map<string, string | null>()
  const byTitle = new Map<string, string | null>()
  const byName = new Map<string, string | null>()
  const found = new Map<string, { address: number[]; name: number[] }>()
  const put = (map: Map<string, string | null>, words: string[], path: string) => {
    const key = keyOf(words)
    map.set(key, map.has(key) && map.get(key) !== path ? null : path)
  }
  const addresses = entries.map(({ page: [path, title], names }, i) => {
    const address = new Set(wordsOf(lastPart(path)))
    const named = new Set<string>()
    put(byAddress, wordsOf(lastPart(path)), path)
    put(byTitle, wordsOf(title), path)
    for (const name of names) put(byName, wordsOf(name), path)
    for (const name of [title, ...names]) for (const w of wordsOf(name)) named.add(w)
    for (const w of new Set([...address, ...named])) {
      if (!found.has(w)) found.set(w, { address: [], name: [] })
      found.get(w)?.[address.has(w) ? 'address' : 'name'].push(i)
    }
    return address
  })
  const weightOf = (w: string): number => {
    const { address = [], name = [] } = found.get(w) ?? {}
    return Math.round(100 * Math.log(1 + entries.length / (address.length + name.length)))
  }
  const names: Names = {}
  // The address wins over the title, and the title over a search word. A key that two pages share
  // names neither.
  for (const map of [byName, byTitle, byAddress]) for (const [key, path] of map) if (path) names[key] = path
  return {
    names,
    words: {
      pages: entries.map(({ page }, i) => [...page, [...addresses[i]].reduce((sum, w) => sum + weightOf(w), 0)]),
      words: Object.fromEntries([...found].map(([w, { address, name }]) => [w, [weightOf(w), address, name]])),
    },
  }
}

/** Letters to change, add, drop or swap to get from one word to the other; stops above `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let before: number[] = []
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? before[j - 2] + 1 : max + 1
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), swap)
    }
    if (Math.min(...next) > max) return max + 1
    before = row
    row = next
  }
  return row[b.length]
}

/** A misspelled word becomes the closest word that a page uses. */
function spelled(words: Words['words'], word: string): string {
  if (Object.hasOwn(words, word) || word.length < 4) return word
  const max = word.length < 7 ? 1 : 2
  let best = word
  let least = max + 1
  for (const known in words) {
    if (known[0] !== word[0]) continue
    const d = distance(word, known, max)
    if (d < least) [best, least] = [known, d]
  }
  return best
}

/** Pages that share words with the address, the closest first. */
export function similarPages({ pages, words }: Words, address: string, limit: number): PageEntry[] {
  const wanted = [...new Set(wordsOf(address).filter((w) => w !== 'to').map((w) => spelled(words, w)))].filter((w) => Object.hasOwn(words, w))
  const total = wanted.reduce((sum, w) => sum + words[w][0], 0)
  const hits = new Map<number, { hit: number; address: number }>()
  for (const w of wanted) {
    const [weight, inAddress, inName] = words[w]
    const add = (i: number, hit: number, own: number) => {
      const at = hits.get(i) ?? { hit: 0, address: 0 }
      hits.set(i, { hit: at.hit + hit, address: at.address + own })
    }
    for (const i of inAddress) add(i, weight, weight)
    for (const i of inName) add(i, weight * 0.7, 0)
  }
  return [...hits]
    // One word in common is not enough when the address has more.
    .filter(([, { hit }]) => hit >= total * 0.4)
    .map(([i, { hit, address: own }]) => ({ page: pages[i], score: hit / (total + (pages[i][3] - own) * 0.3) }))
    .sort((a, b) => b.score - a.score || a.page[0].length - b.page[0].length)
    .slice(0, limit)
    .map(({ page: [path, title, line] }) => [path, title, line])
}
