/** Moves subtitles in time and turns them into plain text. */
import type { Cue, Subtitles } from './format'
import { convertCues } from './format'

export type TimeChange =
  | { type: 'shift'; ms: number }
  /** Two lines whose right times are known. Everything between moves in proportion. */
  | { type: 'points'; from: [number, number]; to: [number, number] }
  /** The video runs at `to` frames per second, and the subtitles were made for `from`. */
  | { type: 'rate'; from: number; to: number }

export interface TimeResult {
  subtitles: Subtitles
  /** Cues that would end before the start of the video. */
  dropped: number
}

export function changeTime(s: Subtitles, change: TimeChange, onlyFrom = 0): TimeResult {
  const factor = change.type === 'points' ? (change.to[1] - change.to[0]) / (change.from[1] - change.from[0]) : change.type === 'rate' ? change.from / change.to : 1
  const move = (t: number): number => {
    if (t < onlyFrom) return t
    if (change.type === 'shift') return t + change.ms
    if (change.type === 'points') return Math.round(change.to[0] + (t - change.from[0]) * factor)
    return Math.round(t * factor)
  }
  // WebVTT can hold times inside the text, for words that light up one after the other.
  const inner = (text: string) =>
    s.format !== 'vtt'
      ? text
      : text.replace(/<(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})>/g, (_, h: string | undefined, m: string, sec: string, f: string) => {
          const t = Math.max(0, move(Number(h ?? 0) * 3_600_000 + Number(m) * 60_000 + Number(sec) * 1000 + Number(f)))
          const two = (n: number) => String(n).padStart(2, '0')
          return `<${two(Math.floor(t / 3_600_000))}:${two(Math.floor(t / 60_000) % 60)}:${two(Math.floor(t / 1000) % 60)}.${String(t % 1000).padStart(3, '0')}>`
        })
  const cues: Cue[] = []
  for (const c of s.cues) {
    // A cue that starts before the limit stays whole.
    const moved = c.start < onlyFrom ? c : { ...c, start: move(c.start), end: move(c.end), text: inner(c.text) }
    if (moved.end <= 0) continue
    cues.push({ ...moved, start: Math.max(0, moved.start) })
  }
  return { subtitles: { ...s, cues }, dropped: s.cues.length - cues.length }
}

export interface TextOptions {
  /** 'sentences' joins cues into paragraphs, 'lines' gives one line for each cue. */
  layout: 'sentences' | 'lines'
  times: boolean
  /** Leaves out [music], (door closes) and ♪ lines. */
  skipSounds: boolean
}

const TAGS = /<[^>]*>|\{\\[^}]*\}/g

function plain(text: string, skipSounds: boolean): string {
  let t = text.replace(TAGS, '')
  if (skipSounds) t = t.replace(/\[[^\]]*\]|\([^)]*\)|♪[^♪\n]*♪?/g, ' ')
  return t
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l !== '' && l !== '-')
    .join('\n')
}

/** Pause between two cues that starts a new paragraph, in milliseconds. */
const PARAGRAPH_PAUSE = 2500

export function toPlainText(source: Subtitles, o: TextOptions): string {
  const s = convertCues(source, 'srt')
  const out: { start: number; end: number; text: string }[] = []
  let previous: string[] = []
  for (const c of s.cues) {
    const lines = plain(c.text, o.skipSounds).split('\n').filter(Boolean)
    // Automatic captions repeat the last line of one cue at the top of the next.
    let same = 0
    for (let n = Math.min(previous.length, lines.length); n > 0; n--) {
      if (previous.slice(-n).every((l, i) => l === lines[i])) {
        same = n
        break
      }
    }
    const fresh = lines.slice(same)
    if (lines.length > 0) previous = lines
    if (fresh.length > 0) out.push({ start: c.start, end: c.end, text: fresh.join(' ') })
  }
  const stamp = (ms: number) => {
    const t = Math.floor(ms / 1000)
    const two = (n: number) => String(n).padStart(2, '0')
    return t >= 3600 ? `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}` : `${Math.floor(t / 60)}:${two(t % 60)}`
  }
  if (o.layout === 'lines') return out.map((c) => (o.times ? `[${stamp(c.start)}] ${c.text}` : c.text)).join('\n')
  const paragraphs: { start: number; end: number; text: string }[] = []
  for (const c of out) {
    const last = paragraphs[paragraphs.length - 1]
    const pause = last ? c.start - last.end : 0
    const dialogue = /^[-–—]\s?\S/.test(c.text)
    const ends = last ? /[.!?…]["”')]?$/.test(last.text) : false
    if (!last || dialogue || (pause > PARAGRAPH_PAUSE && ends) || (ends && last.text.length > 600)) paragraphs.push({ ...c })
    else {
      last.text += ` ${c.text}`
      last.end = c.end
    }
  }
  return paragraphs.map((p) => (o.times ? `[${stamp(p.start)}] ${p.text}` : p.text)).join('\n\n')
}
