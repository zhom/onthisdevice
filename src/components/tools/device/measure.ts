/** Measurements for the mouse, click, refresh rate and reaction tests. No DOM here. */

export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function mean(values: readonly number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN
}

/** Refresh rates that displays are sold with. */
export const COMMON_RATES = [24, 30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 175, 180, 200, 240, 260, 280, 300, 330, 360, 390, 480, 500, 540, 600, 720]

export interface RefreshReading {
  /** Measured rate in Hz. */
  hz: number
  /** The standard rate within 2 percent, or null. */
  nominal: number | null
  /** Median time per frame in ms. */
  frame: number
  /** Frames that took 1.5 times the median or longer, as a count of missed refreshes. */
  missed: number
}

/**
 * Refresh rate from requestAnimationFrame timestamps. The median interval is one refresh even when some
 * frames are late; the average of the intervals near the median removes the rounding of the clock.
 */
export function readRefresh(stamps: readonly number[]): RefreshReading | null {
  if (stamps.length < 12) return null
  const gaps: number[] = []
  for (let i = 1; i < stamps.length; i++) gaps.push(stamps[i] - stamps[i - 1])
  const mid = median(gaps)
  if (!(mid > 0)) return null
  const near = gaps.filter((g) => Math.abs(g - mid) <= mid * 0.25)
  const frame = mean(near)
  const hz = 1000 / frame
  let nominal: number | null = null
  let best = 0.02
  for (const r of COMMON_RATES) {
    const off = Math.abs(hz - r) / r
    if (off < best) {
      best = off
      nominal = r
    }
  }
  let missed = 0
  for (const g of gaps) if (g >= frame * 1.5) missed += Math.round(g / frame) - 1
  return { hz, nominal, frame, missed }
}

/** Events per second over the last `span` ms; 0 when the pointer rests. */
export function eventRate(stamps: readonly number[], now: number, span = 500): number {
  const recent = stamps.filter((t) => t > now - span && t <= now)
  if (recent.length < 8) return 0
  const time = recent[recent.length - 1] - recent[0]
  return time > 0 ? ((recent.length - 1) / time) * 1000 : 0
}

/** The polling rate a mouse is set to, from a measured peak. */
export function nearestPolling(rate: number): number | null {
  let best: number | null = null
  for (const r of [125, 250, 500, 1000, 2000, 4000, 8000]) if (Math.abs(rate - r) / r < 0.15) best = r
  return best
}

/** Two presses of one button closer than this are faster than a finger and point to a worn switch. */
export const DOUBLE_CLICK_FAULT_MS = 80

/** Clicks per second of a run, and the clicks in each second of it. */
export function clickSpeed(times: readonly number[], seconds: number): { cps: number; perSecond: number[]; best: number } {
  const inTime = times.filter((t) => t >= 0 && t <= seconds * 1000)
  const perSecond = new Array<number>(Math.max(1, Math.ceil(seconds))).fill(0)
  for (const t of inTime) perSecond[Math.min(perSecond.length - 1, Math.floor(t / 1000))]++
  // The fastest second anywhere in the run.
  let best = 0
  let a = 0
  for (let b = 0; b < inTime.length; b++) {
    while (inTime[b] - inTime[a] >= 1000) a++
    best = Math.max(best, b - a + 1)
  }
  return { cps: inTime.length / seconds, perSecond, best }
}

/** Uneven circle of a stick: the average distance from a radius of 1, over 36 directions. */
export function circularity(maxRadius: readonly number[]): number | null {
  const seen = maxRadius.filter((r) => r > 0.5)
  if (seen.length < maxRadius.length * 0.9) return null
  return mean(seen.map((r) => Math.abs(1 - r)))
}
