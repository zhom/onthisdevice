import { serveJobs } from '../jobs'
import { parseHar, sanitizeHar, type Removal, type RuleId } from './sanitize'

export interface HarRequest {
  file: Blob
  rules: RuleId[]
  words: string[]
}

export interface HarResponse {
  blob: Blob
  removals: Removal[]
  requests: number
  hosts: string[]
}

serveJobs<HarRequest, HarResponse>(async ({ file, rules, words }) => {
  const { har, ...rest } = sanitizeHar(parseHar(await file.text()), new Set(rules), words)
  return { ...rest, blob: new Blob([JSON.stringify(har, null, 2)], { type: 'application/json' }) }
})
