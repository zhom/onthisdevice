/**
 * Answers for an address without a page: a redirect when the address names one page in other
 * words, else the 404 page with the most similar pages. A client that does not ask for HTML
 * (curl, an agent) gets the list as markdown.
 */
import { splitPath } from '../lib/i18n/locales.ts'
import { ORIGIN, accepts, isRead, markdownResponse, readJson } from './markdown.ts'
import { markdownPath, namesPath, pageOf, wordsPath } from './pack.ts'
import type { Assets } from './pack.ts'
import { keyOf, similarPages, wordsOf } from './similar.ts'
import type { Names, PageEntry, Words } from './similar.ts'

const LIMIT = 10
/** Files that a page loads: a missing one has no similar page. */
const FILE = /^\/(?:_astro|_md|api|data|ffmpeg|fonts|icons|licenses|models|ocr|og|ort)\/|\.(?!(?:md|html?)$)\w+$/

const escape = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const row = ([path, title, line]: PageEntry): string =>
  `<li><a href="${escape(path)}" class="row-link group"><span class="min-w-0"><span class="block text-[1rem] leading-snug font-[650] text-foreground">${escape(title)}</span><span class="mt-1 line-clamp-2 block text-[0.875rem] leading-snug text-muted-foreground">${escape(line)}</span></span></a></li>`

/** Fills the empty list of src/pages/404.astro. */
export const withSimilar = (html: string, similar: PageEntry[]): string =>
  html.replace(/(<section[^>]*?\sdata-similar)\s+hidden(?:="")?([\s\S]*?<ul[^>]*>)/, (_, start: string, rest: string) => start + rest + similar.map(row).join(''))

function asMarkdown(pathname: string, similar: PageEntry[]): string {
  return [
    '# Page not found',
    `There is no page at ${ORIGIN}${pathname} (status 404).`,
    ...(similar.length ? ['Similar pages:', similar.map(([path, title, line]) => `- [${title}](${ORIGIN}${path}): ${line}`).join('\n')] : []),
    `Every page is listed at ${ORIGIN}/llms.txt. Add .md to a page address to get the page as markdown.`,
    '',
  ].join('\n\n')
}

/** @param response the 404 answer of the static files */
export async function answerMissing(request: Request, env: { ASSETS: Assets }, response: Response): Promise<Response> {
  const url = new URL(request.url)
  let pathname: string
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    return response
  }
  const { locale, path } = splitPath(pathname)
  if (!isRead(request)) return response
  const asked = pageOf(path)
  const named = pathname.endsWith('.md')
  const asText = named || !accepts(request, 'text/html')
  const notFound = (similar: PageEntry[]) => markdownResponse(request, asMarkdown(url.pathname, similar), 404, { 'cache-control': 'no-store' })
  if (FILE.test(path)) return asText ? notFound([]) : response

  const key = keyOf(wordsOf(asked))
  const names = await readJson<Names>(env.ASSETS, request, namesPath(locale.code, key))
  if (names && Object.hasOwn(names, key)) {
    const to = named ? markdownPath(names[key]) : names[key]
    // Not for ever: a page with this address can come later.
    return new Response(null, { status: 301, headers: { location: to + url.search, 'cache-control': 'public, max-age=86400' } })
  }

  const words = await readJson<Words>(env.ASSETS, request, wordsPath(locale.code))
  const similar = words ? similarPages(words, asked, LIMIT) : []
  if (asText) return notFound(similar)
  if (!similar.length || request.method === 'HEAD') return response
  const headers = new Headers(response.headers)
  headers.delete('etag')
  headers.delete('content-length')
  return new Response(withSimilar(await response.text(), similar), { status: 404, headers })
}
