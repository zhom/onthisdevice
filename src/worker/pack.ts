/**
 * How the build stores the markdown copies of the pages, and how the Worker finds one.
 *
 * The host takes 20,000 files and the site has a page in 11 languages for each tool, so a .md file
 * for each page does not fit. scripts/markdown.mjs packs them: /_md/<language>/<shard>.json holds
 * { "<page path>": "<markdown>" }. The names and words files find the page for a wrong address.
 */
import { splitPath } from '../lib/i18n/locales.ts'

/** The static files of the build, as the Worker reads them. */
export interface Assets {
  fetch(request: Request): Promise<Response>
}

/** Files per language. The Worker has 10 ms for a request, so it parses a small file each time. */
const SHARDS = 32
const NAME_SHARDS = 8

/** FNV-1a: the same short hash in the build and in the Worker. */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return h >>> 0
}

export const shardPath = (page: string): string => `/_md/${splitPath(page).locale.code}/${hash(page) % SHARDS}.json`

/** @param key from keyOf in ./similar.ts */
export const namesPath = (language: string, key: string): string => `/_md/${language}/names-${hash(key) % NAME_SHARDS}.json`
export const wordsPath = (language: string): string => `/_md/${language}/words.json`

/** The address of the markdown copy: "/merge-pdf.md", and "/index.md" for the home page. */
export const markdownPath = (page: string): string => (page === '/' ? '/index.md' : `${page}.md`)

/** The page that a markdown address belongs to. */
export function pageOf(pathname: string): string {
  return pathname.replace(/\.md$/, '').replace(/\/(?:index)?$/, '') || '/'
}
