/**
 * Reads the text of a QR code or barcode: which kind it is, its fields, and what is safe to do
 * with it. Nothing here opens anything; the page shows the result and waits for a press.
 */
import type { BarcodeFormat } from 'zxing-wasm/reader'

export type CodeKind = 'url' | 'wifi' | 'contact' | 'email' | 'phone' | 'sms' | 'place' | 'event' | 'otp' | 'product' | 'text' | 'binary'

export interface CodeField {
  id: string
  label: string
  value: string
  /** Hidden until the visitor asks for it. */
  secret?: boolean
}

export type CodeAction =
  | { type: 'open'; label: string; href: string }
  | { type: 'app'; label: string; href: string }
  | { type: 'file'; label: string; filename: string; mime: string; body: string }

export interface CodeContent {
  kind: CodeKind
  kindLabel: string
  fields: CodeField[]
  action: CodeAction | null
  /** Things to check before the action. */
  warnings: string[]
}

export const KIND_LABEL: Record<CodeKind, string> = {
  url: 'Web address',
  wifi: 'Wi-Fi network',
  contact: 'Contact',
  email: 'Email',
  phone: 'Phone number',
  sms: 'Text message',
  place: 'Place on a map',
  event: 'Calendar event',
  otp: 'Two-factor key',
  product: 'Product number',
  text: 'Text',
  binary: 'Binary data',
}

/** Hosts that only redirect, so the real address is not in the code. */
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'rb.gy', 'shorturl.at', 't.ly', 'qrco.de', 'qr.net', 'qr.io', 'l.ead.me', 'scnv.io', 's.id'])

const RETAIL = new Set<string>(['EANUPC', 'EAN13', 'EAN8', 'UPCA', 'UPCE', 'ISBN'])

const content = (kind: CodeKind, fields: CodeField[], action: CodeAction | null = null, warnings: string[] = []): CodeContent => ({
  kind,
  kindLabel: KIND_LABEL[kind],
  fields: fields.filter((f) => f.value !== ''),
  action,
  warnings,
})

/** Splits "a;b\;c" at separators that have no backslash in front. */
function splitEscaped(text: string, separator: string): string[] {
  const out: string[] = []
  let part = ''
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\' && i + 1 < text.length) {
      part += text[i] + text[++i]
    } else if (text[i] === separator) {
      out.push(part)
      part = ''
    } else part += text[i]
  }
  out.push(part)
  return out
}

const unescape = (s: string): string => s.replace(/\\(.)/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c))

/** "S:Home;T:WPA;P:pa\;ss;;" to a map. The first value of a repeated key wins. */
function keyed(body: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const part of splitEscaped(body, ';')) {
    const at = part.indexOf(':')
    if (at < 1) continue
    const key = part.slice(0, at).trim().toUpperCase()
    if (!map.has(key)) map.set(key, unescape(part.slice(at + 1)))
  }
  return map
}

function readUrl(text: string): CodeContent {
  const url = new URL(text)
  const warnings: string[] = []
  const host = url.hostname
  if (url.protocol === 'http:') warnings.push('The address uses http, so the connection is not encrypted.')
  if (host.split('.').some((label) => label.startsWith('xn--'))) warnings.push('The domain has letters outside A to Z, which can look like another domain.')
  if (url.username || url.password) warnings.push(`The part before the @ sign is a user name. The site that opens is ${host}.`)
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.startsWith('[')) warnings.push('The address is a bare IP number with no domain name.')
  if (SHORTENERS.has(host.replace(/^www\./, ''))) warnings.push('This is a link shortener. The final address is not in the code.')
  if (/\.(apk|exe|msi|dmg|pkg|scr|bat|jar|mobileconfig)$/i.test(url.pathname)) warnings.push('The address points to a program or a settings profile.')
  return content(
    'url',
    [
      { id: 'host', label: 'Site', value: host },
      { id: 'address', label: 'Address', value: text },
    ],
    { type: 'open', label: 'Open the link', href: url.href },
    warnings,
  )
}

function readWifi(text: string): CodeContent {
  const map = keyed(text.slice(5))
  const type = (map.get('T') ?? '').toUpperCase()
  const open = type === '' || type === 'NOPASS'
  const unquote = (v: string) => (/^".*"$/.test(v) && v.length > 1 ? v.slice(1, -1) : v)
  const warnings = type === 'WEP' ? ['WEP security is broken. Others can read the traffic on this network.'] : open ? ['The network has no password. Others can read traffic that is not encrypted.'] : []
  return content(
    'wifi',
    [
      { id: 'ssid', label: 'Network name', value: unquote(map.get('S') ?? '') },
      { id: 'password', label: 'Password', value: open ? '' : unquote(map.get('P') ?? ''), secret: true },
      { id: 'security', label: 'Security', value: open ? 'None' : type === 'SAE' ? 'WPA3' : type },
      { id: 'hidden', label: 'Hidden network', value: /^true$/i.test(map.get('H') ?? '') ? 'Yes' : '' },
    ],
    null,
    warnings,
  )
}

interface Property {
  name: string
  value: string
}

/** Content lines of a vCard or an iCalendar event, with folded lines joined. */
function properties(text: string): Property[] {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n')
    .flatMap((line) => {
      const at = line.indexOf(':')
      if (at < 1) return []
      const [name, ...params] = line.slice(0, at).split(';')
      let value = line.slice(at + 1)
      if (params.some((p) => /quoted-printable/i.test(p))) value = quotedPrintable(value)
      return [{ name: name.replace(/^.*\./, '').toUpperCase(), value }]
    })
}

function quotedPrintable(text: string): string {
  const bytes: number[] = []
  for (let i = 0; i < text.length; i++) {
    const hex = text[i] === '=' ? /^[0-9a-f]{2}/i.exec(text.slice(i + 1, i + 3)) : null
    if (hex) {
      bytes.push(parseInt(hex[0], 16))
      i += 2
    } else bytes.push(...new TextEncoder().encode(text[i]))
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}

const joined = (value: string): string => splitEscaped(value, ';').map(unescape).filter(Boolean).join(', ')

function readVcard(text: string): CodeContent {
  const props = properties(text)
  const all = (name: string) => props.filter((p) => p.name === name).map((p) => p.value)
  const n = all('N')[0]
  const parts = n ? splitEscaped(n, ';').map(unescape) : []
  const name = all('FN').map(unescape)[0] || [parts[3], parts[1], parts[2], parts[0], parts[4]].filter(Boolean).join(' ')
  return contact(
    {
      name,
      org: all('ORG').map(joined)[0] ?? '',
      title: all('TITLE').map(unescape)[0] ?? '',
      phones: all('TEL').map((v) => v.replace(/^tel:/i, '')),
      emails: all('EMAIL').map((v) => v.replace(/^mailto:/i, '')),
      address: all('ADR').map(joined)[0] ?? '',
      url: all('URL').map(unescape)[0] ?? '',
      note: all('NOTE').map(unescape)[0] ?? '',
    },
    /END:VCARD\s*$/i.test(text) ? text : `${text}\nEND:VCARD\n`,
  )
}

interface ContactParts {
  name: string
  org: string
  title: string
  phones: string[]
  emails: string[]
  address: string
  url: string
  note: string
}

function contact(c: ContactParts, vcard: string): CodeContent {
  const file = (c.name || c.org || 'contact').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'contact'
  return content(
    'contact',
    [
      { id: 'name', label: 'Name', value: c.name },
      { id: 'org', label: 'Organization', value: c.org },
      { id: 'title', label: 'Job title', value: c.title },
      { id: 'phone', label: 'Phone', value: c.phones.join('\n') },
      { id: 'email', label: 'Email', value: c.emails.join('\n') },
      { id: 'address', label: 'Address', value: c.address },
      { id: 'url', label: 'Website', value: c.url },
      { id: 'note', label: 'Note', value: c.note },
    ],
    { type: 'file', label: 'Save the contact file', filename: `${file}.vcf`, mime: 'text/vcard', body: vcard },
  )
}

const vcardEscape = (s: string): string => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')

function readMecard(text: string): CodeContent {
  const body = text.slice(7)
  const all = (key: string) =>
    splitEscaped(body, ';')
      .filter((p) => p.toUpperCase().startsWith(`${key}:`))
      .map((p) => unescape(p.slice(key.length + 1)))
  const [last = '', first = ''] = (all('N')[0] ?? '').split(',').map((s) => s.trim())
  const c: ContactParts = {
    name: [first, last].filter(Boolean).join(' '),
    org: all('ORG')[0] ?? '',
    title: '',
    phones: all('TEL'),
    emails: all('EMAIL'),
    address: all('ADR')[0] ?? '',
    url: all('URL')[0] ?? '',
    note: all('NOTE')[0] ?? '',
  }
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vcardEscape(last)};${vcardEscape(first)};;;`, `FN:${vcardEscape(c.name)}`]
  if (c.org) lines.push(`ORG:${vcardEscape(c.org)}`)
  for (const p of c.phones) lines.push(`TEL:${p}`)
  for (const e of c.emails) lines.push(`EMAIL:${e}`)
  if (c.address) lines.push(`ADR:;;${vcardEscape(c.address)};;;;`)
  if (c.url) lines.push(`URL:${c.url}`)
  if (c.note) lines.push(`NOTE:${vcardEscape(c.note)}`)
  return contact(c, [...lines, 'END:VCARD', ''].join('\r\n'))
}

/** 20260314T093000Z to "2026-03-14 09:30 UTC". Other forms stay as they are. */
function icalDate(value: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{0,2}(Z?))?$/.exec(value.trim())
  if (!m) return value
  return `${m[1]}-${m[2]}-${m[3]}${m[4] ? ` ${m[4]}:${m[5]}${m[6] ? ' UTC' : ''}` : ''}`
}

function readEvent(text: string): CodeContent {
  const props = properties(text)
  const get = (name: string) => unescape(props.find((p) => p.name === name)?.value ?? '')
  const wrapped = /BEGIN:VCALENDAR/i.test(text) ? text : `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//onthisdevice.com//EN\r\n${text.trim()}\r\nEND:VCALENDAR\r\n`
  return content(
    'event',
    [
      { id: 'summary', label: 'Event', value: get('SUMMARY') },
      { id: 'start', label: 'Starts', value: icalDate(get('DTSTART')) },
      { id: 'end', label: 'Ends', value: icalDate(get('DTEND')) },
      { id: 'location', label: 'Location', value: get('LOCATION') },
      { id: 'description', label: 'Details', value: get('DESCRIPTION') },
    ],
    { type: 'file', label: 'Save the calendar file', filename: 'event.ics', mime: 'text/calendar', body: wrapped },
  )
}

function readEmail(to: string, subject: string, body: string): CodeContent {
  const query = [subject && `subject=${encodeURIComponent(subject)}`, body && `body=${encodeURIComponent(body)}`].filter(Boolean).join('&')
  return content(
    'email',
    [
      { id: 'to', label: 'To', value: to },
      { id: 'subject', label: 'Subject', value: subject },
      { id: 'body', label: 'Message', value: body },
    ],
    { type: 'app', label: 'Write the email', href: `mailto:${encodeURIComponent(to).replace(/%40/g, '@').replace(/%2C/g, ',')}${query ? `?${query}` : ''}` },
  )
}

const dialable = (s: string): string => s.replace(/[^\d+*#,;]/g, '')

function readOtp(text: string): CodeContent {
  const url = new URL(text)
  const label = decodeURIComponent(url.pathname.replace(/^\/+/, ''))
  const issuer = url.searchParams.get('issuer') ?? (label.includes(':') ? label.split(':')[0] : '')
  return content(
    'otp',
    [
      { id: 'issuer', label: 'Service', value: issuer },
      { id: 'account', label: 'Account', value: label.replace(/^[^:]*:\s*/, '') },
      { id: 'secret', label: 'Secret key', value: url.searchParams.get('secret') ?? '', secret: true },
      { id: 'otp-type', label: 'Type', value: (url.host || 'totp').toUpperCase() },
    ],
    null,
    ['Whoever has the secret key can make the sign-in codes for this account. Do not share the code or this screen.'],
  )
}

/** First digits of an EAN-13 or UPC number, for the kinds that are not a country range. */
function productField(digits: string): string {
  if (/^97[89]/.test(digits) && digits.length === 13) return 'ISBN (book)'
  if (/^977/.test(digits) && digits.length === 13) return 'ISSN (magazine or journal)'
  if (/^2/.test(digits) && digits.length === 13) return 'In-store number, used inside one shop'
  return ''
}

export function readContent(text: string, format: BarcodeFormat | string, isBinary = false): CodeContent {
  const t = text.trim()
  if (isBinary) return content('binary', [{ id: 'text', label: 'Value', value: text }])
  if (RETAIL.has(format)) {
    return content('product', [
      { id: 'number', label: 'Number', value: t },
      { id: 'range', label: 'Used for', value: productField(t) },
    ])
  }
  try {
    if (/^https?:\/\//i.test(t) && !/\s/.test(t)) return readUrl(t)
    if (/^www\.[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(t)) return readUrl(`https://${t}`)
    if (/^wifi:/i.test(t)) return readWifi(t)
    if (/^BEGIN:VCARD/i.test(t)) return readVcard(t)
    if (/^mecard:/i.test(t)) return readMecard(t)
    if (/^BEGIN:(VCALENDAR|VEVENT)/i.test(t)) return readEvent(t)
    if (/^mailto:/i.test(t)) {
      const url = new URL(t)
      return readEmail(decodeURIComponent(url.pathname), url.searchParams.get('subject') ?? '', url.searchParams.get('body') ?? '')
    }
    if (/^matmsg:/i.test(t)) {
      const map = keyed(t.slice(7))
      return readEmail(map.get('TO') ?? '', map.get('SUB') ?? '', map.get('BODY') ?? '')
    }
    if (/^tel:/i.test(t)) {
      const number = decodeURIComponent(t.slice(4))
      return content('phone', [{ id: 'number', label: 'Number', value: number }], { type: 'app', label: 'Call the number', href: `tel:${dialable(number)}` })
    }
    if (/^(smsto|sms|mmsto|mms):/i.test(t)) {
      const rest = t.slice(t.indexOf(':') + 1)
      const m = /^([^:?]*)(?::([\s\S]*)|\?body=([\s\S]*))?$/i.exec(rest)
      const number = m?.[1] ?? rest
      const body = m?.[2] ?? (m?.[3] ? decodeURIComponent(m[3]) : '')
      return content(
        'sms',
        [
          { id: 'number', label: 'Number', value: number },
          { id: 'body', label: 'Message', value: body },
        ],
        { type: 'app', label: 'Write the message', href: `sms:${dialable(number)}${body ? `?body=${encodeURIComponent(body)}` : ''}` },
        ['Some numbers charge for each message.'],
      )
    }
    const geo = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(t)
    if (geo) {
      return content(
        'place',
        [
          { id: 'lat', label: 'Latitude', value: geo[1] },
          { id: 'lon', label: 'Longitude', value: geo[2] },
        ],
        { type: 'open', label: 'Open in OpenStreetMap', href: `https://www.openstreetmap.org/?mlat=${geo[1]}&mlon=${geo[2]}#map=17/${geo[1]}/${geo[2]}` },
      )
    }
    if (/^otpauth:\/\//i.test(t)) return readOtp(t)
  } catch {
    // A payload that breaks its own format is shown as text.
  }
  const scheme = /^([a-z][a-z0-9+.-]*):\S/i.exec(t)?.[1]?.toLowerCase()
  const runs = scheme === 'javascript' || scheme === 'data' || scheme === 'vbscript'
  return content('text', [{ id: 'text', label: 'Text', value: text }], null, runs ? ['This text is code that a browser can run. The page shows it and does not open it.'] : [])
}
