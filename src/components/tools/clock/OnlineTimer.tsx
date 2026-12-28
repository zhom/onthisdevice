import { useRef, useState } from 'react'
import { BellOff, Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { PixelField } from '../device/stage'
import { Say, Toggle, useHotkeys } from '../device/ui'
import type { Cue } from './kit'
import { ClockFace, PixelClock, SoundPicker, useCues, useTabTitle, useTicker, useWakeLock } from './kit'
import type { Countdown } from './time'
import { MINUTE, countdownText, extendTimer, leftOf, parseLength, pauseTimer, resetTimer, startTimer } from './time'

const PRESETS = [1, 3, 5, 10, 15, 20, 30, 45, 60]

export default function OnlineTimer() {
  const [timers, setTimers] = useState<Countdown[]>([{ id: 1, label: '', total: 5 * MINUTE, left: 5 * MINUTE, endAt: null }])
  const [ringing, setRinging] = useState<ReadonlySet<number>>(new Set())
  const [length, setLength] = useState('')
  const [name, setName] = useState('')
  const [awake, setAwake] = useState(true)
  const [, setTick] = useState(0)
  const cues = useCues()
  const ref = useRef(timers)
  ref.current = timers
  const rung = useRef<Map<number, number>>(new Map())
  const nextId = useRef(2)

  const sync = (list: Countdown[], loud: ReadonlyMap<number, number> = rung.current) => {
    const all: Cue[] = list.flatMap((t) => (t.endAt !== null ? [{ id: `t${t.id}`, at: t.endAt, chime: cues.chime, loop: true }] : []))
    for (const [id, at] of loud) all.push({ id: `t${id}`, at, chime: cues.chime, loop: true })
    cues.sync(all)
  }

  const change = (list: Countdown[]) => {
    ref.current = list
    setTimers(list)
    sync(list)
  }
  const edit = (id: number, f: (t: Countdown) => Countdown) => change(ref.current.map((t) => (t.id === id ? f(t) : t)))

  const quiet = (id?: number) => {
    for (const k of [...rung.current.keys()]) if (id === undefined || k === id) rung.current.delete(k)
    setRinging(new Set(rung.current.keys()))
    sync(ref.current)
  }

  const running = timers.some((t) => t.endAt !== null)
  useTicker(running || ringing.size > 0, () => {
    const now = Date.now()
    const over = ref.current.filter((t) => t.endAt !== null && t.endAt <= now)
    if (over.length) {
      for (const t of over) rung.current.set(t.id, t.endAt!)
      setRinging(new Set(rung.current.keys()))
      change(ref.current.map((t) => (over.includes(t) ? { ...t, endAt: null, left: 0 } : t)))
    } else sync(ref.current)
    setTick((n) => n + 1)
  })
  const canWake = useWakeLock(awake && (running || ringing.size > 0))

  const now = Date.now()
  const next = timers.filter((t) => t.endAt !== null).sort((a, b) => a.endAt! - b.endAt!)[0]
  const loud = timers.find((t) => ringing.has(t.id))
  useTabTitle(loud ? `Time is up${loud.label ? `: ${loud.label}` : ''}` : next ? `${countdownText(leftOf(next, now))}${next.label ? ` ${next.label}` : ''}` : null)

  // Opening the sound output can take 0.2 s, so every action reads the clock first.
  const toggle = (t: Countdown) => {
    const pressed = Date.now()
    cues.unlock()
    quiet(t.id)
    edit(t.id, (x) => (x.endAt !== null ? pauseTimer(x, pressed) : startTimer(x, pressed)))
  }
  const add = (ms: number, start: boolean, label = '') => {
    const pressed = Date.now()
    cues.unlock()
    const list = ref.current
    const t: Countdown = { id: nextId.current++, label, total: ms, left: ms, endAt: start ? pressed + ms : null }
    // The first timer is a placeholder until someone uses it.
    const only = list.length === 1 && list[0].endAt === null && list[0].left === list[0].total && !list[0].label
    change(only ? [t] : [...list, t])
  }
  useHotkeys({ ' ': () => (ringing.size ? quiet() : timers.length === 1 && toggle(timers[0])) })

  const parsed = parseLength(length)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((m) => (
            <Button key={m} type="button" variant="outline" size="sm" onClick={() => add(m * MINUTE, true)}>
              {m === 60 ? '1 hour' : `${m} min`}
            </Button>
          ))}
        </div>
        <form
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            if (parsed === null) return
            add(parsed, true, name.trim())
            setLength('')
            setName('')
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="timer-length">Length</Label>
            <Input id="timer-length" value={length} onChange={(e) => setLength(e.target.value)} placeholder="7, 1:30 or 1h 20m" autoComplete="off" aria-invalid={length !== '' && parsed === null} aria-describedby="timer-read" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timer-name">Name (optional)</Label>
            <Input id="timer-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Pasta" maxLength={40} autoComplete="off" />
          </div>
          <Button type="submit" disabled={parsed === null}>
            <Plus aria-hidden="true" />
            Start timer
          </Button>
          <p id="timer-read" className="text-sm text-muted-foreground sm:col-span-3">
            {length === '' ? 'A plain number means minutes.' : parsed === null ? 'Write a length such as 7, 1:30, 90s or 1h 20m, up to 100 hours.' : `The timer runs for ${countdownText(parsed)}.`}
          </p>
        </form>
      </ToolPanel>

      <div className={cn('grid gap-4', timers.length > 1 && 'md:grid-cols-2')}>
        {timers.map((t) => {
          const up = ringing.has(t.id)
          const left = leftOf(t, now)
          const live = t.endAt !== null
          return (
            <ToolPanel key={t.id} className={cn(up && 'inset-ring-3 inset-ring-foreground')}>
              <ClockFace>
                {(big) => (
                  <div className={cn('space-y-4', big && 'mx-auto w-full max-w-6xl space-y-10')} data-timer={t.id}>
                    <p className="min-h-6 truncate pe-10 text-[0.9375rem] font-[620]" translate={t.label ? 'no' : undefined}>
                      {t.label || (up ? 'Time is up' : live ? 'Running' : left === 0 ? 'Finished' : 'Ready')}
                    </p>
                    <PixelClock read={() => countdownText(leftOf(ref.current.find((x) => x.id === t.id) ?? t, Date.now()))} running={live} spoken={countdownText(left)} height={big ? '36vh' : timers.length > 1 ? '5.5rem' : 'clamp(5rem, 18vw, 9rem)'} />
                    <PixelField value={() => leftOf(ref.current.find((x) => x.id === t.id) ?? t, Date.now()) / t.total} rows={big ? 4 : 2} />
                    <div className="flex flex-wrap items-center gap-2">
                      {up ? (
                        <Button type="button" size="lg" onClick={() => (quiet(t.id), edit(t.id, resetTimer))}>
                          <BellOff aria-hidden="true" />
                          Stop the sound
                        </Button>
                      ) : (
                        <Button type="button" onClick={() => toggle(t)} className="min-w-28">
                          {live ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                          {live ? 'Pause' : left < t.total && left > 0 ? 'Continue' : 'Start'}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const pressed = Date.now()
                          cues.unlock()
                          quiet(t.id)
                          edit(t.id, (x) => extendTimer(x, MINUTE, pressed))
                        }}
                      >
                        +1 min
                      </Button>
                      <Button type="button" variant="outline" size="icon" aria-label="Reset" disabled={!live && left === t.total} onClick={() => (quiet(t.id), edit(t.id, resetTimer))}>
                        <RotateCcw aria-hidden="true" />
                      </Button>
                      {timers.length > 1 && !big ? (
                        <Button type="button" variant="ghost" size="icon" aria-label="Remove this timer" className="ms-auto" onClick={() => (quiet(t.id), change(ref.current.filter((x) => x.id !== t.id)))}>
                          <X aria-hidden="true" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                )}
              </ClockFace>
            </ToolPanel>
          )
        })}
      </div>

      <ToolPanel title="Sound and screen">
        <SoundPicker cues={cues} />
        <Toggle label="Keep the screen on while a timer runs" hint={canWake ? undefined : 'This browser cannot do it. Set a longer screen timeout on your device.'} checked={awake && canWake} onChange={setAwake} />
        <p className="text-sm text-muted-foreground">You can use other tabs in the meantime. Keep this tab open: a closed tab cannot ring.</p>
      </ToolPanel>
      <Say>{loud ? `Time is up${loud.label ? `: ${loud.label}` : ''}` : ''}</Say>
    </div>
  )
}
