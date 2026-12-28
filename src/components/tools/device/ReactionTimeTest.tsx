import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { randomInt } from '../generators/randomlib'
import { mean, median } from './measure'
import type { Frame, StageHandle } from './stage'
import { PITCH, Stage, approach, pixel } from './stage'
import { Kbd, Readouts, Say } from './ui'

type Phase = 'idle' | 'wait' | 'go' | 'early' | 'shown'

const TRIES = 5
const AXIS_MAX = 600

export default function ReactionTimeTest() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [tries, setTries] = useState<number[]>([])
  const [last, setLast] = useState(0)
  const timer = useRef(0)
  const shownAt = useRef(0)
  const phaseRef = useRef<Phase>('idle')
  const area = useRef<HTMLButtonElement>(null)
  const dots = useRef<number[]>([])
  const stage = useRef<StageHandle | null>(null)

  const go = useCallback((p: Phase) => {
    phaseRef.current = p
    setPhase(p)
  }, [])

  const arm = useCallback(() => {
    go('wait')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      // Change the area inside a frame and start the clock when that frame goes to the screen.
      requestAnimationFrame(() => {
        if (phaseRef.current !== 'wait') return
        area.current?.setAttribute('data-go', '')
        phaseRef.current = 'go'
        requestAnimationFrame((t) => {
          shownAt.current = t
        })
        setPhase('go')
      })
    }, randomInt(1500, 5000))
  }, [go])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const press = (at: number) => {
    const p = phaseRef.current
    if (p === 'wait') {
      window.clearTimeout(timer.current)
      go('early')
    } else if (p === 'go') {
      area.current?.removeAttribute('data-go')
      const ms = at - shownAt.current
      // Under 80 ms nobody reacts: it was a guess.
      if (shownAt.current === 0 || ms < 80) {
        shownAt.current = 0
        return go('early')
      }
      shownAt.current = 0
      setLast(ms)
      setTries((t) => [...t, ms])
      go('shown')
    } else {
      if (p === 'shown' && tries.length >= TRIES) setTries([])
      arm()
    }
  }

  const done = phase === 'shown' && tries.length >= TRIES
  const average = mean(tries)

  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const cols = Math.floor((w + 3) / PITCH)
      const rows = Math.floor((h - 18) / PITCH)
      ctx.font = `500 11px ${pal.font}`
      ctx.textBaseline = 'bottom'
      let moving = false
      const at = (ms: number) => Math.min(cols - 1, Math.round((Math.min(AXIS_MAX, ms) / AXIS_MAX) * (cols - 1)))
      for (let i = 0; i < TRIES; i++) {
        const to = tries[i] === undefined ? 0 : at(tries[i]) + 1
        const from = dots.current[i] ?? 0
        const v = reduced ? to : approach(from, to, dt, 110)
        dots.current[i] = v
        if (v !== to) moving = true
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = pal.paper
          ctx.fillRect(c * PITCH, i * PITCH, 8, 8)
          ctx.fillStyle = pal.ink
          pixel(ctx, c * PITCH, i * PITCH, 8, v - c)
        }
      }
      ctx.fillStyle = pal.grey
      for (const ms of [0, 200, 400, 600]) {
        ctx.textAlign = ms === 0 ? 'left' : ms === AXIS_MAX ? 'right' : 'center'
        ctx.fillText(ms === AXIS_MAX ? `${ms} ms` : String(ms), ms === 0 ? 0 : ms === AXIS_MAX ? cols * PITCH - 3 : at(ms) * PITCH + 4, Math.min(h, Math.max(rows, TRIES) * PITCH + 16))
      }
      return moving
    },
    [tries],
  )

  const text = {
    idle: { big: 'Press to start', small: 'The area changes color after 1.5 to 5 seconds. Press as soon as it does.' },
    wait: { big: 'Wait', small: 'Press when the area changes color.' },
    go: { big: 'Press now', small: '' },
    early: { big: 'Too early', small: 'That try does not count. Press to try again.' },
    shown: { big: `${Math.round(last)} ms`, small: done ? `Average of ${TRIES}: ${Math.round(average)} ms. Press for a new round.` : `Try ${tries.length} of ${TRIES}. Press for the next one.` },
  }[phase]

  return (
    <div className="space-y-4">
      <ToolPanel>
        <button
          ref={area}
          type="button"
          data-area
          data-phase={phase}
          onPointerDown={(e) => {
            if (e.button === 0) press(e.timeStamp)
          }}
          onKeyDown={(e) => {
            if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return
            e.preventDefault()
            press(e.timeStamp)
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={cn(
            'grid h-[20rem] w-full cursor-pointer touch-manipulation place-items-center rounded-lg px-4 text-center outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
            'data-go:bg-foreground data-go:text-background',
            phase === 'go' ? 'bg-foreground text-background' : 'bg-background text-foreground',
          )}
        >
          <span>
            <span className="num block text-[2.5rem] leading-tight font-[760] sm:text-[3.5rem]">{text.big}</span>
            <span className={cn('mt-2 block min-h-6 text-[0.9375rem] text-pretty', phase === 'go' ? '' : 'text-muted-foreground')}>{text.small}</span>
          </span>
        </button>
        <Stage draw={draw} handle={stage} className="h-[76px]" dir="ltr" />
        <Readouts
          items={[
            { label: 'Average', value: tries.length ? `${Math.round(average)} ms` : '0 ms' },
            { label: 'Median', value: tries.length ? `${Math.round(median(tries))} ms` : '0 ms' },
            { label: 'Fastest', value: tries.length ? `${Math.round(Math.min(...tries))} ms` : '0 ms' },
            { label: 'Tries', value: `${tries.length} / ${TRIES}` },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              window.clearTimeout(timer.current)
              area.current?.removeAttribute('data-go')
              setTries([])
              go('idle')
            }}
          >
            <RotateCcw aria-hidden="true" />
            Start over
          </Button>
          <p className="text-sm text-muted-foreground">
            <Kbd>Space</Kbd> also works when the area has focus.
          </p>
        </div>
        <Say>{phase === 'shown' ? `${Math.round(last)} milliseconds` : phase === 'early' ? 'Too early' : ''}</Say>
      </ToolPanel>
    </div>
  )
}
