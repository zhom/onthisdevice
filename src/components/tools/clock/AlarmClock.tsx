import { useEffect, useRef, useState } from 'react'
import { BellOff, BellPlus, TriangleAlert, X } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { PixelField } from '../device/stage'
import { Pick, Say, Toggle } from '../device/ui'
import type { Cue } from './kit'
import { ClockFace, PixelClock, SoundPicker, useCues, useTabTitle, useTicker, useWakeLock } from './kit'
import type { Repeat } from './time'
import { MINUTE, nextAlarm } from './time'

interface Alarm {
  id: number
  hour: number
  minute: number
  label: string
  repeat: Repeat
  on: boolean
  /** The moment it rings next. */
  at: number
}

const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Monday to Friday' },
]
const two = (n: number) => String(n).padStart(2, '0')

/** "in 7 h 20 min" as numbers for the sentence below the clock. */
function awayText(ms: number): string {
  const m = Math.ceil(ms / MINUTE)
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`
}

export default function AlarmClock() {
  const [now, setNow] = useState(0)
  const [time, setTime] = useState('07:00')
  const [label, setLabel] = useState('')
  const [repeat, setRepeat] = useState<Repeat>('once')
  const [alarms, setAlarms] = useState<Alarm[]>([])
  const [ringing, setRinging] = useState<{ id: number; at: number; label: string } | null>(null)
  const [snooze, setSnooze] = useState<'5' | '10' | '15'>('10')
  const [awake, setAwake] = useState(false)
  const cues = useCues()
  const ref = useRef({ alarms, ringing })
  ref.current = { alarms, ringing }
  const nextId = useRef(1)

  const armed = alarms.filter((a) => a.on).sort((a, b) => a.at - b.at)
  const next = armed[0]

  const sync = () => {
    const { alarms: list, ringing: loud } = ref.current
    const all: Cue[] = list.filter((a) => a.on).map((a) => ({ id: `a${a.id}`, at: a.at, chime: cues.chime, loop: true }))
    if (loud) all.push({ id: `a${loud.id}`, at: loud.at, chime: cues.chime, loop: true })
    cues.sync(all)
  }
  const put = (list: Alarm[], loud = ref.current.ringing) => {
    ref.current = { alarms: list, ringing: loud }
    setAlarms(list)
    setRinging(loud)
    sync()
  }

  useTicker(
    true,
    () => {
      const t = Date.now()
      setNow(t)
      const due = ref.current.alarms.find((a) => a.on && a.at <= t)
      if (due) {
        const list = ref.current.alarms.map((a) => (a === due ? (a.repeat === 'once' ? { ...a, on: false } : { ...a, at: nextAlarm(new Date(t), a.hour, a.minute, a.repeat).getTime() }) : a))
        put(list, { id: due.id, at: due.at, label: due.label })
      } else sync()
    },
    250,
  )
  useWakeLock(awake && (armed.length > 0 || ringing !== null))
  useTabTitle(ringing ? `Alarm${ringing.label ? `: ${ringing.label}` : ''}` : next ? `Alarm at ${two(new Date(next.at).getHours())}:${two(new Date(next.at).getMinutes())}` : null)

  // A closed tab cannot ring, so the browser asks before it closes.
  useEffect(() => {
    if (!armed.length) return
    const ask = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [armed.length])

  const add = () => {
    const m = /^(\d{1,2}):(\d{2})/.exec(time)
    if (!m) return
    cues.unlock()
    const hour = Number(m[1])
    const minute = Number(m[2])
    put([...ref.current.alarms, { id: nextId.current++, hour, minute, label: label.trim(), repeat, on: true, at: nextAlarm(new Date(), hour, minute, repeat).getTime() }])
    setLabel('')
  }
  const stop = () => put(ref.current.alarms, null)
  const later = () => {
    if (!ringing) return
    const at = Date.now() + Number(snooze) * MINUTE
    const d = new Date(at)
    put([...ref.current.alarms, { id: nextId.current++, hour: d.getHours(), minute: d.getMinutes(), label: ringing.label || 'Snooze', repeat: 'once', on: true, at }], null)
  }

  const clock = () => {
    const d = new Date()
    return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
  }

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-xl bg-muted px-4 py-3 text-[0.9375rem]">
        <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-[680]">Keep this tab open.</strong> The alarm rings only while the tab is open, the device is awake and its volume is up. For something that you must not miss, use the clock app of your phone.
        </span>
      </p>

      <ToolPanel className={cn(ringing && 'inset-ring-4 inset-ring-foreground')}>
        <ClockFace>
          {(big) => (
            <div className={cn('space-y-5', big && 'mx-auto w-full max-w-6xl space-y-10')}>
              <p className="min-h-7 pe-10 text-[1.125rem] font-[680]" role="status">
                {ringing ? <span translate={ringing.label ? 'no' : undefined}>{ringing.label || 'The alarm rings'}</span> : next ? <span>Next alarm in {awayText(next.at - now)}</span> : <span>No alarm is set</span>}
              </p>
              {now ? <PixelClock read={clock} running={true} spoken={clock()} height={big ? '36vh' : 'clamp(3.75rem, 15vw, 8rem)'} /> : <div style={{ height: 'clamp(3.75rem, 15vw, 8rem)' }} />}
              <PixelField value={() => (next && !ringing ? Math.max(0, 1 - (next.at - Date.now()) / (12 * 60 * MINUTE)) : ringing ? 1 : 0)} rows={1} />
              {ringing ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="lg" onClick={stop}>
                    <BellOff aria-hidden="true" />
                    Stop the alarm
                  </Button>
                  <Button type="button" size="lg" variant="outline" onClick={later}>
                    Snooze for {snooze} min
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">The row of pixels fills over the last 12 hours before the alarm.</p>
              )}
            </div>
          )}
        </ClockFace>
      </ToolPanel>

      <ToolPanel title="Set an alarm">
        <form
          className="grid gap-3 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="alarm-time">Time</Label>
            <Input id="alarm-time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="num w-full sm:w-36" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="alarm-label">Name (optional)</Label>
            <Input id="alarm-label" value={label} maxLength={40} autoComplete="off" onChange={(e) => setLabel(e.target.value)} />
          </div>
          <Pick label="Repeat" value={repeat} options={REPEATS} onChange={setRepeat} />
          <Button type="submit">
            <BellPlus aria-hidden="true" />
            Set alarm
          </Button>
        </form>
        {alarms.length ? (
          <ul className="space-y-1">
            {alarms.map((a) => (
              <li key={a.id} className="flex items-center gap-4 rounded-lg bg-background px-4 py-3" data-alarm={a.on ? 'on' : 'off'}>
                <span className={cn('num text-[1.5rem] font-[720]', !a.on && 'text-muted-foreground')} translate="no">
                  {two(a.hour)}:{two(a.minute)}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  {a.label ? (
                    <span className="block truncate" translate="no">
                      {a.label}
                    </span>
                  ) : null}
                  <span className="block text-muted-foreground">{REPEATS.find((r) => r.value === a.repeat)?.label}</span>
                </span>
                <Switch
                  checked={a.on}
                  aria-label={`Alarm at ${two(a.hour)}:${two(a.minute)}`}
                  onCheckedChange={(on) => {
                    cues.unlock()
                    put(ref.current.alarms.map((x) => (x.id === a.id ? { ...x, on, at: nextAlarm(new Date(), x.hour, x.minute, x.repeat).getTime() } : x)))
                  }}
                />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove this alarm" onClick={() => put(ref.current.alarms.filter((x) => x.id !== a.id))}>
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </ToolPanel>

      <ToolPanel title="Sound and screen">
        <SoundPicker cues={cues} />
        <Pick
          label="Snooze"
          value={snooze}
          options={[
            { value: '5', label: '5 minutes' },
            { value: '10', label: '10 minutes' },
            { value: '15', label: '15 minutes' },
          ]}
          onChange={setSnooze}
          className="sm:max-w-60"
        />
        <Toggle label="Keep the screen on" hint="This also stops a laptop from going to sleep by itself while the tab is in front." checked={awake} onChange={setAwake} />
      </ToolPanel>
      <Say>{ringing ? 'The alarm rings' : ''}</Say>
    </div>
  )
}
