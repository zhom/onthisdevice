/** Names for screen sizes and shapes. */

const NAMED: Record<string, string> = {
  '1280x720': 'HD',
  '1366x768': 'WXGA',
  '1600x900': 'HD+',
  '1920x1080': 'Full HD',
  '1920x1200': 'WUXGA',
  '2560x1080': 'Ultrawide Full HD',
  '2560x1440': 'QHD (2K)',
  '2560x1600': 'WQXGA',
  '3440x1440': 'Ultrawide QHD',
  '3840x1600': 'Ultrawide QHD+',
  '3840x2160': '4K UHD',
  '5120x1440': 'Super ultrawide QHD',
  '5120x2880': '5K',
  '6016x3384': '6K',
  '7680x4320': '8K UHD',
}

export function sizeName(w: number, h: number): string | null {
  const [a, b] = w >= h ? [w, h] : [h, w]
  return NAMED[`${a}x${b}`] ?? null
}

/** "16:9" for exact and near matches of the shapes that screens are sold in, else the ratio to 1. */
export function aspect(w: number, h: number): string {
  if (!(w > 0) || !(h > 0)) return ''
  const portrait = h > w
  const r = portrait ? h / w : w / h
  const shapes: [number, number][] = [[1, 1], [5, 4], [4, 3], [3, 2], [16, 10], [5, 3], [16, 9], [17, 9], [2, 1], [19.5, 9], [20, 9], [21, 9], [32, 9]]
  for (const [a, b] of shapes) {
    // 21:9 is the sales name of 2.33 to 2.4.
    const off = a === 21 ? 0.03 : 0.012
    if (Math.abs(r - a / b) / (a / b) < off) return portrait ? `${b}:${a}` : `${a}:${b}`
  }
  return portrait ? `1:${r.toFixed(2)}` : `${r.toFixed(2)}:1`
}
