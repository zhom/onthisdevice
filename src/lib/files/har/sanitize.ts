/**
 * Takes secrets out of a HAR file (a browser's record of network traffic) and lists what was
 * removed. The structure stays valid, so support tools still open the file.
 */
import { UserError } from '../jobs'

export type RuleId = 'cookies' | 'auth' | 'query' | 'request-body' | 'response-body' | 'tokens' | 'ip'

export const RULES: { id: RuleId; label: string; hint: string; on: boolean }[] = [
  { id: 'cookies', label: 'Cookies', hint: 'Cookie and Set-Cookie headers and the cookie lists. They can sign someone in as you.', on: true },
  { id: 'auth', label: 'Authorization headers', hint: 'Authorization, API key, CSRF and session headers.', on: true },
  { id: 'query', label: 'Secret values in addresses', hint: 'Parameters such as token, code, key and password. Other parameters stay.', on: true },
  { id: 'tokens', label: 'Tokens and emails anywhere else', hint: 'JWTs, known API keys, bearer tokens and email addresses in all remaining text.', on: true },
  { id: 'request-body', label: 'Everything that was sent', hint: 'Form fields, passwords and JSON that the browser sent.', on: true },
  { id: 'response-body', label: 'Everything that was received', hint: 'The content of pages and API answers. The size and the type stay.', on: true },
  { id: 'ip', label: 'IP addresses', hint: 'The server addresses, and client addresses in headers.', on: false },
]

export interface Removal {
  rule: RuleId
  /** Where it was, such as "Cookie" or "access_token". */
  name: string
  count: number
  /** Sites it belonged to. */
  hosts: string[]
}

export interface HarResult {
  har: unknown
  removals: Removal[]
  requests: number
  hosts: string[]
}

export const MARK = '[removed]'

const COOKIE_HEADERS = new Set(['cookie', 'set-cookie', 'cookie2', 'set-cookie2'])
const AUTH_HEADER = /^(authorization|proxy-authorization|www-authenticate|authentication-info|.*(api-?key|apikey|access-?key|secret|token|session|csrf|xsrf|signature|credential|password|auth-?key|x-auth|jwt|sid).*|x-amz-security-token|x-goog-iap.*|cf-access-.*)$/i
/** Headers that match by a part of their name and hold no secret. */
const SAFE_HEADERS = new Set(['sec-websocket-version', 'access-control-allow-credentials', 'content-security-policy'])
const IP_HEADERS = new Set(['x-forwarded-for', 'x-real-ip', 'forwarded', 'cf-connecting-ip', 'true-client-ip', 'x-client-ip'])
export const SECRET_PARAM = /^(.*(token|secret|passw(or)?d|pwd|api_?-?key|apikey|access_?-?key|signature|session|credential|jwt|csrf|xsrf|otp|pin_?code|private_?key).*|code|state|nonce|key|sig|sid|auth|authorization|hash|ticket|assertion|samlresponse|samlrequest|relaystate|client_assertion|code_verifier|code_challenge|refresh|x-amz-.*|x-goog-.*|email|e-?mail|login|user(name)?|phone)$/i

const PATTERNS: { name: string; re: RegExp }[] = [
  { name: 'JWT', re: /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g },
  { name: 'Bearer token', re: /\b(?:Bearer|Basic)\s+[\w.~+/=-]{12,}/g },
  { name: 'Private key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
  { name: 'AWS key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { name: 'Google key', re: /\bAIza[\w-]{35}\b|\bya29\.[\w-]{20,}/g },
  { name: 'GitHub token', re: /\bgh[pousr]_\w{36,}\b|\bgithub_pat_\w{40,}\b/g },
  { name: 'Slack token', re: /\bxox[abcdeprs]-[\w-]{10,}/g },
  { name: 'Stripe key', re: /\b(?:sk|rk|pk)_(?:live|test)_\w{16,}\b/g },
  { name: 'OpenAI or Anthropic key', re: /\bsk-(?:ant-|proj-)?[\w-]{20,}/g },
  { name: 'Email address', re: /\b[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi },
]
const IPV4 = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObject) : [])

function hostOf(url: unknown): string {
  try {
    return new URL(String(url)).host
  } catch {
    return ''
  }
}

export function parseHar(text: string): Json {
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\ufeff/, ''))
  } catch {
    throw new UserError('This file is not valid JSON. It may be cut off. Export the HAR file from the browser again.')
  }
  if (!isObject(data) || !isObject(data.log) || !Array.isArray(data.log.entries)) throw new UserError('This JSON file is not a HAR file. A HAR file has a log with a list of entries.')
  return data
}

/** Changes `data` in place and returns it with the list of removals. */
export function sanitizeHar(data: Json, rules: ReadonlySet<RuleId>, extraWords: readonly string[] = []): HarResult {
  const found = new Map<string, { removal: Removal; hosts: Set<string> }>()
  const hosts = new Set<string>()
  let host = ''
  const note = (rule: RuleId, name: string, count = 1) => {
    if (count === 0) return
    const id = `${rule}\n${name.toLowerCase()}`
    let entry = found.get(id)
    if (!entry) {
      entry = { removal: { rule, name, count: 0, hosts: [] }, hosts: new Set() }
      found.set(id, entry)
    }
    entry.removal.count += count
    if (host) entry.hosts.add(host)
  }
  const extras = extraWords.map((w) => w.trim()).filter((w) => w.length > 0)

  /** Rules for free text. They run on every string that is left at the end. */
  const cleanText = (text: string): string => {
    let out = text
    if (rules.has('tokens')) {
      for (const { name, re } of PATTERNS) {
        out = out.replace(re, () => {
          note('tokens', name)
          return MARK
        })
      }
    }
    if (rules.has('ip')) {
      out = out.replace(IPV4, () => {
        note('ip', 'IP address')
        return MARK
      })
    }
    for (const word of extras) {
      const parts = out.split(word)
      if (parts.length > 1) {
        note('tokens', 'Your own words', parts.length - 1)
        out = parts.join(MARK)
      }
    }
    return out
  }

  /** Replaces secret parameters by name and leaves the rest of the address as it was written. */
  const cleanUrl = (value: string): string => {
    let out = value
    if (rules.has('query')) {
      out = out.replace(/([?&#;])([^=&#;?]+)=([^&#;]*)/g, (all, start: string, name: string, secret: string) => {
        let plain = name
        try {
          plain = decodeURIComponent(name)
        } catch {
          // The name stays as it is written.
        }
        if (secret === '' || secret === MARK || !SECRET_PARAM.test(plain)) return all
        note('query', plain)
        return `${start}${name}=${MARK}`
      })
      out = out.replace(/^([a-z][a-z0-9+.-]*:\/\/)([^/@?#]+)@/i, (all, scheme: string, user: string) => {
        if (user === MARK) return all
        note('query', 'User name in the address')
        return `${scheme}${MARK}@`
      })
    }
    return out
  }

  const cleanHeaders = (headers: unknown) => {
    for (const h of list(headers)) {
      const name = String(h.name ?? '')
      const lower = name.toLowerCase()
      const value = String(h.value ?? '')
      if (value === '') continue
      if (COOKIE_HEADERS.has(lower)) {
        if (!rules.has('cookies')) continue
        note('cookies', name)
        h.value = MARK
      } else if (IP_HEADERS.has(lower)) {
        if (!rules.has('ip')) continue
        note('ip', name)
        h.value = MARK
      } else if (AUTH_HEADER.test(name) && !SAFE_HEADERS.has(lower)) {
        if (!rules.has('auth')) continue
        note('auth', name)
        h.value = MARK
      } else if (/^(referer|location|origin|content-location|:path)$/i.test(name)) h.value = cleanUrl(value)
    }
  }

  const cleanCookies = (holder: Json) => {
    const cookies = list(holder.cookies)
    if (!rules.has('cookies') || cookies.length === 0) return
    note('cookies', 'Cookie list', cookies.length)
    // The names say which cookies were set and are safe. The values are the secret.
    holder.cookies = cookies.map((c) => ({ ...c, value: MARK }))
  }

  const log = data.log as Json
  const entries = list(log.entries)
  const visited: string[] = []
  for (const entry of entries) {
    const request = isObject(entry.request) ? entry.request : {}
    const response = isObject(entry.response) ? entry.response : {}
    host = hostOf(request.url)
    if (host) hosts.add(host)
    visited.push(host)
    if (typeof request.url === 'string') request.url = cleanUrl(request.url)
    if (typeof response.redirectURL === 'string') response.redirectURL = cleanUrl(response.redirectURL)
    cleanHeaders(request.headers)
    cleanHeaders(response.headers)
    cleanCookies(request)
    cleanCookies(response)
    if (rules.has('query')) {
      // The address above was counted already, so this copy is not counted again.
      for (const q of list(request.queryString)) if (String(q.value ?? '') !== '' && SECRET_PARAM.test(String(q.name ?? ''))) q.value = MARK
    }
    const post = isObject(request.postData) ? request.postData : null
    if (post) {
      if (rules.has('request-body')) {
        note('request-body', String(post.mimeType || 'Request body').split(';')[0])
        if (post.text !== undefined) post.text = MARK
        if (Array.isArray(post.params)) post.params = list(post.params).map((p) => ({ ...p, value: MARK, ...(p.fileName !== undefined ? { fileName: MARK } : {}) }))
        // Some browsers add their own copies of the body.
        for (const key of Object.keys(post)) if (key.startsWith('_')) delete post[key]
      }
    }
    const content = isObject(response.content) ? response.content : null
    if (content && typeof content.text === 'string' && content.text !== '' && rules.has('response-body')) {
      note('response-body', String(content.mimeType || 'Response body').split(';')[0])
      content.text = MARK
      delete content.encoding
    }
    // WebSocket messages are bodies too, in both directions.
    if (Array.isArray(entry._webSocketMessages) && (rules.has('request-body') || rules.has('response-body'))) {
      for (const m of list(entry._webSocketMessages)) {
        const sent = m.type === 'send'
        if (!rules.has(sent ? 'request-body' : 'response-body')) continue
        note(sent ? 'request-body' : 'response-body', 'WebSocket message')
        m.data = MARK
      }
    }
    if (rules.has('ip') && typeof entry.serverIPAddress === 'string' && entry.serverIPAddress !== '') {
      note('ip', 'Server address')
      entry.serverIPAddress = MARK
    }
  }

  // The last pass reads every string that is left, also in fields that browsers add on their own.
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') return value === MARK ? value : cleanText(/^https?:\/\//i.test(value) ? cleanUrl(value) : value)
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) value[i] = walk(value[i])
      return value
    }
    if (isObject(value)) for (const key of Object.keys(value)) value[key] = walk(value[key])
    return value
  }
  entries.forEach((entry, i) => {
    host = visited[i]
    walk(entry)
  })
  host = ''
  for (const key of Object.keys(log)) if (key !== 'entries') log[key] = walk(log[key])

  const order = RULES.map((r) => r.id)
  const removals = [...found.values()].map(({ removal, hosts: h }) => ({ ...removal, hosts: [...h].sort() })).sort((a, b) => order.indexOf(a.rule) - order.indexOf(b.rule) || b.count - a.count)
  return { har: data, removals, requests: entries.length, hosts: [...hosts].sort() }
}
