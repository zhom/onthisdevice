/** Geometry of the prize wheel. Angles are in turns, clockwise, with the pointer at the top. */

export const MAX_NAMES = 500

/** One name per line. A single line with commas also works. */
export function parseNames(text: string): string[] {
  const lines = text.split(/\r?\n/)
  const parts = lines.filter((l) => l.trim()).length === 1 && lines.some((l) => /[,;]/.test(l)) ? text.split(/[,;]/) : lines
  return parts.map((s) => s.trim()).filter(Boolean).slice(0, MAX_NAMES)
}

/** The slice under the pointer when the wheel has turned by `turn`. */
export function sliceAt(turn: number, n: number): number {
  const p = (((-turn % 1) + 1) % 1) * n
  return Math.min(n - 1, Math.floor(p))
}

/**
 * Where the wheel must stop so that slice `winner` is under the pointer. `inside` (0 to 1) is the place
 * within the slice; it stays off the edges, so nobody can doubt the result.
 */
export function stopAt(from: number, winner: number, n: number, turns: number, inside: number): number {
  const p = (winner + 0.1 + 0.8 * inside) / n
  const base = Math.ceil(from + turns)
  let to = base - p
  while (to < from + turns) to += 1
  return to
}

/** Position over time: fast at first and slow at the end, like a wheel with friction. */
export const spinEase = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4
