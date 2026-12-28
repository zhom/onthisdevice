import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { countOf } from '@/lib/i18n/count'
import { cn } from '@/lib/utils'
import type { Block, KeyCap, LayoutId, Press } from './keyboard'
import { SILENT, guessLayout, isChatter, keepsDefault, keyboardBlocks } from './keyboard'
import type { Frame, StageHandle } from './stage'
import { PITCH, Stage } from './stage'
import { Kbd, Pick, Readouts, Say, Toggle, isTyping } from './ui'

const LAYOUTS: { value: LayoutId; label: string }[] = [
  { value: 'ansi', label: 'Windows or Linux, US shape (ANSI)' },
  { value: 'iso', label: 'Windows or Linux, European shape (ISO)' },
  { value: 'mac', label: 'Mac, US shape' },
  { value: 'mac-iso', label: 'Mac, European shape' },
]

const ROLL_MS = 4000
const LANES = 8

const Cap = memo(function Cap({ k, legend, held, seen }: { k: KeyCap; legend: string; held: boolean; seen: boolean }) {
  const silent = SILENT.has(k.code)
  return (
    <div
      className="absolute p-[0.09em]"
      style={{ insetInlineStart: `${k.x}em`, top: `${k.y}em`, width: `${k.w}em`, height: `${k.h}em` }}
      data-code={k.code}
      data-state={held ? 'held' : seen ? 'seen' : 'new'}
    >
      <div
        style={k.notch ? { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 16.7% 100%, 16.7% 50%, 0 50%)' } : undefined}
        className={cn(
          'relative grid size-full place-items-center overflow-hidden rounded-[0.14em] transition-[scale,background-color,color] ease-(--ease-out)',
          held ? 'scale-[0.9] bg-foreground text-background duration-50' : 'duration-200',
          !held && (seen ? 'bg-chart-4 text-foreground dark:bg-chart-4' : 'bg-background text-muted-foreground'),
          silent && 'opacity-50',
        )}
      >
        <span className={cn('max-w-full truncate px-[0.2em] leading-none font-[620]', legend.length > 2 || k.h < 1 ? 'text-[0.24em]' : 'text-[0.36em]')}>{legend}</span>
      </div>
    </div>
  )
})

function Keys({ block, held, seen, legends }: { block: Block; held: ReadonlySet<string>; seen: ReadonlySet<string>; legends: Record<string, string> }) {
  return (
    <div className="@container min-w-0" style={{ flex: `${block.w} 1 0` }}>
      <div className="relative" style={{ fontSize: `calc(100cqw / ${block.w})`, height: `${block.h}em` }}>
        {block.keys.map((k) => (
          <Cap key={k.code} k={k} legend={legends[k.code] ?? k.label} held={held.has(k.code)} seen={seen.has(k.code)} />
        ))}
      </div>
    </div>
  )
}

export default function KeyboardTester() {
  const [layout, setLayout] = useState<LayoutId>('ansi')
  const [full, setFull] = useState(true)
  const [capture, setCapture] = useState(true)
  const [held, setHeld] = useState<ReadonlySet<string>>(new Set())
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set())
  const [most, setMost] = useState(0)
  const [last, setLast] = useState<{ key: string; code: string; keyCode: number; location: number } | null>(null)
  const [log, setLog] = useState<Press[]>([])
  const [chatter, setChatter] = useState<Record<string, number>>({})
  const [legends, setLegends] = useState<Record<string, string>>({})
  const roll = useRef<(Press & { lane: number })[]>([])
  const lastUp = useRef<Map<string, number>>(new Map())
  const lastEscape = useRef(0)
  const stage = useRef<StageHandle | null>(null)

  useEffect(() => {
    setLayout(guessLayout(navigator.platform || navigator.userAgent, navigator.language))
    if (window.innerWidth < 640) setFull(false)
    const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } }).keyboard
    kb?.getLayoutMap?.().then(
      (map) => setLegends((old) => ({ ...Object.fromEntries([...map].map(([code, key]) => [code, key.length === 1 ? key.toUpperCase() : key])), ...old })),
      () => {},
    )
  }, [])

  const release = useCallback((code: string, at: number) => {
    lastUp.current.set(code, at)
    for (const p of roll.current) if (p.code === code && p.up === null) p.up = at
    setLog((l) => l.map((p) => (p.code === code && p.up === null ? { ...p, up: at } : p)))
    setHeld((h) => {
      if (!h.has(code)) return h
      const next = new Set(h)
      next.delete(code)
      return next
    })
    stage.current?.wake()
  }, [])

  useEffect(() => {
    if (!capture) return
    const down = (e: KeyboardEvent) => {
      if (isTyping(e)) return
      if (!keepsDefault(e)) e.preventDefault()
      if (e.repeat) return
      const at = performance.now()
      const code = e.code || e.key
      if (code === 'Escape') {
        if (at - lastEscape.current < 500) setCapture(false)
        lastEscape.current = at
      }
      const label = e.key.length === 1 && e.key !== ' ' ? e.key.toUpperCase() : e.key === ' ' ? 'Space' : e.key
      const bounce = isChatter(lastUp.current.get(code), at)
      if (bounce) setChatter((c) => ({ ...c, [code]: (c[code] ?? 0) + 1 }))
      // AltGr, dead keys and shifted characters would write a wrong legend on the key.
      if (e.key.length === 1 && e.key !== ' ' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !code.startsWith('Numpad')) {
        setLegends((l) => (l[code] === label ? l : { ...l, [code]: label }))
      }
      const busy = new Set(roll.current.filter((p) => p.up === null).map((p) => p.lane))
      let lane = 0
      while (busy.has(lane)) lane++
      const press: Press = { code, label, down: at, up: null, chatter: bounce }
      roll.current = [...roll.current.filter((p) => p.up === null || at - p.up < ROLL_MS), { ...press, lane }]
      setLog((l) => [press, ...l].slice(0, 12))
      setLast({ key: e.key, code, keyCode: e.keyCode, location: e.location })
      setSeen((s) => (s.has(code) ? s : new Set(s).add(code)))
      setHeld((h) => {
        const next = new Set(h).add(code)
        setMost((m) => Math.max(m, next.size))
        return next
      })
      // Caps Lock on a Mac sends one event per change of state, so no release follows.
      if (code === 'CapsLock') window.setTimeout(() => release(code, performance.now()), 150)
      stage.current?.wake()
    }
    const up = (e: KeyboardEvent) => {
      if (isTyping(e)) return
      const at = performance.now()
      const code = e.code || e.key
      // Windows reports Print Screen only on release.
      setSeen((s) => (s.has(code) ? s : new Set(s).add(code)))
      release(code, at)
      // A Mac sends no release for keys that go up while Command is down.
      if (e.key === 'Meta') for (const p of roll.current) if (p.up === null) release(p.code, at)
    }
    const blur = () => {
      for (const p of roll.current) if (p.up === null) release(p.code, performance.now())
      lastUp.current.clear()
    }
    window.addEventListener('keydown', down, { capture: true })
    window.addEventListener('keyup', up, { capture: true })
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down, { capture: true })
      window.removeEventListener('keyup', up, { capture: true })
      window.removeEventListener('blur', blur)
      blur()
    }
  }, [capture, release])

  const draw = useCallback(({ ctx, w, h, pal }: Frame) => {
    const t = performance.now()
    let alive = false
    ctx.font = `600 11px ${pal.font}`
    ctx.textBaseline = 'middle'
    for (const p of roll.current) {
      if (p.lane >= LANES) continue
      const x1 = w - ((t - (p.up ?? t)) / ROLL_MS) * w
      if (x1 < -80) continue
      alive = true
      const x0 = w - ((t - p.down) / ROLL_MS) * w
      const y = h - (p.lane + 1) * PITCH * 1.5 + 3
      ctx.fillStyle = p.up === null ? pal.ink : pal.grey
      ctx.fillRect(x0, y, Math.max(4, x1 - x0), PITCH * 1.5 - 4)
      if (x1 - x0 > ctx.measureText(p.label).width + 8) {
        ctx.fillStyle = pal.paper
        ctx.fillText(p.label, Math.max(4, x0 + 4), y + (PITCH * 1.5 - 4) / 2 + 0.5)
      }
    }
    return alive
  }, [])

  const blocks = useMemo(() => keyboardBlocks(layout, full), [layout, full])
  const known = useMemo(() => new Set(blocks.flatMap((b) => b.keys.map((k) => k.code))), [blocks])
  const testable = [...known].filter((c) => !SILENT.has(c))
  const missing = testable.filter((c) => !seen.has(c))
  const extra = [...seen].filter((c) => !known.has(c))
  const bouncing = Object.entries(chatter)

  const reset = () => {
    setSeen(new Set())
    setMost(0)
    setLog([])
    setLast(null)
    setChatter({})
    roll.current = []
  }

  const report = [
    `Keys that worked: ${testable.length - missing.length} of ${testable.length}`,
    `Most keys at once: ${most}`,
    `Not pressed or not working: ${missing.join(', ') || 'none'}`,
    `Double presses: ${bouncing.map(([c, n]) => `${c} (${n})`).join(', ') || 'none'}`,
  ].join('\n')

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className={cn('flex gap-3 sm:gap-4', full && 'max-sm:flex-wrap')} dir="ltr" aria-hidden="true" translate="no">
          <div className={cn('flex min-w-0', full ? 'max-sm:basis-full sm:flex-[15]' : 'flex-1')}>
            <Keys block={blocks[0]} held={held} seen={seen} legends={legends} />
          </div>
          {full ? (
            <div className="flex min-w-0 gap-3 max-sm:basis-full sm:flex-[7] sm:gap-4">
              <Keys block={blocks[1]} held={held} seen={seen} legends={legends} />
              <Keys block={blocks[2]} held={held} seen={seen} legends={legends} />
            </div>
          ) : null}
        </div>

        <Stage draw={draw} handle={stage} style={{ height: LANES * PITCH * 1.5 }} dir="ltr">
          {log.length === 0 ? (
            <p className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-muted-foreground">Press any key. Each bar here lasts as long as the key is down.</p>
          ) : null}
        </Stage>

        <Readouts
          items={[
            { label: 'Keys that worked', value: `${testable.length - missing.length} / ${testable.length}` },
            { label: 'Down now', value: held.size },
            { label: 'Most at once', value: most },
            { label: 'Double presses', value: bouncing.reduce((a, [, n]) => a + n, 0), hint: bouncing.length ? bouncing.map(([c]) => c).join(', ') : undefined },
          ]}
        />
        <Say>{last ? `${last.key === ' ' ? 'Space' : last.key}, code ${last.code}` : ''}</Say>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            Start over
          </Button>
          <CopyButton value={report} label="Copy report" />
          {capture ? (
            <p className="text-sm text-muted-foreground">
              Press <Kbd>Esc</Kbd> twice to give Tab and Space back to the page.
            </p>
          ) : (
            <Button type="button" size="sm" onClick={(e) => (e.currentTarget.blur(), setCapture(true))}>
              Test keys again
            </Button>
          )}
        </div>
      </ToolPanel>

      <div className="grid gap-4 md:grid-cols-2">
        <ToolPanel title="Last key">
          {last ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm" translate="no">
              {[
                ['event.key', last.key === ' ' ? '" "' : last.key],
                ['event.code', last.code],
                ['event.keyCode', String(last.keyCode)],
                ['event.location', String(last.location)],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-mono text-muted-foreground">{k}</dt>
                  <dd className="font-mono break-all text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">The key name, its physical code and the old key code show here.</p>
          )}
          {log.length ? (
            <ul className="space-y-1 text-sm" translate="no">
              {log.slice(0, 6).map((p) => (
                <li key={`${p.code}-${p.down}`} className="flex justify-between gap-4">
                  <span className="truncate">{p.label}</span>
                  <span className="num shrink-0 text-muted-foreground">
                    {p.chatter ? 'double press, ' : ''}
                    {p.up === null ? 'down' : `${Math.round(p.up - p.down)} ms`}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </ToolPanel>

        <ToolPanel title="Keyboard">
          <Pick label="Layout" value={layout} options={LAYOUTS} onChange={setLayout} />
          <Toggle label="Arrow keys and number pad" checked={full} onChange={setFull} />
          {extra.length ? (
            <p className="text-sm text-muted-foreground">
              Also pressed, not on this layout: <span translate="no">{extra.join(', ')}</span>
            </p>
          ) : null}
          {seen.size >= 10 && missing.length > 0 && missing.length <= 24 ? (
            <p className="text-sm text-muted-foreground">
              {countOf(missing.length, 'key', 'keys')} not pressed yet: <span translate="no">{missing.join(', ')}</span>
            </p>
          ) : null}
        </ToolPanel>
      </div>
    </div>
  )
}
