import { useMemo, useState } from 'react'
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { PixelField } from '../device/stage'
import { Kbd, More, NumberField, Readouts, Say, Toggle, useHotkeys } from '../device/ui'
import { ClockFace, PixelClock, SoundPicker, useCues, useTabTitle, useWakeLock } from './kit'
import { PlanBar } from './PlanBar'
import type { PomodoroSettings } from './time'
import { countdownText, planLength, pomodoroPlan } from './time'
import { usePlan } from './usePlan'

const PRESETS: { id: string; label: string; s: PomodoroSettings }[] = [
  { id: 'classic', label: '25 / 5', s: { focus: 25, short: 5, long: 15, rounds: 4 } },
  { id: 'long', label: '50 / 10', s: { focus: 50, short: 10, long: 30, rounds: 3 } },
  { id: 'short', label: '15 / 3', s: { focus: 15, short: 3, long: 10, rounds: 4 } },
]
const NAMES = { work: 'Focus', rest: 'Short break', long: 'Long break', prepare: '', cooldown: '' }

export default function PomodoroTimer() {
  const [s, setS] = useState<PomodoroSettings>(PRESETS[0].s)
  const [auto, setAuto] = useState(true)
  const [awake, setAwake] = useState(false)
  const [task, setTask] = useState('')
  const [count, setCount] = useState({ rounds: 0, minutes: 0 })
  const cues = useCues()
  const plan = useMemo(() => pomodoroPlan(s), [s])
  const run = usePlan(plan, cues, {
    auto,
    countIn: false,
    onPhaseEnd: (p) => p.kind === 'work' && setCount((c) => ({ rounds: c.rounds + 1, minutes: c.minutes + p.ms / 60_000 })),
  })
  useWakeLock(awake && run.running)
  const name = run.phase ? NAMES[run.phase.kind] : 'All rounds are done'
  useTabTitle(run.running ? `${countdownText(run.left())} ${name}` : null)
  useHotkeys({ ' ': run.toggle, s: run.skip })
  const set = (k: keyof PomodoroSettings) => (v: number) => setS({ ...s, [k]: Math.round(v) })
  const same = (a: PomodoroSettings) => (Object.keys(a) as (keyof PomodoroSettings)[]).every((k) => a[k] === s[k])

  return (
    <div className="space-y-4">
      <ToolPanel>
        <ClockFace>
          {(big) => (
            <div className={cn('space-y-6', big && 'mx-auto w-full max-w-6xl space-y-10')}>
              <div className="min-h-14 pe-10">
                <p className={cn('font-[740]', big ? 'text-5xl' : 'text-[1.75rem] leading-tight')} role="status">
                  {name}
                </p>
                <p className="text-[0.9375rem] text-muted-foreground">
                  {task ? (
                    <span translate="no">{task}</span>
                  ) : run.phase ? (
                    <span>
                      Round {run.phase.round} of {s.rounds}
                    </span>
                  ) : (
                    <span>Press Start for a new session.</span>
                  )}
                </p>
              </div>
              <PixelClock read={() => countdownText(run.left())} running={run.running} spoken={countdownText(run.left())} height={big ? '34vh' : 'clamp(5rem, 18vw, 9rem)'} />
              <PixelField value={() => (run.phase ? 1 - run.left() / run.phase.ms : 1)} rows={2} />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="lg" className="min-w-32" onClick={run.toggle}>
                  {run.running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                  {run.running ? 'Pause' : 'Start'}
                </Button>
                <Button type="button" size="lg" variant="outline" onClick={run.skip} disabled={run.done}>
                  <SkipForward aria-hidden="true" />
                  Skip
                </Button>
                <Button type="button" size="lg" variant="outline" onClick={run.reset}>
                  <RotateCcw aria-hidden="true" />
                  Reset
                </Button>
              </div>
            </div>
          )}
        </ClockFace>
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">The whole session, {countdownText(planLength(plan))}. Tall columns are focus time.</p>
          <PlanBar plan={plan} elapsed={run.elapsed} running={run.running} />
        </div>
        <Readouts
          items={[
            { label: 'Focus rounds finished', value: count.rounds, hint: 'Since you opened the page' },
            { label: 'Focus time finished', value: `${Math.round(count.minutes)} min` },
          ]}
        />
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          <Kbd>Space</Kbd> starts and pauses, <Kbd>S</Kbd> skips to the next part.
        </p>
      </ToolPanel>

      <ToolPanel title="Settings">
        <div className="space-y-1.5">
          <Label htmlFor="pomo-task">What are you working on? (optional)</Label>
          <Input id="pomo-task" value={task} maxLength={80} autoComplete="off" onChange={(e) => setTask(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button key={p.id} type="button" size="sm" variant={same(p.s) ? 'default' : 'outline'} aria-pressed={same(p.s)} onClick={() => setS(p.s)}>
              {p.label}
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <NumberField label="Focus" unit="min" value={s.focus} min={1} max={180} onChange={set('focus')} />
          <NumberField label="Short break" unit="min" value={s.short} min={1} max={60} onChange={set('short')} />
          <NumberField label="Long break" unit="min" value={s.long} min={1} max={120} onChange={set('long')} />
          <NumberField label="Rounds" value={s.rounds} min={1} max={12} onChange={set('rounds')} />
        </div>
        <Toggle label="Start each part by itself" hint="When this is off, the timer rings and waits for you." checked={auto} onChange={setAuto} />
        <More label="Sound and screen">
          <SoundPicker cues={cues} />
          <Toggle label="Keep the screen on while it runs" checked={awake} onChange={setAwake} />
        </More>
      </ToolPanel>
      <Say>{run.done ? 'The session is over' : ''}</Say>
    </div>
  )
}
