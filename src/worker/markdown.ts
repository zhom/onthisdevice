/**
 * The markdown copy of a page, at its address plus ".md" or for a request that accepts
 * text/markdown. The build packs the copies (scripts/markdown.mjs).
 */
import { pageOf, shardPath } from './pack.ts'
import type { Assets } from './pack.ts'

export const ORIGIN = 'https://onthisdevice.com'

export const accepts = (request: Request, type: string): boolean => (request.headers.get('accept') ?? '').toLowerCase().includes(type)

export const isRead = (request: Request): boolean => request.method === 'GET' || request.method === 'HEAD'

/** A JSON file of the build, or null when this build does not have it. */
export async function readJson<T>(assets: Assets, request: Request, path: string): Promise<T | null> {
  const response = await assets.fetch(new Request(new URL(path, request.url)))
  return response.ok ? ((await response.json()) as T) : null
}

export function markdownResponse(request: Request, text: string, status: number, headers: Record<string, string> = {}): Response {
  return new Response(request.method === 'HEAD' ? null : text, {
    status,
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'x-content-type-options': 'nosniff', vary: 'Accept', ...headers },
  })
}

export async function markdownCopy(request: Request, env: { ASSETS: Assets }): Promise<Response | null> {
  if (!isRead(request)) return null
  const { pathname } = new URL(request.url)
  const named = pathname.endsWith('.md')
  if (!named && (/\.\w+$/.test(pathname) || !accepts(request, 'text/markdown'))) return null
  const page = pageOf(pathname)
  const pages = await readJson<Record<string, string>>(env.ASSETS, request, shardPath(page))
  if (!pages || !Object.hasOwn(pages, page)) return null
  return markdownResponse(request, pages[page], 200, {
    'cache-control': 'public, max-age=0, must-revalidate',
    link: `<${ORIGIN}${page}>; rel="canonical"`,
  })
}
