import { useCallback, useEffect, useRef, useState } from 'react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { formatNumber } from '@/lib/utils'
import type { RefreshReading } from './measure'
import { readRefresh } from './measure'
import type { Frame } from './stage'
import { PITCH, Stage } from './stage'
import { Readouts, Say, Toggle } from './ui'

const WINDOW_MS = 2000
const BARS = 90

export default function RefreshRateTest() {
  const [reading, setReading] = useState<RefreshReading | null>(null)
  const [high, setHigh] = useState(0)
  const [totalMissed, setTotalMissed] = useState(0)
  const [compare, setCompare] = useState(true)
  const stamps = useRef<number[]>([])
  const gaps = useRef<number[]>([])
  const frameMs = useRef(16.67)
  const count = useRef(0)

  // The measurement has its own loop: nothing is drawn in it, so drawing cannot slow it down.
  useEffect(() => {
    let raf = 0
    let lastRead = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const s = stamps.current
      const prev = s[s.length - 1]
      // A gap of a quarter second is a hidden tab or a sleeping laptop, not a frame.
      if (prev !== undefined && now - prev > 250) s.length = 0
      else if (prev !== undefined) {
        const gap = now - prev
        gaps.current.push(gap)
        if (gaps.current.length > BARS) gaps.current.shift()
        const late = Math.round(gap / frameMs.current) - 1
        if (late > 0 && s.length > 60) setTotalMissed((m) => m + late)
      }
      if (now !== prev) s.push(now)
      count.current++
      while (s.length && s[0] < now - WINDOW_MS) s.shift()
      if (now - lastRead > 250) {
        lastRead = now
        const r = readRefresh(s)
        if (r) {
          frameMs.current = r.frame
          setReading(r)
          if (now - s[0] > WINDOW_MS * 0.8) setHigh((h) => Math.max(h, r.hz))
        }
      }
    }
    const start = () => {
      stamps.current = []
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(tick)
    }
    start()
    document.addEventListener('visibilitychange', start)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', start)
    }
  }, [])

  const drawBars = useCallback(({ ctx, w, h, pal }: Frame) => {
    const list = gaps.current
    const step = w / BARS
    const base = frameMs.current
    // One refresh is a third of the height, so a missed one is twice as tall.
    for (let i = 0; i < list.length; i++) {
      const tall = Math.min(h, (list[i] / base) * (h / 3))
      ctx.fillStyle = list[i] > base * 1.5 ? pal.ink : pal.grey
      ctx.fillRect((BARS - list.length + i) * step, h - tall, Math.max(1, step - 2), tall)
    }
    return true
  }, [])

  const drawLanes = useCallback(({ ctx, w, h, now, pal, reduced }: Frame) => {
    if (reduced) return false
    const hz = 1000 / frameMs.current
    const lanes = [hz, 60, 30].filter((r, i) => i === 0 || r < hz * 0.9)
    const laneH = h / lanes.length
    ctx.font = `600 12px ${pal.font}`
    ctx.textBaseline = 'middle'
    const labelW = 64
    const track = w - labelW
    lanes.forEach((rate, i) => {
      // Each lane shows the same motion, sampled at its own rate.
      const t = i === 0 ? now : Math.floor(now / (1000 / rate)) * (1000 / rate)
      const speed = 0.42
      const x = ((t * speed) % (track + 80)) - 60
      const y = i * laneH + laneH / 2
      ctx.fillStyle = pal.grey
      ctx.fillText(`${Math.round(rate)} Hz`, 0, y)
      ctx.save()
      ctx.beginPath()
      ctx.rect(labelW, i * laneH, track, laneH)
      ctx.clip()
      ctx.fillStyle = pal.ink
      for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) if ((c + r) % 2 === 0 || c === 3) ctx.fillRect(labelW + x + c * PITCH, y - PITCH + r * PITCH + 1.5, 8, 8)
      ctx.restore()
    })
    return true
  }, [])

  const shown = reading ? (reading.nominal ?? Math.round(reading.hz)) : null

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div>
          <p className="text-[0.875rem] font-[560] text-muted-foreground">Refresh rate</p>
          <p className="num text-[3.5rem] leading-none font-[760] sm:text-[5rem]" translate="no" data-hz={reading ? reading.hz.toFixed(2) : ''}>
            {shown ? `${shown} Hz` : '…'}
          </p>
        </div>
        <Stage draw={drawBars} className="h-24" label="Time of each of the last 90 frames. A tall bar is a missed refresh." />
        <p className="text-[0.8125rem] text-muted-foreground">Each bar is one frame. A tall bar is a refresh that the browser missed.</p>
        <Readouts
          items={[
            { label: 'Measured', value: reading ? `${reading.hz.toFixed(2)} Hz` : '…', hint: 'Average of the last 2 seconds' },
            { label: 'Time per frame', value: reading ? `${reading.frame.toFixed(2)} ms` : '…' },
            { label: 'Highest', value: high ? `${formatNumber(high, 1)} Hz` : '…' },
            { label: 'Missed refreshes', value: totalMissed, hint: 'Since you opened the page' },
          ]}
        />
        <Say>{shown ? `${shown} Hz` : ''}</Say>
      </ToolPanel>
      <ToolPanel>
        <Toggle label="Compare motion" hint="The same shape moves at the rate of your display and at lower rates. Follow it with your eyes: the lower rates look blurred or doubled." checked={compare} onChange={setCompare} />
        {compare ? <Stage draw={drawLanes} className="h-28" dir="ltr" /> : null}
      </ToolPanel>
    </div>
  )
}
