import { useCallback, useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useReducedMotion, useTweenArray } from '@/components/viz'
import type { Frame, StageHandle } from '../../device/stage'
import { PITCH, Stage, pixel } from '../../device/stage'
import { Dial, Pick } from '../../device/ui'
import { CodeResult, HANDLE, dragHandle } from './CodeResult'
import type { Curve } from './colortools'
import { bezierAt, curveCss, num, parseCurve } from './colortools'

const PRESETS: { id: string; label: string; c: Curve }[] = [
  { id: 'ease', label: 'ease', c: [0.25, 0.1, 0.25, 1] },
  { id: 'ease-in', label: 'ease-in', c: [0.42, 0, 1, 1] },
  { id: 'ease-out', label: 'ease-out', c: [0, 0, 0.58, 1] },
  { id: 'ease-in-out', label: 'ease-in-out', c: [0.42, 0, 0.58, 1] },
  { id: 'soft-out', label: 'Soft landing', c: [0.22, 1, 0.36, 1] },
  { id: 'strong-in-out', label: 'Strong in and out', c: [0.76, 0, 0.24, 1] },
  { id: 'overshoot', label: 'Overshoot', c: [0.34, 1.56, 0.64, 1] },
  { id: 'windup', label: 'Wind-up', c: [0.36, 0, 0.66, -0.56] },
]
type Against = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out'
const AGAINST: Record<Against, Curve> = { linear: [0, 0, 1, 1], ease: PRESETS[0].c, 'ease-in': PRESETS[1].c, 'ease-out': PRESETS[2].c, 'ease-in-out': PRESETS[3].c }
/** The plot shows values from -0.5 to 1.5, so overshoot is visible. */
const LOW = -0.5
const SPAN = 2

export default function CubicBezierGenerator() {
  const [c, setC] = useState<Curve>([0.22, 1, 0.36, 1])
  const [text, setText] = useState('0.22, 1, 0.36, 1')
  const [ms, setMs] = useState(700)
  const [against, setAgainst] = useState<Against>('linear')
  const [held, setHeld] = useState(false)
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<StageHandle | null>(null)
  const start = useRef(-1)
  const replay = useRef(0)
  // Presets glide to their place. A dragged handle follows the pointer at once.
  const s = useTweenArray(c, { duration: held ? 0 : 320 }) as Curve

  const play = useCallback(() => {
    start.current = performance.now()
    stage.current?.wake()
  }, [])
  const set = (next: Curve, typed = false) => {
    setC(next)
    if (!typed) setText(next.map((v) => num(v)).join(', '))
    window.clearTimeout(replay.current)
    replay.current = window.setTimeout(play, 380)
  }
  useEffect(() => {
    const id = window.setTimeout(play, 700)
    return () => {
      window.clearTimeout(id)
      window.clearTimeout(replay.current)
    }
  }, [play])

  const top = (v: number) => (1 - (v - LOW) / SPAN) * 100
  const value = (y: number) => LOW + (1 - y / 100) * SPAN
  const move = (i: 0 | 1) => (x: number, y: number) => {
    const next = [...c] as Curve
    next[i * 2] = Math.round(Math.min(1, Math.max(0, x / 100)) * 100) / 100
    next[i * 2 + 1] = Math.round(Math.min(1.5, Math.max(-0.5, value(y))) * 100) / 100
    set(next)
  }
  const path = `M0 ${top(0)} C${s[0] * 100} ${top(s[1])} ${s[2] * 100} ${top(s[3])} 100 ${top(1)}`

  const draw = useCallback(
    ({ ctx, w, h, now, pal, reduced: still }: Frame) => {
      const lanes: [Curve, string][] = [
        [c, 'Your curve'],
        [AGAINST[against], against],
      ]
      const t = start.current < 0 ? 0 : still ? 1 : Math.min(1, Math.max(0, (now - start.current) / ms))
      const block = 3 * PITCH - 3
      const room = w * 0.14
      const track = w - block - room * 2
      lanes.forEach(([curve, name], i) => {
        const y = i * (h / 2) + 20
        ctx.font = `500 13px ${pal.font}`
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = i ? pal.grey : pal.ink
        ctx.fillText(name, 0, y - 6)
        const cols = Math.floor((w + 3) / PITCH)
        for (let k = 0; k < cols; k++) {
          ctx.fillStyle = pal.paper
          ctx.fillRect(k * PITCH, y + PITCH, 8, 8)
        }
        // Ghosts at equal times: far apart is fast, close together is slow.
        ctx.fillStyle = pal.ink
        for (let g = 1; g <= 14; g++) {
          const at = t - g * 0.022
          if (at <= 0 || t >= 1) continue
          ctx.globalAlpha = 0.22 * (1 - g / 15)
          ctx.fillRect(room + track * bezierAt(curve, at), y, block, block)
        }
        ctx.globalAlpha = 1
        const x = room + track * bezierAt(curve, t)
        ctx.fillStyle = i ? pal.grey : pal.ink
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) pixel(ctx, x + a * PITCH, y + b * PITCH, 8, 1)
      })
      return t < 1 && start.current >= 0
    },
    [c, against, ms],
  )

  const parsed = parseCurve(text)
  const css = curveCss(c)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <ToolPanel>
        <div className="rounded-lg bg-background px-6 py-4">
          <div ref={box} className="relative mx-auto aspect-[1/1.35] w-full max-w-80" dir="ltr">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
              <rect x="0" y={top(1)} width="100" height={top(0) - top(1)} className="fill-muted" />
              <line x1="0" y1={top(0)} x2={s[0] * 100} y2={top(s[1])} className="stroke-muted-foreground" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <line x1="100" y1={top(1)} x2={s[2] * 100} y2={top(s[3])} className="stroke-muted-foreground" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <path d={path} fill="none" className="stroke-foreground" strokeWidth="4" strokeLinecap="square" vectorEffect="non-scaling-stroke" />
            </svg>
            {([0, 1] as const).map((i) => {
              const at = { x: s[i * 2] * 100, y: top(s[i * 2 + 1]) }
              const d = dragHandle(box, { x: c[i * 2] * 100, y: top(c[i * 2 + 1]) }, move(i), 1)
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Handle ${i + 1}: time ${num(c[i * 2])}, value ${num(c[i * 2 + 1])}`}
                  data-handle={i}
                  className={HANDLE}
                  style={{ left: `${at.x}%`, top: `${at.y}%` }}
                  onPointerDown={(e) => {
                    setHeld(true)
                    d.onPointerDown(e)
                  }}
                  onPointerMove={d.onPointerMove}
                  onLostPointerCapture={() => setHeld(false)}
                  onKeyDown={d.onKeyDown}
                />
              )
            })}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Time runs from left to right, and the value from bottom to top. Outside the gray field the motion goes past its start or end.</p>
        <div className="space-y-1.5">
          <Label htmlFor="cb-values">Values</Label>
          <Input
            id="cb-values"
            className="font-mono"
            value={text}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={parsed === null}
            onChange={(e) => {
              setText(e.target.value)
              const p = parseCurve(e.target.value)
              if (p) set(p, true)
            }}
          />
          {parsed === null ? <p className="text-sm text-muted-foreground">Write four numbers. The first and the third must be from 0 to 1.</p> : null}
        </div>
      </ToolPanel>

      <div className="space-y-4">
        <ToolPanel>
          <Stage draw={draw} handle={stage} className="h-36" dir="ltr" />
          <div className="flex flex-wrap items-end gap-4">
            <Button type="button" onClick={play}>
              <Play aria-hidden="true" />
              Play
            </Button>
            <Pick label="Compare with" value={against} options={(Object.keys(AGAINST) as Against[]).map((k) => ({ value: k, label: k }))} onChange={(v) => (setAgainst(v), window.setTimeout(play, 60))} className="w-40" />
          </div>
          {reduced ? <p className="text-sm text-muted-foreground">Your system asks for less motion, so the blocks jump to the end.</p> : null}
          <Dial label="Duration" value={ms} min={100} max={3000} step={50} show={`${ms} ms`} onChange={(v) => (setMs(v), window.clearTimeout(replay.current), (replay.current = window.setTimeout(play, 380)))} />
          <CodeResult code={`transition: transform ${ms}ms ${css};`} />
        </ToolPanel>
        <ToolPanel title="Presets">
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => (
              <Button key={p.id} type="button" variant="outline" className="h-12 min-w-0 justify-start px-3" onClick={() => set(p.c)}>
                <svg viewBox="-10 -10 120 120" className="size-7 shrink-0 overflow-visible" aria-hidden="true">
                  <path d={`M0 100 C${p.c[0] * 100} ${100 - p.c[1] * 100} ${p.c[2] * 100} ${100 - p.c[3] * 100} 100 0`} fill="none" stroke="currentColor" strokeWidth="11" />
                </svg>
                <span className="truncate">{p.label}</span>
              </Button>
            ))}
          </div>
        </ToolPanel>
      </div>
    </div>
  )
}
