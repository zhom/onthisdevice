import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { countOf } from '@/lib/i18n/count'
import { cn } from '@/lib/utils'
import { DOUBLE_CLICK_FAULT_MS, eventRate, nearestPolling } from './measure'
import type { Frame, StageHandle } from './stage'
import { PITCH, Stage, pixel } from './stage'
import { Readouts, Say } from './ui'

interface ButtonState {
  count: number
  faults: number
  /** Shortest time between two presses, in ms. */
  shortest: number | null
}

const NAMES = ['Left button', 'Wheel button', 'Right button', 'Back button', 'Forward button']
const EMPTY: ButtonState = { count: 0, faults: 0, shortest: null }
const blank = () => NAMES.map(() => ({ ...EMPTY }))

/** Outline paths of the mouse picture, in a 120 x 190 box. */
const SHAPES = [
  'M56 4 H40 A36 36 0 0 0 4 40 V78 H56 Z',
  'M54 24 H66 V56 H54 Z',
  'M64 4 H80 A36 36 0 0 1 116 40 V78 H64 Z',
  'M4 110 H14 V134 H4 Z',
  'M4 84 H14 V106 H4 Z',
]

export default function MouseTest() {
  const [buttons, setButtons] = useState<ButtonState[]>(blank)
  const [down, setDown] = useState<ReadonlySet<number>>(new Set())
  const [wheel, setWheel] = useState({ up: 0, down: 0, side: 0 })
  const [rate, setRate] = useState(0)
  const [peak, setPeak] = useState(0)
  const [touch, setTouch] = useState(false)
  const area = useRef<HTMLDivElement>(null)
  const lastDown = useRef<number[]>([])
  const stamps = useRef<number[]>([])
  const cells = useRef(new Map<string, { x: number; y: number; t: number }>())
  const rings = useRef<{ x: number; y: number; t: number }[]>([])
  const roll = useRef({ at: 0, to: 0 })
  const stage = useRef<StageHandle | null>(null)
  const wheelStage = useRef<StageHandle | null>(null)

  useEffect(() => {
    const el = area.current
    if (!el) return
    const at = (e: PointerEvent | MouseEvent) => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const onDown = (e: MouseEvent) => {
      if (e.button > 4) return
      e.preventDefault()
      const b = e.button
      const gap = lastDown.current[b] === undefined ? null : e.timeStamp - lastDown.current[b]
      lastDown.current[b] = e.timeStamp
      setButtons((all) =>
        all.map((s, i) =>
          i === b
            ? {
                count: s.count + 1,
                faults: s.faults + (gap !== null && gap < DOUBLE_CLICK_FAULT_MS ? 1 : 0),
                shortest: gap === null ? s.shortest : Math.min(s.shortest ?? Infinity, gap),
              }
            : s,
        ),
      )
      setDown((d) => new Set(d).add(b))
      rings.current.push({ ...at(e), t: performance.now() })
      stage.current?.wake()
    }
    const onUp = (e: MouseEvent) => {
      // Back and forward act on release in most browsers.
      if (e.button > 2 && el.contains(e.target as Node)) e.preventDefault()
      setDown((d) => {
        const next = new Set(d)
        next.delete(e.button)
        return next
      })
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setWheel((s) => ({ up: s.up + (e.deltaY < 0 ? 1 : 0), down: s.down + (e.deltaY > 0 ? 1 : 0), side: s.side + (e.deltaX !== 0 && e.deltaY === 0 ? 1 : 0) }))
      roll.current.to += Math.sign(e.deltaY) * Math.min(3, Math.max(0.4, Math.abs(e.deltaY) / (e.deltaMode ? 3 : 100)))
      wheelStage.current?.wake()
    }
    const raw = 'onpointerrawupdate' in window
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return setTouch(e.pointerType === 'touch')
      const all = e.getCoalescedEvents?.() ?? []
      for (const c of all.length ? all : [e]) stamps.current.push(c.timeStamp)
      if (stamps.current.length > 9000) stamps.current.splice(0, 4000)
      const now = performance.now()
      for (const c of all.length ? all : [e]) {
        const p = at(c)
        const x = Math.floor(p.x / PITCH)
        const y = Math.floor(p.y / PITCH)
        cells.current.set(`${x},${y}`, { x, y, t: now })
      }
      stage.current?.wake()
    }
    const menu = (e: Event) => e.preventDefault()
    el.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener(raw ? 'pointerrawupdate' : 'pointermove', onMove as EventListener)
    if (raw) el.addEventListener('pointerdown', onMove)
    el.addEventListener('contextmenu', menu)
    el.addEventListener('auxclick', menu)
    const timer = window.setInterval(() => {
      const now = performance.now()
      const s = stamps.current
      while (s.length && s[0] < now - 1000) s.shift()
      const r = Math.round(eventRate(s, now))
      setRate(r)
      if (r) setPeak((p) => Math.max(p, r))
    }, 200)
    return () => {
      el.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener(raw ? 'pointerrawupdate' : 'pointermove', onMove as EventListener)
      el.removeEventListener('pointerdown', onMove)
      el.removeEventListener('contextmenu', menu)
      el.removeEventListener('auxclick', menu)
      window.clearInterval(timer)
    }
  }, [])

  const draw = useCallback(({ ctx, pal, reduced }: Frame) => {
    const now = performance.now()
    ctx.fillStyle = pal.ink
    for (const [key, c] of cells.current) {
      const age = (now - c.t) / 900
      if (age >= 1) cells.current.delete(key)
      else pixel(ctx, c.x * PITCH, c.y * PITCH, 8, reduced ? 1 : 1 - age)
    }
    rings.current = rings.current.filter((r) => now - r.t < 450)
    if (!reduced) {
      for (const r of rings.current) {
        const p = (now - r.t) / 450
        const n = Math.round(2 + p * 5)
        const cx = Math.floor(r.x / PITCH)
        const cy = Math.floor(r.y / PITCH)
        for (let dx = -n; dx <= n; dx++)
          for (let dy = -n; dy <= n; dy++)
            if (Math.round(Math.hypot(dx, dy)) === n) pixel(ctx, (cx + dx) * PITCH, (cy + dy) * PITCH, 8, 1 - p)
      }
    }
    return cells.current.size > 0 || rings.current.length > 0
  }, [])

  const drawWheel = useCallback(({ ctx, w, h, dt, pal, reduced }: Frame) => {
    const r = roll.current
    r.at = reduced ? r.to : r.at + (r.to - r.at) * (1 - Math.exp(-dt / 70))
    if (Math.abs(r.at - r.to) < 0.01) r.at = r.to
    ctx.fillStyle = pal.ink
    // Ridges on a turning cylinder.
    for (let i = -4; i <= 4; i++) {
      const a = (i + ((((-r.at * 1.5) % 1) + 1) % 1)) * 0.6
      if (Math.abs(a) > Math.PI / 2) continue
      const y = h / 2 + Math.sin(a) * (h / 2 - 2)
      const t = Math.max(1, Math.cos(a) * 5)
      ctx.fillRect(0, y - t / 2, w, t)
    }
    return r.at !== r.to
  }, [])

  const reset = () => {
    setButtons(blank())
    setWheel({ up: 0, down: 0, side: 0 })
    setPeak(0)
    lastDown.current = []
    stamps.current = []
  }

  const faults = buttons.reduce((a, b) => a + b.faults, 0)
  const nominal = nearestPolling(peak)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div ref={area} className="relative cursor-crosshair touch-pan-y overflow-hidden rounded-lg bg-background select-none" data-area>
          <Stage draw={draw} handle={stage} className="h-[22rem]" />
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="relative h-[190px] w-[120px]">
              <svg viewBox="0 0 120 190" className="size-full" aria-hidden="true">
                <path d="M4 82 H116 V126 A56 60 0 0 1 4 126 Z" className="fill-muted" />
                {SHAPES.map((d, i) => (
                  <path
                    key={NAMES[i]}
                    d={d}
                    data-button={i}
                    data-down={down.has(i) || undefined}
                    className={cn('transition-[fill] ease-(--ease-out)', down.has(i) ? 'fill-foreground duration-0' : buttons[i].count ? 'fill-chart-4 duration-300' : 'fill-muted duration-300')}
                  />
                ))}
              </svg>
              <div className={cn('absolute top-[26px] left-[55px] h-[28px] w-[10px] overflow-hidden', down.has(1) && 'invert')}>
                <Stage draw={drawWheel} handle={wheelStage} className="h-full" />
              </div>
            </div>
          </div>
          <p className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-center text-sm text-muted-foreground">
            {touch ? 'This is a touch. Connect a mouse for this test.' : 'Click, scroll and move the mouse in this area.'}
          </p>
        </div>

        <Readouts
          items={[
            { label: 'Polling rate now', value: rate ? `${rate} Hz` : '0 Hz' },
            { label: 'Highest polling rate', value: peak ? `${peak} Hz` : 'Move the mouse', hint: nominal ? `Close to the ${nominal} Hz setting` : undefined },
            { label: 'Wheel steps up', value: wheel.up },
            { label: 'Wheel steps down', value: wheel.down, hint: wheel.side ? countOf(wheel.side, 'step sideways', 'steps sideways') : undefined },
          ]}
        />
      </ToolPanel>

      <ToolPanel
        title="Buttons"
        footer={
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            Start over
          </Button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] text-sm">
            <thead>
              <tr className="text-start text-muted-foreground">
                <th className="py-1.5 pe-3 text-start font-medium">Button</th>
                <th className="py-1.5 pe-3 text-end font-medium">Clicks</th>
                <th className="py-1.5 pe-3 text-end font-medium">Shortest gap</th>
                <th className="py-1.5 text-end font-medium">Faults</th>
              </tr>
            </thead>
            <tbody className="num">
              {buttons.map((b, i) => (
                <tr key={NAMES[i]}>
                  <td className="py-1.5 pe-3">{NAMES[i]}</td>
                  <td className="py-1.5 pe-3 text-end">{b.count}</td>
                  <td className="py-1.5 pe-3 text-end">{b.shortest === null ? '' : `${Math.round(b.shortest)} ms`}</td>
                  <td className={cn('py-1.5 text-end', b.faults > 0 && 'font-[700]')}>{b.faults}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Say>{faults ? countOf(faults, 'double-click fault', 'double-click faults') : ''}</Say>
        <p className="text-sm text-pretty text-muted-foreground">
          {faults
            ? `Two presses came less than ${DOUBLE_CLICK_FAULT_MS} ms apart. Click slowly, once per second: if the count still rises, the switch of that button is worn.`
            : `Click each button slowly, about 20 times. Two presses less than ${DOUBLE_CLICK_FAULT_MS} ms apart count as a double-click fault.`}
        </p>
      </ToolPanel>
    </div>
  )
}
