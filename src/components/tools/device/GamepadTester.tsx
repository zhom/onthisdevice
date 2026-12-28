import { useCallback, useEffect, useRef, useState } from 'react'
import { Gamepad2, Vibrate } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { circularity } from './measure'
import type { Frame, StageHandle } from './stage'
import { PITCH, Stage, pixel } from './stage'
import { Pick, Readouts } from './ui'

/** Names of the standard mapping, https://www.w3.org/TR/gamepad/#remapping */
const STANDARD = ['A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle', 'Left bumper', 'Right bumper', 'Left trigger', 'Right trigger', 'View / Share', 'Menu / Options', 'Left stick', 'Right stick', 'Up', 'Down', 'Left', 'Right', 'Home', 'Touchpad']

interface Snapshot {
  index: number
  id: string
  mapping: string
  buttons: number[]
  axes: number[]
}

const DIRECTIONS = 36
const TRAIL = 40

interface StickMemory {
  trail: { x: number; y: number }[]
  reach: number[]
}
const freshStick = (): StickMemory => ({ trail: [], reach: new Array<number>(DIRECTIONS).fill(0) })

type Rumble = { playEffect?: (type: string, params: Record<string, number>) => Promise<unknown>; pulse?: (value: number, ms: number) => Promise<unknown> }

function Stick({ label, x, y, memory }: { label: string; x: number; y: number; memory: StickMemory }) {
  const pos = useRef({ x, y })
  pos.current = { x, y }
  const draw = useCallback(
    ({ ctx, w, h, pal }: Frame) => {
      const r = Math.min(w, h) / 2 - 6
      const cx = w / 2
      const cy = h / 2
      ctx.fillStyle = pal.paper
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      // The farthest reach in each direction, as a ring that fills in.
      ctx.fillStyle = pal.ink
      memory.reach.forEach((m, i) => {
        if (m < 0.2) return
        const a = (i / DIRECTIONS) * Math.PI * 2
        const d = Math.min(1.08, m) * r
        ctx.fillRect(cx + Math.cos(a) * d - 2, cy + Math.sin(a) * d - 2, 4, 4)
      })
      memory.trail.forEach((p, i) => {
        ctx.globalAlpha = (i / TRAIL) * 0.6
        pixel(ctx, cx + p.x * r - 4, cy + p.y * r - 4, 8, 1)
      })
      ctx.globalAlpha = 1
      ctx.strokeStyle = pal.hairline
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(cx - 6, cy)
      ctx.lineTo(cx + 6, cy)
      ctx.moveTo(cx, cy - 6)
      ctx.lineTo(cx, cy + 6)
      ctx.stroke()
      ctx.fillRect(cx + pos.current.x * r - 8, cy + pos.current.y * r - 8, 16, 16)
    },
    [memory],
  )
  const off = Math.hypot(x, y)
  const error = circularity(memory.reach)
  return (
    <div className="min-w-0">
      <Stage draw={draw} className="aspect-square max-h-56" />
      <p className="mt-2 text-sm font-[600]">{label}</p>
      <p className="num text-[0.8125rem] text-muted-foreground" translate="no">
        {x.toFixed(3)}, {y.toFixed(3)}
      </p>
      <p className="num text-[0.8125rem] text-muted-foreground">
        {error === null ? `Distance from center: ${(off * 100).toFixed(1)}%` : `Circle error: ${(error * 100).toFixed(1)}%`}
      </p>
    </div>
  )
}

export default function GamepadTester() {
  const [supported, setSupported] = useState(true)
  const [pads, setPads] = useState<Snapshot[]>([])
  const [selected, setSelected] = useState(0)
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set())
  const [rumble, setRumble] = useState<'idle' | 'on' | 'none'>('idle')
  const memory = useRef<StickMemory[]>([freshStick(), freshStick()])
  const lastKey = useRef('')
  const idle = useRef<StageHandle | null>(null)

  useEffect(() => {
    if (typeof navigator.getGamepads !== 'function') {
      setSupported(false)
      return
    }
    let raf = 0
    const poll = () => {
      raf = 0
      const list = [...navigator.getGamepads()].filter((g): g is Gamepad => g !== null && g.connected)
      const snap = list.map((g) => ({ index: g.index, id: g.id, mapping: g.mapping, buttons: g.buttons.map((b) => (b.pressed ? Math.max(b.value, 0.01) : b.value)), axes: [...g.axes] }))
      // Render only when a value changed, so an idle controller costs nothing.
      const key = snap.map((s) => `${s.index}:${s.buttons.join()}|${s.axes.map((a) => a.toFixed(3)).join()}`).join(';')
      if (key !== lastKey.current) {
        lastKey.current = key
        const g = snap.find((s) => s.index === selected) ?? snap[0]
        if (g) {
          for (let s = 0; s < 2; s++) {
            const x = g.axes[s * 2]
            const y = g.axes[s * 2 + 1]
            if (x === undefined || y === undefined) continue
            const m = memory.current[s]
            m.trail.push({ x, y })
            if (m.trail.length > TRAIL) m.trail.shift()
            const d = Math.hypot(x, y)
            const i = Math.round(((Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2)) / ((Math.PI * 2) / DIRECTIONS)) % DIRECTIONS
            if (d > m.reach[i]) m.reach[i] = d
          }
          setSeen((old) => {
            const add = g.buttons.flatMap((v, i) => (v > 0.1 && !old.has(i) ? [i] : []))
            return add.length ? new Set([...old, ...add]) : old
          })
        }
        setPads(snap)
      }
      if (list.length && !document.hidden) raf = requestAnimationFrame(poll)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(poll)
    }
    wake()
    window.addEventListener('gamepadconnected', wake)
    window.addEventListener('gamepaddisconnected', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('gamepadconnected', wake)
      window.removeEventListener('gamepaddisconnected', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [selected])

  const pad = pads.find((p) => p.index === selected) ?? pads[0]

  const drawIdle = useCallback(({ ctx, w, h, now, pal, reduced }: Frame) => {
    // A dot that looks around, as a stick would.
    const cols = Math.floor(w / PITCH)
    const rows = Math.floor(h / PITCH)
    const t = reduced ? 0 : now / 900
    const cx = cols / 2 + Math.cos(t) * 2.4
    const cy = rows / 2 + Math.sin(t) * 2.4
    ctx.fillStyle = pal.ink
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const ring = Math.abs(Math.hypot(c - cols / 2 + 0.5, r - rows / 2 + 0.5) - 6)
        const dot = Math.hypot(c - cx + 0.5, r - cy + 0.5)
        pixel(ctx, c * PITCH, r * PITCH, 8, Math.max(ring < 0.55 ? 1 : 0, 1.6 - dot))
      }
    return !reduced
  }, [])

  const vibrate = async () => {
    const g = navigator.getGamepads()[pad?.index ?? 0] as (Gamepad & { vibrationActuator?: Rumble; hapticActuators?: Rumble[] }) | null
    const motor = g?.vibrationActuator ?? g?.hapticActuators?.[0]
    if (!motor) return setRumble('none')
    setRumble('on')
    try {
      if (motor.playEffect) await motor.playEffect('dual-rumble', { duration: 700, strongMagnitude: 1, weakMagnitude: 0.6 })
      else await motor.pulse?.(1, 700)
      setRumble('idle')
    } catch {
      setRumble('none')
    }
  }

  const reset = () => {
    memory.current = [freshStick(), freshStick()]
    lastKey.current = ''
    setSeen(new Set())
  }

  if (!supported) {
    return (
      <ToolPanel>
        <p>This browser cannot read game controllers. Use a current version of Chrome, Edge, Firefox or Safari.</p>
      </ToolPanel>
    )
  }

  if (!pad) {
    return (
      <ToolPanel>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Stage draw={drawIdle} handle={idle} className="h-[165px] max-w-[165px]" />
          <p className="text-[1.125rem] font-[680]" role="status">
            Connect a controller and press a button on it
          </p>
          <p className="max-w-md text-sm text-pretty text-muted-foreground">USB and Bluetooth both work. The browser hides a controller from the page until you press one of its buttons.</p>
        </div>
      </ToolPanel>
    )
  }

  const standard = pad.mapping === 'standard'
  const name = (i: number) => (standard ? (STANDARD[i] ?? `Button ${i}`) : `Button ${i}`)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-[600]" role="status">
              <Gamepad2 className="size-4" aria-hidden="true" />
              Controller connected
            </p>
            <p className="mt-1 text-sm break-words text-muted-foreground" translate="no">
              {pad.id}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void vibrate()} disabled={rumble === 'on'}>
              <Vibrate aria-hidden="true" />
              Vibrate
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              Start over
            </Button>
          </div>
        </div>
        {rumble === 'none' ? <p className="text-sm text-muted-foreground">The browser cannot start the motors of this controller.</p> : null}
        {pads.length > 1 ? (
          <Pick
            label="Controller"
            value={String(pad.index)}
            options={pads.map((p) => ({ value: String(p.index), label: `${p.index + 1}: ${p.id}` }))}
            onChange={(v) => {
              setSelected(Number(v))
              reset()
            }}
          />
        ) : null}

        <div className="grid grid-cols-2 gap-4 sm:gap-8">
          {[0, 1].map((s) =>
            pad.axes[s * 2 + 1] === undefined ? null : <Stick key={s} label={s === 0 ? 'Left stick' : 'Right stick'} x={pad.axes[s * 2]} y={pad.axes[s * 2 + 1]} memory={memory.current[s]} />,
          )}
        </div>

        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {pad.buttons.map((v, i) => (
            <li
              key={i}
              data-button={i}
              data-value={v.toFixed(2)}
              className={cn('relative overflow-hidden rounded-md px-3 py-2 text-sm', seen.has(i) ? 'bg-chart-4 text-foreground' : 'bg-background text-muted-foreground')}
            >
              <span className="flex justify-between gap-2">
                <span className="truncate">{name(i)}</span>
                <span className="num">{v.toFixed(2)}</span>
              </span>
              <span className="absolute inset-0 flex origin-left justify-between gap-2 bg-foreground px-3 py-2 text-background rtl:origin-right" style={{ clipPath: `inset(0 ${(1 - v) * 100}% 0 0)` }} aria-hidden="true">
                <span className="truncate">{name(i)}</span>
                <span className="num">{v.toFixed(2)}</span>
              </span>
            </li>
          ))}
        </ul>
        <Readouts
          items={[
            { label: 'Buttons that worked', value: `${seen.size} / ${pad.buttons.length}` },
            { label: 'Axes', value: pad.axes.length },
            { label: 'Mapping', value: standard ? 'Standard' : 'Own layout', hint: standard ? undefined : 'The browser does not know this model, so buttons show as numbers.' },
          ]}
        />
      </ToolPanel>
    </div>
  )
}
