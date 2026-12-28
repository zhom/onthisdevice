/** Clock arithmetic. Every function works from timestamps, so a late tick never adds an error. */

export const SECOND = 1000
export const MINUTE = 60_000
export const HOUR = 3_600_000
export const DAY = 86_400_000

const two = (n: number) => String(n).padStart(2, '0')

/** "4:59", "1:02:03". Rounds up, so a countdown shows 0:00 only when it is over. */
export function countdownText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor(s / 60) % 60
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`
}

/** "00:07.35", "1:02:03.45". Rounds down, as a stopwatch does. */
export function stopwatchText(ms: number): string {
  const c = Math.max(0, Math.floor(ms / 10))
  const h = Math.floor(c / 360_000)
  const m = Math.floor(c / 6000) % 60
  const s = Math.floor(c / 100) % 60
  return `${h ? `${h}:` : ''}${two(m)}:${two(s)}.${two(c % 100)}`
}

/**
 * Read a length: "5" is minutes, "1:30" minutes and seconds, "1:15:00" hours, and "1h 20m", "90s",
 * "2.5 min" also work. Null when the text is no length between 1 second and 100 hours.
 */
export function parseLength(input: string): number | null {
  const text = input.trim().toLowerCase().replace(',', '.')
  if (!text) return null
  let ms = 0
  if (/^\d+(\.\d+)?$/.test(text)) ms = Number(text) * MINUTE
  else if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(text)) {
    const p = text.split(':').map(Number)
    if (p.slice(1).some((n) => n > 59)) return null
    ms = p.length === 3 ? p[0] * HOUR + p[1] * MINUTE + p[2] * SECOND : p[0] * MINUTE + p[1] * SECOND
  } else {
    const re = /(\d+(?:\.\d+)?)\s*(hours|hour|hrs|hr|h|minutes|minute|mins|min|m|seconds|second|secs|sec|s)\s*/y
    let at = 0
    while (at < text.length) {
      re.lastIndex = at
      const m = re.exec(text)
      if (!m) return null
      ms += Number(m[1]) * (m[2][0] === 'h' ? HOUR : m[2][0] === 'm' ? MINUTE : SECOND)
      at = re.lastIndex
    }
  }
  ms = Math.round(ms / 1000) * 1000
  return ms >= SECOND && ms <= 100 * HOUR ? ms : null
}

/* ── one countdown ──────────────────────────────────────────── */

export interface Countdown {
  id: number
  label: string
  total: number
  /** Running: the moment it ends. Null while it is paused or over. */
  endAt: number | null
  /** Time left while it is paused. */
  left: number
}

export const leftOf = (t: Countdown, now: number): number => (t.endAt === null ? t.left : Math.max(0, t.endAt - now))
export const startTimer = (t: Countdown, now: number): Countdown => (t.endAt !== null ? t : { ...t, endAt: now + (t.left > 0 ? t.left : t.total) })
export const pauseTimer = (t: Countdown, now: number): Countdown => ({ ...t, left: leftOf(t, now), endAt: null })
export const resetTimer = (t: Countdown): Countdown => ({ ...t, left: t.total, endAt: null })
/** One more minute, also after the end. */
export function extendTimer(t: Countdown, ms: number, now: number): Countdown {
  const left = leftOf(t, now)
  if (t.endAt !== null || left === 0) return { ...t, endAt: now + left + ms, total: Math.max(t.total, left + ms) }
  return { ...t, left: left + ms, total: Math.max(t.total, left + ms) }
}

/* ── a chain of phases ──────────────────────────────────────── */

export type PhaseKind = 'prepare' | 'work' | 'rest' | 'long' | 'cooldown'

export interface Phase {
  kind: PhaseKind
  ms: number
  round: number
  set: number
}

export interface ChainState {
  index: number
  /** Running: the moment the phase ends. */
  endAt: number | null
  left: number
}

export const chainStart = (plan: readonly Phase[]): ChainState => ({ index: 0, endAt: null, left: plan[0]?.ms ?? 0 })

/**
 * Bring a chain up to date. With `auto` the next phase starts at the moment the last one ended, also when
 * the tab slept through several of them. Without it the chain stops at the start of the next phase.
 */
export function advance(state: ChainState, plan: readonly Phase[], now: number, auto: boolean): ChainState {
  let { index, endAt } = state
  if (endAt === null || now < endAt) return state
  while (endAt !== null && now >= endAt) {
    index++
    if (index >= plan.length) return { index: plan.length, endAt: null, left: 0 }
    if (!auto) return { index, endAt: null, left: plan[index].ms }
    endAt += plan[index].ms
  }
  return { index, endAt, left: plan[index].ms }
}

/** The moments when phases end, from now until `until`. */
export function boundaries(state: ChainState, plan: readonly Phase[], until: number, auto: boolean): { at: number; next: Phase | null }[] {
  const out: { at: number; next: Phase | null }[] = []
  if (state.endAt === null) return out
  let at = state.endAt
  for (let i = state.index; i < plan.length && at <= until; i++) {
    out.push({ at, next: plan[i + 1] ?? null })
    if (!auto) break
    at += plan[i + 1]?.ms ?? 0
  }
  return out
}

export const planLength = (plan: readonly Phase[]): number => plan.reduce((a, p) => a + p.ms, 0)

/** Time from the start of the plan to now. */
export function planElapsed(state: ChainState, plan: readonly Phase[], now: number): number {
  let ms = 0
  for (let i = 0; i < Math.min(state.index, plan.length); i++) ms += plan[i].ms
  const p = plan[state.index]
  return p ? ms + p.ms - (state.endAt === null ? state.left : Math.max(0, state.endAt - now)) : ms
}

export interface PomodoroSettings {
  focus: number
  short: number
  long: number
  /** Focus rounds before the long break. */
  rounds: number
}

/** Lengths in minutes. The last phase is the long break. */
export function pomodoroPlan(s: PomodoroSettings): Phase[] {
  const out: Phase[] = []
  for (let r = 1; r <= s.rounds; r++) {
    out.push({ kind: 'work', ms: s.focus * MINUTE, round: r, set: 1 })
    out.push({ kind: r === s.rounds ? 'long' : 'rest', ms: (r === s.rounds ? s.long : s.short) * MINUTE, round: r, set: 1 })
  }
  return out
}

export interface IntervalSettings {
  prepare: number
  work: number
  rest: number
  rounds: number
  sets: number
  setRest: number
  cooldown: number
}

/** Lengths in seconds. There is no rest after the last round of a set. */
export function intervalPlan(s: IntervalSettings): Phase[] {
  const out: Phase[] = []
  const add = (kind: PhaseKind, seconds: number, round: number, set: number) => {
    if (seconds > 0) out.push({ kind, ms: seconds * SECOND, round, set })
  }
  add('prepare', s.prepare, 1, 1)
  for (let set = 1; set <= s.sets; set++) {
    for (let r = 1; r <= s.rounds; r++) {
      add('work', s.work, r, set)
      if (r < s.rounds) add('rest', s.rest, r, set)
    }
    if (set < s.sets) add('long', s.setRest, s.rounds, set)
  }
  add('cooldown', s.cooldown, s.rounds, s.sets)
  return out
}

/* ── alarms ─────────────────────────────────────────────────── */

export type Repeat = 'once' | 'daily' | 'weekdays'

/** The next time a wall clock shows `hour:minute`, in the time zone of the device. */
export function nextAlarm(now: Date, hour: number, minute: number, repeat: Repeat): Date {
  for (let d = 0; d < 9; d++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hour, minute, 0, 0)
    if (at.getTime() <= now.getTime()) continue
    const day = at.getDay()
    if (repeat === 'weekdays' && (day === 0 || day === 6)) continue
    return at
  }
  return new Date(now.getTime() + DAY)
}

/* ── tempo ──────────────────────────────────────────────────── */

/** Beats per minute from taps. A pause of 2 seconds starts a new count. Null before the second tap. */
export function tapTempo(taps: readonly number[]): { bpm: number; count: number } | null {
  let start = 0
  for (let i = 1; i < taps.length; i++) if (taps[i] - taps[i - 1] > 2000) start = i
  const run = taps.slice(start)
  if (run.length < 2) return null
  const n = run.length - 1
  // Slope of the best straight line through the taps: one uneven tap moves it little.
  const mx = n / 2
  const my = run.reduce((a, b) => a + b, 0) / run.length
  let top = 0
  let low = 0
  run.forEach((t, i) => {
    top += (i - mx) * (t - my)
    low += (i - mx) ** 2
  })
  return { bpm: 60000 / (top / low), count: run.length }
}

const TEMPO_NAMES: [number, string][] = [
  [40, 'Grave'],
  [55, 'Largo'],
  [66, 'Larghetto'],
  [76, 'Adagio'],
  [108, 'Andante'],
  [120, 'Moderato'],
  [156, 'Allegro'],
  [176, 'Vivace'],
  [200, 'Presto'],
]
export function tempoName(bpm: number): string {
  return TEMPO_NAMES.find(([max]) => bpm < max)?.[1] ?? 'Prestissimo'
}

/* ── laps ───────────────────────────────────────────────────── */

export interface Lap {
  n: number
  lap: number
  total: number
}
/** Laps from the totals at which the button was pressed. */
export function lapsOf(totals: readonly number[]): Lap[] {
  return totals.map((total, i) => ({ n: i + 1, lap: total - (totals[i - 1] ?? 0), total }))
}
export function lapsCsv(laps: readonly Lap[]): string {
  return ['Lap,Lap time,Total time,Lap seconds,Total seconds', ...laps.map((l) => [l.n, stopwatchText(l.lap), stopwatchText(l.total), (l.lap / 1000).toFixed(3), (l.total / 1000).toFixed(3)].join(','))].join('\r\n') + '\r\n'
}
