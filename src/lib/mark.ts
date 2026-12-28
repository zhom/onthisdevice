/**
 * The site mark: two doors closed around one ball, your file kept inside your device.
 * One source for the header, the favicon, the app icons and the share cards
 * (scripts/icons.mjs, scripts/og/render.mjs).
 *
 * Drawn in a 24 x 24 box. `gap` is the width of the slit and of the ring around the ball:
 * small icons need a wider one, or the parts run together.
 */
export interface MarkParts {
  left: string
  right: string
  ball: { cx: number; cy: number; r: number }
}

/** Gap for a mark shown at `px` pixels: at least about one device pixel, at most a tenth of the mark. */
export const markGap = (px: number): number => Math.min(2, Math.max(0.86, 22 / px))

const EDGE = 2
const CORNER = 3.5
const n = (v: number) => Number(v.toFixed(3))

export function markParts(gap = 0.86): MarkParts {
  const slit = gap / 2
  // The ball gives up less than the doors when the gap grows.
  const ball = 3.6 - (gap - 0.86) * 0.3
  const hole = ball + gap
  const rim = Math.sqrt(hole * hole - slit * slit)
  /** One door; `side` -1 is the left one, 1 the right one. */
  const door = (side: -1 | 1) => {
    const x = (v: number) => n(12 + side * v)
    const sweep = side < 0 ? 0 : 1
    const out = 12 - EDGE
    return (
      `M${x(slit)} ${EDGE}H${x(out - CORNER)}A${CORNER} ${CORNER} 0 0 ${sweep} ${x(out)} ${EDGE + CORNER}` +
      `V${n(24 - EDGE - CORNER)}A${CORNER} ${CORNER} 0 0 ${sweep} ${x(out - CORNER)} ${24 - EDGE}H${x(slit)}` +
      `V${n(12 + rim)}A${n(hole)} ${n(hole)} 0 0 ${1 - sweep} ${x(slit)} ${n(12 - rim)}Z`
    )
  }
  return { left: door(-1), right: door(1), ball: { cx: 12, cy: 12, r: n(ball) } }
}

/** The mark as SVG elements, for generated files. */
export function markSvg(px: number, attrs = ''): string {
  const { left, right, ball } = markParts(markGap(px))
  return `<path${attrs} d="${left}${right}"/><circle${attrs} cx="${ball.cx}" cy="${ball.cy}" r="${ball.r}"/>`
}
