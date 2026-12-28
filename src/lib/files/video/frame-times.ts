export type StillFormat = 'jpg' | 'png'

interface Range {
  start: number
  end: number
}

export type FrameWish = Range & ({ type: 'interval'; seconds: number } | { type: 'count'; count: number } | { type: 'all' })

/** The times to take a picture, in seconds. */
export function frameTimes(wish: FrameWish, duration: number): number[] {
  // The very end of a video has no picture any more.
  const end = Math.min(wish.end, Math.max(0, duration - 0.001))
  const start = Math.min(Math.max(0, wish.start), end)
  if (wish.type === 'count') {
    const count = Math.max(1, Math.round(wish.count))
    // Each picture comes from the middle of its part, so the first is not a black fade-in.
    return Array.from({ length: count }, (_, i) => start + ((i + 0.5) * (end - start)) / count)
  }
  if (wish.type === 'interval') {
    const step = Math.max(0.01, wish.seconds)
    return Array.from({ length: Math.floor((end - start) / step + 1e-9) + 1 }, (_, i) => start + i * step)
  }
  return []
}

/** How many pictures a wish gives, for the button and the warning. */
export function frameCount(wish: FrameWish, duration: number, fps: number): number {
  return wish.type === 'all' ? Math.max(1, Math.round((Math.min(wish.end, duration) - wish.start) * fps)) : frameTimes(wish, duration).length
}

/** "clip-004-00m12s480.jpg": the number keeps the order, the time says where it is. */
export function frameName(base: string, index: string | null, time: number, format: StillFormat): string {
  const ms = Math.round(time * 1000)
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor(ms / 60_000) % 60
  const s = Math.floor(ms / 1000) % 60
  const two = (n: number) => String(n).padStart(2, '0')
  return `${base}${index ? `-${index}` : ''}-${h > 0 ? `${h}h` : ''}${two(m)}m${two(s)}s${String(ms % 1000).padStart(3, '0')}.${format}`
}
