/**
 * Visit counts for Micaforge: the page views that src/lib/analytics.ts sends, and the fetches of
 * crawlers and AI agents, which run no script. Nothing a visitor sends is passed on as it came:
 * each count is built again from the few short fields below, so it has no room for a file.
 */
import { Micaforge, isAgent } from '@micaforge/sdk-server'
import type { TrackEvent } from '@micaforge/sdk-server'

/** The path that the Micaforge browser script posts to. */
const COUNT_PATH = '/api/track'
const MAX_BYTES = 2048

const SITE_ID = 61
const HOST = 'https://api.micaforge.com'

/** One client for each request: the send must end inside the request that started it. */
const clientFor = (ingestKey: string) =>
  new Micaforge({ host: HOST, siteId: SITE_ID, ingestKey, retries: 0, flushOnExit: false, logger: null })

const matching = (value: unknown, pattern: RegExp): string | undefined =>
  typeof value === 'string' && pattern.test(value) ? value : undefined

const between = (value: unknown, max: number): number | undefined =>
  typeof value === 'number' && value > 0 ? Math.min(Math.round(value), max) : undefined

function urlOf(value: unknown): URL | null {
  return typeof value === 'string' ? URL.parse(value) : null
}

/** The count in a posted body, or null when it is not one from a page of this site. */
export function parseVisit(body: string, hostname: string): TrackEvent | null {
  let data: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(body)
    if (typeof parsed !== 'object' || parsed === null) return null
    data = parsed as Record<string, unknown>
  } catch {
    return null
  }
  const kind = data.t
  if (kind !== 'pageview' && kind !== 'engagement') return null
  const page = urlOf(data.u)
  const pathname = matching(page?.pathname, /^\/[\w./-]{0,200}$/)
  if (page?.hostname !== hostname || !pathname) return null
  const from = urlOf(data.r)
  return {
    kind,
    hostname,
    pathname,
    referrer: from && /^https?:$/.test(from.protocol) ? (from.origin + from.pathname).slice(0, 300) : undefined,
    language: matching(data.l, /^[\w-]{2,20}$/),
    timezone: matching(data.tz, /^[\w+/-]{1,64}$/),
    durationMs: between(data.d, 86_400_000),
    scrollPct: between(data.sc, 100),
    automation: between(data.a, 255),
  }
}

/** Answers the browser count, or returns null for every other request. */
export async function countVisit(
  request: Request,
  ingestKey: string | undefined,
  waitUntil: (work: Promise<unknown>) => void,
): Promise<Response | null> {
  const url = new URL(request.url)
  if (url.pathname !== COUNT_PATH) return null
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } })
  if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403 })
  const size = Number(request.headers.get('content-length') ?? Number.POSITIVE_INFINITY)
  if (!(size <= MAX_BYTES)) return new Response(null, { status: 413 })

  const visit = parseVisit(await request.text(), url.hostname)
  if (!visit) return new Response(null, { status: 400 })
  if (ingestKey) {
    const client = clientFor(ingestKey)
    client.track({
      ...visit,
      userAgent: request.headers.get('user-agent') ?? undefined,
      ip: request.headers.get('cf-connecting-ip') ?? undefined,
      headers: {
        accept: request.headers.get('accept') ?? undefined,
        acceptLanguage: request.headers.get('accept-language') ?? undefined,
        secFetchMode: request.headers.get('sec-fetch-mode') ?? undefined,
        secChUa: request.headers.get('sec-ch-ua') ?? undefined,
      },
    })
    waitUntil(client.flush())
  }
  return new Response(null, { status: 204 })
}

/** Counts the fetch of a crawler or an AI agent, with the status it got. */
export function countAgent(
  request: Request,
  response: Response,
  startedAt: number,
  ingestKey: string | undefined,
  waitUntil: (work: Promise<unknown>) => void,
): void {
  const userAgent = request.headers.get('user-agent') ?? ''
  if (!ingestKey || !isAgent(userAgent)) return
  const url = new URL(request.url)
  const client = clientFor(ingestKey)
  client.agentHit({
    timestamp: startedAt,
    userAgent,
    method: request.method,
    hostname: url.hostname,
    pathname: url.pathname,
    status: response.status,
    durationMs: Date.now() - startedAt,
    contentType: response.headers.get('content-type') ?? undefined,
    ip: request.headers.get('cf-connecting-ip') ?? undefined,
  })
  waitUntil(client.flush())
}
