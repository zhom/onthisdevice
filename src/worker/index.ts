/**
 * The Worker in front of the static files. It never receives a file: it answers GET and HEAD from
 * dist/, and its one POST path takes a visit count of 2 KB at most (visits.ts).
 * `run_worker_first` in wrangler.jsonc names the paths that go through it.
 */
import { markdownCopy } from './markdown.ts'
import { answerMissing } from './missing.ts'
import { countAgent, countVisit } from './visits.ts'

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  /** Signs the counts for Micaforge. Without it, nothing is counted. */
  MICAFORGE_INGEST_KEY?: string
}

/** Answers a request, or returns null to leave it to the next handler and then to the static files. */
export type Handler = (request: Request, env: Env) => Response | null | Promise<Response | null>

const handlers: readonly Handler[] = [markdownCopy]

async function respond(request: Request, env: Env): Promise<Response> {
  for (const handler of handlers) {
    const response = await handler(request, env)
    if (response) return response
  }
  const response = await env.ASSETS.fetch(request)
  return response.status === 404 ? answerMissing(request, env, response) : response
}

export default {
  async fetch(request: Request, env: Env, context: { waitUntil(work: Promise<unknown>): void }): Promise<Response> {
    const startedAt = Date.now()
    const waitUntil = context.waitUntil.bind(context)
    const counted = await countVisit(request, env.MICAFORGE_INGEST_KEY, waitUntil)
    if (counted) return counted
    const response = await respond(request, env)
    countAgent(request, response, startedAt, env.MICAFORGE_INGEST_KEY, waitUntil)
    return response
  },
}
