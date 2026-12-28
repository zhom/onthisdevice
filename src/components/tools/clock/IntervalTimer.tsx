import { useMemo, useState } from 'react'
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PixelField } from '../device/stage'
import { Kbd, NumberField, Say, Toggle, useHotkeys } from '../device/ui'
import { ClockFace, PixelClock, SoundPicker, useCues, useTabTitle, useWakeLock } from './kit'
import { PlanBar } from './PlanBar'
import type { IntervalSettings, PhaseKind } from './time'
import { countdownText, intervalPlan, planLength } from './time'
import { usePlan } from './usePlan'

const PRESETS: { id: string; label: string; s: IntervalSettings }[] = [
  { id: 'tabata', label: 'Tabata 20 / 10', s: { prepare: 10, work: 20, rest: 10, rounds: 8, sets: 1, setRest: 60, cooldown: 0 } },
  { id: 'hiit', label: 'HIIT 40 / 20', s: { prepare: 10, work: 40, rest: 20, rounds: 10, sets: 1, setRest: 60, cooldown: 0 } },
  { id: 'circuit', label: 'Circuit, 3 sets', s: { prepare: 10, work: 45, rest: 15, rounds: 6, sets: 3, setRest: 90, cooldown: 60 } },
  { id: 'emom', label: 'Every minute, 10 min', s: { prepare: 10, work: 60, rest: 0, rounds: 10, sets: 1, setRest: 0, cooldown: 0 } },
  { id: 'boxing', label: 'Boxing 3:00 / 1:00', s: { prepare: 10, work: 180, rest: 60, rounds: 12, sets: 1, setRest: 0, cooldown: 0 } },
]
const NAMES: Record<PhaseKind, string> = { prepare: 'Get ready', work: 'Work', rest: 'Rest', long: 'Rest between sets', cooldown: 'Cool down' }

export default function IntervalTimer() {
  const [s, setS] = useState<IntervalSettings>(PRESETS[0].s)
  const [countIn, setCountIn] = useState(true)
  const [awake, setAwake] = useState(true)
  const cues = useCues()
  const plan = useMemo(() => intervalPlan(s), [s])
  const run = usePlan(plan, cues, { auto: true, countIn })
  useWakeLock(awake && run.running)
  const name = run.phase ? NAMES[run.phase.kind] : 'Finished'
  const next = plan[run.state.index + 1]
  const total = planLength(plan)
  useTabTitle(run.running ? `${countdownText(run.left())} ${name}` : null)
  useHotkeys({ ' ': run.toggle, arrowright: run.skip, arrowleft: run.back })
  const set = (k: keyof IntervalSettings) => (v: number) => setS({ ...s, [k]: Math.round(v) })
  const same = (a: IntervalSettings) => (Object.keys(a) as (keyof IntervalSettings)[]).every((k) => a[k] === s[k])
  const work = run.phase?.kind === 'work' && run.running

  return (
    <div className="space-y-4">
      <ToolPanel>
        <ClockFace>
          {(big) => (
            <div className={cn('space-y-6', big && 'mx-auto w-full max-w-6xl space-y-10')}>
              <div className="min-h-16 pe-10">
                <p className={cn('font-[760]', big ? 'text-7xl' : 'text-[2.25rem] leading-tight')} role="status" data-phase={run.phase?.kind ?? 'done'}>
                  <span className={cn('box-decoration-clone transition-colors duration-150', work && 'bg-foreground px-2 text-background')}>{name}</span>
                </p>
                <p className={cn('mt-1 text-muted-foreground', big && 'text-2xl')}>
                  {run.phase ? (
                    <span>
                      Round {run.phase.round} of {s.rounds}
                      {s.sets > 1 ? `, set ${run.phase.set} of ${s.sets}` : ''}
                    </span>
                  ) : (
                    <span>Press Start to go again.</span>
                  )}
                </p>
              </div>
              <PixelClock read={() => countdownText(run.left())} running={run.running} spoken={countdownText(run.left())} height={big ? '36vh' : 'clamp(5rem, 18vw, 9rem)'} />
              <PixelField value={() => (run.phase ? run.left() / run.phase.ms : 0)} rows={big ? 5 : 3} />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="lg" className="min-w-32" onClick={run.toggle}>
                  {run.running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                  {run.running ? 'Pause' : 'Start'}
                </Button>
                <Button type="button" size="lg" variant="outline" className="px-3" onClick={run.back} aria-label="Back">
                  <SkipBack className="rtl:-scale-x-100" aria-hidden="true" />
                </Button>
                <Button type="button" size="lg" variant="outline" className="px-3" onClick={run.skip} disabled={run.done} aria-label="Skip">
                  <SkipForward className="rtl:-scale-x-100" aria-hidden="true" />
                </Button>
                <Button type="button" size="lg" variant="outline" className="px-3" onClick={run.reset} aria-label="Reset">
                  <RotateCcw aria-hidden="true" />
                </Button>
                {next && run.running ? (
                  <p className="ms-auto text-sm text-muted-foreground">
                    Next: {NAMES[next.kind]}, {countdownText(next.ms)}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </ClockFace>
        <div className="space-y-2">
          <p className="num text-sm text-muted-foreground">
            {countdownText(total - run.elapsed())} of {countdownText(total)} left. Tall columns are work.
          </p>
          <PlanBar plan={plan} elapsed={run.elapsed} running={run.running} />
        </div>
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          <Kbd>Space</Kbd> starts and pauses, <Kbd>←</Kbd> and <Kbd>→</Kbd> change the part.
        </p>
      </ToolPanel>

      <ToolPanel title="Workout">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button key={p.id} type="button" size="sm" variant={same(p.s) ? 'default' : 'outline'} aria-pressed={same(p.s)} onClick={() => setS(p.s)}>
              {p.label}
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <NumberField label="Work" unit="s" value={s.work} min={1} max={3600} onChange={set('work')} />
          <NumberField label="Rest" unit="s" value={s.rest} min={0} max={3600} onChange={set('rest')} />
          <NumberField label="Rounds" value={s.rounds} min={1} max={99} onChange={set('rounds')} />
          <NumberField label="Sets" value={s.sets} min={1} max={20} onChange={set('sets')} />
          <NumberField label="Get ready" unit="s" value={s.prepare} min={0} max={600} onChange={set('prepare')} />
          <NumberField label="Between sets" unit="s" value={s.setRest} min={0} max={3600} onChange={set('setRest')} />
          <NumberField label="Cool down" unit="s" value={s.cooldown} min={0} max={3600} onChange={set('cooldown')} />
        </div>
        <Toggle label="Beep in the last 3 seconds" checked={countIn} onChange={setCountIn} />
        <Toggle label="Keep the screen on while it runs" checked={awake} onChange={setAwake} />
        <SoundPicker cues={cues} />
      </ToolPanel>
      <Say>{run.done ? 'The workout is over' : ''}</Say>
    </div>
  )
}
