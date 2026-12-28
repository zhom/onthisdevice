import { useCallback, useEffect, useRef, useState } from 'react'
import { Eraser, Maximize, Minimize } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Frame, StageHandle } from './stage'
import { Stage, approach, useFullscreen } from './stage'
import { Readouts, Say } from './ui'

const CELL = 28
const GAP = 3

interface Finger {
  id: number
  n: number
  x: number
  y: number
  pressure: number
  size: number
  type: string
}

export default function TouchScreenTest() {
  const [now, setNow] = useState<{ count: number; pressure: number; size: number; type: string }>({ count: 0, pressure: 0, size: 0, type: '' })
  const [most, setMost] = useState(0)
  const [covered, setCovered] = useState(0)
  const [points, setPoints] = useState(0)
  const { ref, open, enter, exit } = useFullscreen<HTMLDivElement>()
  const fingers = useRef(new Map<number, Finger>())
  const hit = useRef(new Uint8Array(0))
  const level = useRef(new Float32Array(0))
  const grid = useRef({ cols: 0, rows: 0, cw: CELL, ch: CELL })
  const stage = useRef<StageHandle | null>(null)
  const surface = useRef<HTMLDivElement>(null)

  useEffect(() => setPoints(navigator.maxTouchPoints || 0), [])

  const clear = useCallback(() => {
    hit.current.fill(0)
    setCovered(0)
    setMost(0)
    stage.current?.wake()
  }, [])

  const report = () => {
    const list = [...fingers.current.values()]
    const f = list[list.length - 1]
    setNow({ count: list.length, pressure: f?.pressure ?? 0, size: f?.size ?? 0, type: f?.type ?? '' })
    setMost((m) => Math.max(m, list.length))
    const n = hit.current.length
    if (n) setCovered(hit.current.reduce((a, b) => a + b, 0) / n)
    stage.current?.wake()
  }

  const mark = (x: number, y: number) => {
    const { cols, rows, cw, ch } = grid.current
    const c = Math.floor(x / cw)
    const r = Math.floor(y / ch)
    if (c >= 0 && r >= 0 && c < cols && r < rows) hit.current[r * cols + c] = 1
  }

  useEffect(() => {
    const el = surface.current
    if (!el) return
    const move = (e: PointerEvent) => {
      const f = fingers.current.get(e.pointerId)
      if (!f) return
      const box = el.getBoundingClientRect()
      const all = e.getCoalescedEvents?.() ?? []
      for (const c of all.length ? all : [e]) {
        const x = c.clientX - box.left
        const y = c.clientY - box.top
        // A fast finger reports points far apart; fill the cells between them.
        const steps = Math.max(1, Math.ceil(Math.hypot(x - f.x, y - f.y) / 8))
        for (let i = 1; i <= steps; i++) mark(f.x + ((x - f.x) * i) / steps, f.y + ((y - f.y) * i) / steps)
        f.x = x
        f.y = y
      }
      f.pressure = e.pressure
      f.size = Math.max(e.width, e.height)
      report()
    }
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const box = el.getBoundingClientRect()
      const used = new Set([...fingers.current.values()].map((f) => f.n))
      let n = 1
      while (used.has(n)) n++
      const f = { id: e.pointerId, n, x: e.clientX - box.left, y: e.clientY - box.top, pressure: e.pressure, size: Math.max(e.width, e.height), type: e.pointerType }
      fingers.current.set(e.pointerId, f)
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* the pointer is already gone */
      }
      mark(f.x, f.y)
      report()
    }
    const up = (e: PointerEvent) => {
      if (fingers.current.delete(e.pointerId)) report()
    }
    // Safari on iOS ignores touch-action for the two-finger zoom.
    const stop = (e: Event) => e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('touchmove', stop, { passive: false })
    el.addEventListener('gesturestart', stop)
    el.addEventListener('contextmenu', stop)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('touchmove', stop)
      el.removeEventListener('gesturestart', stop)
      el.removeEventListener('contextmenu', stop)
    }
  }, [])

  const draw = useCallback(({ ctx, w, h, dt, pal, reduced }: Frame) => {
    const cols = Math.max(1, Math.round(w / CELL))
    const rows = Math.max(1, Math.round(h / CELL))
    if (cols !== grid.current.cols || rows !== grid.current.rows) {
      hit.current = new Uint8Array(cols * rows)
      level.current = new Float32Array(cols * rows)
    }
    const cw = w / cols
    const ch = h / rows
    grid.current = { cols, rows, cw, ch }
    let moving = false
    for (let i = 0; i < hit.current.length; i++) {
      const to = hit.current[i]
      const v = reduced ? to : approach(level.current[i], to, dt, 70)
      level.current[i] = v
      if (v !== to) moving = true
      const x = (i % cols) * cw
      const y = Math.floor(i / cols) * ch
      const sw = cw - GAP
      const sh = ch - GAP
      ctx.fillStyle = pal.fill
      ctx.fillRect(x, y, sw, sh)
      if (v > 0) {
        ctx.fillStyle = pal.ink
        ctx.fillRect(x + (sw * (1 - v)) / 2, y + (sh * (1 - v)) / 2, sw * v, sh * v)
      }
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const f of fingers.current.values()) {
      const r = Math.max(30, f.size / 2 + 14)
      ctx.beginPath()
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2)
      ctx.fillStyle = pal.paper
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = pal.ink
      ctx.stroke()
      ctx.fillStyle = pal.ink
      ctx.font = `700 18px ${pal.font}`
      ctx.fillText(String(f.n), f.x, f.y + 1)
    }
    return moving
  }, [])

  return (
    <ToolPanel>
      <div ref={ref} className={cn('flex flex-col bg-background', open ? 'fixed inset-0 z-[100]' : 'relative rounded-lg')}>
        <div ref={surface} data-area className={cn('relative touch-none select-none', open ? 'min-h-0 flex-1' : 'h-[24rem]')}>
          <Stage draw={draw} handle={stage} className="h-full" label="Drawing area. Every place that you touch fills in." />
          {covered === 0 && now.count === 0 ? (
            <p className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center">
              <span className="rounded-md bg-background px-3 py-2 text-sm">Touch here with one or more fingers. Drag over the whole area to find dead zones.</span>
            </p>
          ) : null}
        </div>
        {open ? (
          <div className="flex items-center justify-between gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <p className="num text-sm">
              {Math.round(covered * 100)}% covered
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={clear}>
                <Eraser aria-hidden="true" />
                Clear
              </Button>
              <Button type="button" size="sm" onClick={exit}>
                <Minimize aria-hidden="true" />
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => (clear(), enter())}>
          <Maximize aria-hidden="true" />
          Test the whole screen
        </Button>
        <Button type="button" variant="outline" onClick={clear}>
          <Eraser aria-hidden="true" />
          Clear
        </Button>
      </div>
      <Readouts
        items={[
          { label: 'Fingers now', value: now.count },
          { label: 'Most at once', value: most },
          { label: 'Area covered', value: `${Math.round(covered * 100)}%` },
          { label: 'Touch points reported', value: points, hint: points === 0 ? 'The browser reports no touch screen. A mouse also draws here.' : undefined },
          ...(now.type === 'pen' || (now.pressure > 0 && now.pressure !== 0.5) ? [{ label: 'Pressure', value: `${Math.round(now.pressure * 100)}%` }] : []),
        ]}
      />
      <Say>{covered > 0.995 ? 'The whole area responds to touch.' : ''}</Say>
    </ToolPanel>
  )
}
