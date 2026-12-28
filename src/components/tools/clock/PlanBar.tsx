import { useCallback, useRef } from 'react'
import type { Frame } from '../device/stage'
import { PITCH, Stage } from '../device/stage'
import type { Phase } from './time'
import { planLength } from './time'

/** The whole plan as a row of pixels: work is tall, rest is low, and time fills it from the start. */
export function PlanBar({ plan, elapsed, running }: { plan: Phase[]; elapsed: () => number; running: boolean }) {
  const read = useRef(elapsed)
  read.current = elapsed
  const draw = useCallback(
    ({ ctx, w, now, pal, reduced }: Frame) => {
      const total = planLength(plan)
      if (!total) return false
      const cols = Math.max(1, Math.floor((w + 3) / PITCH))
      const size = (w - (cols - 1) * 3) / cols
      const done = (read.current() / total) * cols
      let i = 0
      let end = plan[0].ms
      for (let c = 0; c < cols; c++) {
        const at = ((c + 0.5) / cols) * total
        while (at > end && i < plan.length - 1) end += plan[++i].ms
        const rows = plan[i].kind === 'work' ? 3 : 1
        const past = c + 1 <= done
        const head = Math.floor(done) === c && running
        for (let r = 0; r < rows; r++) {
          const y = (2 - r) * PITCH
          ctx.fillStyle = pal.paper
          ctx.fillRect(c * (size + 3), y, size, size)
          if (past || head) {
            ctx.fillStyle = pal.ink
            ctx.globalAlpha = head && !reduced ? 0.55 + 0.45 * Math.sin(now / 260) : 1
            ctx.fillRect(c * (size + 3), y, size, size)
            ctx.globalAlpha = 1
          }
        }
      }
      return running
    },
    [plan, running],
  )
  return <Stage draw={draw} style={{ height: PITCH * 3 }} />
}
