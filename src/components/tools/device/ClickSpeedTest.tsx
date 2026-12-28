import { useCallback, useEffect, useRef, useState } from 'react'
import { StackedBars } from '@/components/viz'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { countOf } from '@/lib/i18n/count'
import { formatNumber } from '@/lib/utils'
import { Segmented } from '../generators/GenUi'
import { clickSpeed } from './measure'
import type { Frame, StageHandle } from './stage'
import { PITCH, Stage, approach, pixel } from './stage'
import { Readouts, Say } from './ui'

const LENGTHS = ['1', '5', '10', '30', '60'] as const
type Length = (typeof LENGTHS)[number]
type Phase = 'ready' | 'running' | 'done'

interface Run {
  length: Length
  clicks: number
  cps: number
}

export default function ClickSpeedTest() {
  const [length, setLength] = useState<Length>('5')
  const [phase, setPhase] = useState<Phase>('ready')
  const [clicks, setClicks] = useState(0)
  const [left, setLeft] = useState(5)
  const [result, setResult] = useState<ReturnType<typeof clickSpeed> | null>(null)
  const [runs, setRuns] = useState<Run[]>([])
  const times = useRef<number[]>([])
  const start = useRef(0)
  const lockUntil = useRef(0)
  const levels = useRef(new Float32Array(0))
  const targets = useRef(new Uint8Array(0))
  const dims = useRef({ cols: 1, rows: 1 })
  const rings = useRef<{ x: number; y: number; t: number }[]>([])
  const stage = useRef<StageHandle | null>(null)
  const seconds = Number(length)

  const clear = useCallback(() => {
    targets.current.fill(0)
    stage.current?.wake()
  }, [])

  const finish = useCallback(() => {
    const r = clickSpeed(times.current, seconds)
    setResult(r)
    setPhase('done')
    setLeft(0)
    setRuns((old) => [{ length, clicks: r.perSecond.reduce((a, b) => a + b, 0), cps: r.cps }, ...old].slice(0, 8))
    // Clicks that were already on their way must not start a new run.
    lockUntil.current = performance.now() + 1200
  }, [length, seconds])

  useEffect(() => {
    if (phase !== 'running') return
    let raf = 0
    const tick = () => {
      const t = seconds - (performance.now() - start.current) / 1000
      if (t <= 0) return finish()
      setLeft(Math.ceil(t * 10) / 10)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const end = window.setTimeout(finish, seconds * 1000 + 40)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(end)
    }
  }, [phase, seconds, finish])

  const press = (x: number, y: number, at: number) => {
    if (phase !== 'running') {
      if (performance.now() < lockUntil.current) return
      times.current = []
      start.current = at
      setResult(null)
      setPhase('running')
      clear()
    }
    const t = at - start.current
    if (t > seconds * 1000) return
    times.current.push(t)
    setClicks(times.current.length)
    // The next click lights the free pixel nearest to the pointer.
    const { cols, rows } = dims.current
    let best = -1
    let near = Infinity
    for (let i = 0; i < targets.current.length; i++) {
      if (targets.current[i]) continue
      const d = ((i % cols) * PITCH - x) ** 2 + (Math.floor(i / cols) * PITCH - y) ** 2
      if (d < near) {
        near = d
        best = i
      }
    }
    if (best < 0) clear()
    else targets.current[best] = 1
    rings.current.push({ x: Math.min(cols - 1, Math.floor(x / PITCH)), y: Math.min(rows - 1, Math.floor(y / PITCH)), t: performance.now() })
    stage.current?.wake()
  }

  const draw = useCallback(({ ctx, w, h, dt, pal, reduced }: Frame) => {
    const cols = Math.max(1, Math.floor((w + 3) / PITCH))
    const rows = Math.max(1, Math.floor((h + 3) / PITCH))
    if (levels.current.length !== cols * rows) {
      levels.current = new Float32Array(cols * rows)
      targets.current = new Uint8Array(cols * rows)
      dims.current = { cols, rows }
    }
    const now = performance.now()
    let moving = false
    rings.current = rings.current.filter((r) => now - r.t < 380)
    const push = new Float32Array(reduced ? 0 : cols * rows)
    if (!reduced)
      for (const r of rings.current) {
        moving = true
        const p = (now - r.t) / 380
        const radius = p * 7
        for (let dy = -8; dy <= 8; dy++)
          for (let dx = -8; dx <= 8; dx++) {
            const c = r.x + dx
            const q = r.y + dy
            if (c < 0 || q < 0 || c >= cols || q >= rows) continue
            const d = Math.abs(Math.hypot(dx, dy) - radius)
            if (d < 1) push[q * cols + c] = Math.max(push[q * cols + c], (1 - d) * (1 - p))
          }
      }
    for (let i = 0; i < levels.current.length; i++) {
      const to = targets.current[i]
      const v = reduced ? to : approach(levels.current[i], to, dt, 50)
      levels.current[i] = v
      if (v !== to) moving = true
      const x = (i % cols) * PITCH
      const y = Math.floor(i / cols) * PITCH
      ctx.fillStyle = pal.fill
      ctx.fillRect(x, y, 8, 8)
      ctx.fillStyle = pal.ink
      pixel(ctx, x, y, 8, Math.max(v, reduced ? 0 : push[i]))
    }
    return moving
  }, [])

  const best = runs.filter((r) => r.length === length).reduce((m, r) => Math.max(m, r.cps), 0)
  const live = phase === 'running' ? clicks / Math.max(0.2, seconds - left) : (result?.cps ?? 0)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <Segmented
          label="Length of the test"
          value={length}
          options={LENGTHS.map((l) => ({ value: l, label: `${l} s` }))}
          onChange={(l) => {
            setLength(l)
            setPhase('ready')
            setLeft(Number(l))
            setClicks(0)
            setResult(null)
            clear()
          }}
        />
        <button
          type="button"
          data-area
          className="relative block w-full cursor-pointer touch-none overflow-hidden rounded-lg bg-background p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            press(e.clientX - r.left - 12, e.clientY - r.top - 12, e.timeStamp)
          }}
          onKeyDown={(e) => {
            if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return
            e.preventDefault()
            const r = e.currentTarget.getBoundingClientRect()
            press(r.width / 2, r.height / 2, e.timeStamp)
          }}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={phase === 'running' ? 'Click as fast as you can' : 'Start the click test'}
        >
          <Stage draw={draw} handle={stage} className="h-[19rem]" />
          <span className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="rounded-md bg-background px-4 py-2 text-center">
              <span className="num block text-[2.5rem] leading-tight font-[740]" translate="no">
                {phase === 'ready' ? `${length} s` : phase === 'running' ? clicks : `${formatNumber(live, 1)}`}
              </span>
              <span className="block text-sm text-muted-foreground">
                {phase === 'ready' ? 'The clock starts on your first click.' : phase === 'running' ? 'Keep clicking' : 'clicks per second. Click for another run.'}
              </span>
            </span>
          </span>
        </button>
        <Readouts
          items={[
            { label: 'Clicks per second', value: formatNumber(live, 1) },
            { label: 'Clicks', value: clicks },
            { label: 'Time left', value: `${left.toFixed(1)} s` },
            { label: 'Best run', value: best ? formatNumber(best, 1) : '0', hint: `In ${length} s, since you opened the page` },
          ]}
        />
        <Say>{phase === 'done' && result ? `${countOf(clicks, 'click', 'clicks')}, ${formatNumber(result.cps, 1)} per second` : ''}</Say>
      </ToolPanel>

      {phase === 'done' && result && seconds > 1 ? (
        <ToolPanel title="Your run, second by second">
          <StackedBars
            categories={result.perSecond.map((_, i) => i + 1)}
            series={[{ id: 'clicks', label: 'Clicks', values: result.perSecond }]}
            categoryLabel="Second"
            height={180}
            summary={`The fastest second had ${countOf(result.best, 'click', 'clicks')}.`}
          />
        </ToolPanel>
      ) : null}
    </div>
  )
}
