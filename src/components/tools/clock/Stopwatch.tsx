import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Flag, Pause, Play, RotateCcw } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PixelField } from '../device/stage'
import { Kbd, Say, Toggle, useHotkeys } from '../device/ui'
import { ClockFace, PixelClock, useTabTitle, useTicker, useWakeLock } from './kit'
import { countdownText, lapsCsv, lapsOf, stopwatchText } from './time'

interface State {
  /** Date.now() of the last start, or null while it is stopped. */
  startedAt: number | null
  /** Time from earlier runs. */
  base: number
  /** Total time at each lap. */
  laps: number[]
}
const ZERO: State = { startedAt: null, base: 0, laps: [] }
const KEY = 'otd:stopwatch'

export default function Stopwatch() {
  const [s, setS] = useState<State>(ZERO)
  const [awake, setAwake] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const ref = useRef(s)
  ref.current = s
  const running = s.startedAt !== null
  const elapsed = useCallback(() => ref.current.base + (ref.current.startedAt === null ? 0 : Date.now() - ref.current.startedAt), [])

  // A reload keeps the time; closing the tab forgets it.
  useEffect(() => {
    try {
      const old = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as State | null
      if (old && typeof old.base === 'number' && Array.isArray(old.laps)) setS(old)
    } catch {
      /* storage is off */
    }
  }, [])
  const update = (next: State) => {
    setS(next)
    ref.current = next
    setSeconds(Math.floor(elapsed() / 1000))
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* storage is off */
    }
  }

  useTicker(running, () => setSeconds(Math.floor(elapsed() / 1000)), 250)
  useWakeLock(running && awake)
  useTabTitle(running ? `${countdownText(seconds * 1000)} Stopwatch` : null)

  const toggle = () => update(running ? { ...s, base: elapsed(), startedAt: null } : { ...s, startedAt: Date.now() })
  const lap = () => {
    if (running) update({ ...s, laps: [...s.laps, elapsed()] })
  }
  const reset = () => update(ZERO)
  useHotkeys({ ' ': toggle, enter: toggle, l: lap, r: () => !running && reset() })

  const laps = useMemo(() => lapsOf(s.laps), [s.laps])
  const longest = Math.max(...laps.map((l) => l.lap), 1)
  const fastest = laps.length > 1 ? laps.reduce((a, b) => (b.lap < a.lap ? b : a)) : null
  const slowest = laps.length > 1 ? laps.reduce((a, b) => (b.lap > a.lap ? b : a)) : null
  const csv = useMemo(() => (laps.length ? new Blob([lapsCsv(laps)], { type: 'text/csv' }) : null), [laps])
  const text = laps.map((l) => `${l.n}\t${stopwatchText(l.lap)}\t${stopwatchText(l.total)}`).join('\n')
  const used = running || s.base > 0

  return (
    <div className="space-y-4">
      <ToolPanel>
        <ClockFace>
          {(big) => (
            <div className={cn('space-y-6', big && 'mx-auto w-full max-w-6xl space-y-10')}>
              <PixelClock read={() => stopwatchText(elapsed())} running={running} spoken={stopwatchText(seconds * 1000)} height={big ? '34vh' : 'clamp(4.5rem, 17vw, 9rem)'} className="pt-8" />
              <PixelField value={() => (elapsed() % 60_000) / 60_000} rows={1} />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="lg" className="min-w-32" onClick={toggle}>
                  {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                  {running ? 'Pause' : used ? 'Continue' : 'Start'}
                </Button>
                <Button type="button" size="lg" variant="outline" onClick={lap} disabled={!running}>
                  <Flag aria-hidden="true" />
                  Lap
                </Button>
                <Button type="button" size="lg" variant="outline" onClick={reset} disabled={running || !used}>
                  <RotateCcw aria-hidden="true" />
                  Reset
                </Button>
              </div>
              {big && laps.length ? (
                <p className="num text-2xl font-[680]" translate="no">
                  {laps.length}: {stopwatchText(laps[laps.length - 1].lap)}
                </p>
              ) : null}
            </div>
          )}
        </ClockFace>
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          <Kbd>Space</Kbd> starts and pauses, <Kbd>L</Kbd> takes a lap, <Kbd>R</Kbd> resets.
        </p>
        <Toggle label="Keep the screen on while it runs" checked={awake} onChange={setAwake} />
        <Say>{laps.length ? `Lap ${laps.length}: ${stopwatchText(laps[laps.length - 1].lap)}` : ''}</Say>
      </ToolPanel>

      {laps.length ? (
        <ToolPanel
          title="Laps"
          footer={
            <>
              <DownloadButton blob={csv} filename="laps.csv" label="Download CSV" size="sm" />
              <CopyButton value={text} label="Copy laps" />
            </>
          }
        >
          <div className="max-h-96 overflow-auto">
            <table className="num w-full text-sm">
              <thead className="sticky top-0 bg-card text-muted-foreground">
                <tr>
                  <th className="py-1.5 pe-3 text-start font-medium">Lap</th>
                  <th className="hidden w-1/2 sm:table-cell" />
                  <th className="py-1.5 pe-3 text-end font-medium">Lap time</th>
                  <th className="py-1.5 text-end font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {[...laps].reverse().map((l) => (
                  <tr key={l.n}>
                    <td className="py-1.5 pe-3 whitespace-nowrap">
                      {l.n}
                      {l === fastest ? <span className="text-muted-foreground"> fastest</span> : null}
                      {l === slowest ? <span className="text-muted-foreground"> slowest</span> : null}
                    </td>
                    <td className="hidden pe-4 sm:table-cell">
                      <span className="block h-2 origin-left bg-foreground transition-transform duration-300 ease-(--ease-out) rtl:origin-right" style={{ transform: `scaleX(${l.lap / longest})` }} />
                    </td>
                    <td className="py-1.5 pe-3 text-end font-[620]">{stopwatchText(l.lap)}</td>
                    <td className="py-1.5 text-end">{stopwatchText(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ToolPanel>
      ) : null}
    </div>
  )
}
