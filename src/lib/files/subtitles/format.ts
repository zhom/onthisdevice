/** Reads and writes SRT and WebVTT subtitles. Times are whole milliseconds, so nothing drifts. */
import { UserError } from '../jobs'

export type SubtitleFormat = 'srt' | 'vtt'

export interface Cue {
  start: number
  end: number
  /** Text with the tags of its own format. Lines are separated by \n. */
  text: string
  /** WebVTT identifier. SRT numbers are not kept, because they are only the order. */
  id: string
  /** WebVTT settings such as "line:0 align:start". */
  settings: string
}

export interface Subtitles {
  format: SubtitleFormat
  cues: Cue[]
  /** STYLE, REGION and NOTE blocks and the header line of a WebVTT file. */
  preamble: string
}

const TIME = String.raw`(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[.,:](\d{1,3}))?`
const TIMING = new RegExp(String.raw`^\s*${TIME}\s*-{1,2}>\s*${TIME}(?:[ \t]+(.*))?$`)

function toMs(h: string | undefined, m: string, s: string, f: string | undefined): number {
  return Number(h ?? 0) * 3_600_000 + Number(m) * 60_000 + Number(s) * 1000 + Number((f ?? '').padEnd(3, '0'))
}

/** "1:02:03.5", "2:03" or "63.5" to milliseconds, or null. */
export function parseTime(input: string): number | null {
  const m = /^(?:(?:(\d+):)?(\d{1,2}):)?(\d+)(?:[.,](\d{1,3}))?$/.exec(input.trim())
  if (!m) return null
  return toMs(m[1], m[2] ?? '0', m[3], m[4])
}

export function formatTime(ms: number, format: SubtitleFormat): string {
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  const t = Math.max(0, Math.round(ms))
  return `${pad(Math.floor(t / 3_600_000))}:${pad(Math.floor(t / 60_000) % 60)}:${pad(Math.floor(t / 1000) % 60)}${format === 'srt' ? ',' : '.'}${pad(t % 1000, 3)}`
}

export function parseSubtitles(source: string): Subtitles {
  const text = source.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n')
  const lines = text.split('\n')
  const format: SubtitleFormat = /^WEBVTT(\s|$)/.test(text) ? 'vtt' : 'srt'
  const timings: { line: number; match: RegExpExecArray }[] = []
  lines.forEach((l, line) => {
    const match = l.includes('>') ? TIMING.exec(l) : null
    if (match) timings.push({ line, match })
  })
  if (timings.length === 0) throw new UserError('The page found no subtitle times in this text. An SRT or VTT file has lines such as 00:01:02,500 --> 00:01:04,000.')

  /** The line above a time is its number or name when the line above that is empty. */
  const headOf = (line: number): number => (line > 0 && lines[line - 1].trim() !== '' && (line === 1 || lines[line - 2].trim() === '') ? line - 1 : line)
  const cues = timings.map(({ line, match: m }, i): Cue => {
    let last = i + 1 < timings.length ? headOf(timings[i + 1].line) : lines.length
    // A file without empty lines still has a number above each time.
    if (i + 1 < timings.length && last === timings[i + 1].line && /^\s*\d+\s*$/.test(lines[last - 1]) && last - 1 > line) last--
    let body = lines.slice(line + 1, last)
    if (format === 'vtt') {
      const empty = body.findIndex((l) => l.trim() === '')
      if (empty >= 0) body = body.slice(0, empty)
    }
    while (body.length > 0 && body[body.length - 1].trim() === '') body.pop()
    while (body.length > 0 && body[0].trim() === '') body.shift()
    const head = headOf(line)
    return {
      start: toMs(m[1], m[2], m[3], m[4]),
      end: toMs(m[5], m[6], m[7], m[8]),
      text: body.filter((l) => l.trim() !== '').join('\n'),
      id: format === 'vtt' && head < line ? lines[head] : '',
      settings: format === 'vtt' ? (m[9] ?? '').trim() : '',
    }
  })
  const preamble = format === 'vtt' ? lines.slice(0, headOf(timings[0].line)).join('\n').trim() : ''
  return { format, cues, preamble }
}

/* --------------------------------------------------------------- tags */

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', nbsp: '\u00a0', lrm: '\u200e', rlm: '\u200f' }
const decodeEntities = (s: string): string => s.replace(/&(amp|lt|gt|nbsp|lrm|rlm);/g, (_, name: string) => ENTITY[name])

/** Keeps <b>, <i> and <u>, and drops classes, voices, languages, ruby and karaoke times. */
function vttToSrtText(text: string): string {
  return decodeEntities(
    text
      .replace(/<(\/?)([biu])(?:\.[^>\s]*)?(?:\s[^>]*)?>/gi, (_, slash: string, tag: string) => `\u0001${slash}${tag.toLowerCase()}\u0002`)
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/\u0001/g, '<')
    .replace(/\u0002/g, '>')
}

function srtToVttText(text: string): string {
  return text
    .replace(/\{\\([biu])([01])\}/gi, (_, tag: string, on: string) => `<${on === '1' ? '' : '/'}${tag.toLowerCase()}>`)
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/<\/?font[^>]*>/gi, '')
    .replace(/<(\/?)([biu])>/gi, (_, slash: string, tag: string) => `\u0001${slash}${tag.toLowerCase()}\u0002`)
    .replace(/&(?!(amp|lt|gt|nbsp|lrm|rlm);)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\u0001/g, '<')
    .replace(/\u0002/g, '>')
}

/** {\an1} to {\an9} follow the number keys: 7 to 9 is the top row, 1, 4 and 7 the left side. */
function alignToSettings(text: string): string {
  const n = Number(/\{\\an([1-9])\}/.exec(text)?.[1] ?? 2)
  const line = n >= 7 ? 'line:0' : n >= 4 ? 'line:50%' : ''
  const side = n % 3 === 1 ? 'position:0% align:start' : n % 3 === 0 ? 'position:100% align:end' : ''
  return [line, side].filter(Boolean).join(' ')
}

function settingsToAlign(settings: string): string {
  const line = /(?:^|\s)line:(-?[\d.]+)(%?)/.exec(settings)
  if (!line) return ''
  const value = Number(line[1])
  const top = line[2] ? value < 34 : value >= 0 && value < 5
  const middle = line[2] !== '' && value >= 34 && value < 67
  return top ? '{\\an8}' : middle ? '{\\an5}' : ''
}

export function convertCues(source: Subtitles, to: SubtitleFormat): Subtitles {
  if (source.format === to) return source
  const cues = source.cues.map((c): Cue => (to === 'vtt' ? { ...c, text: srtToVttText(c.text), settings: alignToSettings(c.text) } : { ...c, id: '', settings: '', text: settingsToAlign(c.settings) + vttToSrtText(c.text) }))
  return { format: to, cues, preamble: '' }
}

/* -------------------------------------------------------------- write */

export function writeSubtitles(s: Subtitles): string {
  if (s.format === 'srt') return s.cues.map((c, i) => `${i + 1}\r\n${formatTime(c.start, 'srt')} --> ${formatTime(c.end, 'srt')}\r\n${c.text.replace(/\n/g, '\r\n')}\r\n`).join('\r\n')
  const cues = s.cues.map((c) => `${c.id ? `${c.id}\n` : ''}${formatTime(c.start, 'vtt')} --> ${formatTime(c.end, 'vtt')}${c.settings ? ` ${c.settings}` : ''}\n${c.text}\n`)
  return [`${s.preamble || 'WEBVTT'}\n`, ...cues].join('\n')
}
