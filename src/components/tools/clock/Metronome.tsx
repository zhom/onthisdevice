import { useCallback, useEffect, useRef, useState } from 'react'
import { Minus, Play, Plus, Square } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { newAudioContext } from '../device/audio'
import type { Frame, StageHandle } from '../device/stage'
import { PITCH, Stage } from '../device/stage'
import { Dial, Kbd, Pick, Say, useHotkeys } from '../device/ui'
import { useTicker, useWakeLock } from './kit'
import { tapTempo, tempoName } from './time'

type Sound = 'click' | 'wood' | 'beep'
type Accent = 0 | 1 | 2
const MIN = 20
const MAX = 300

const SOUNDS: { value: Sound; label: string }[] = [
  { value: 'click', label: 'Click' },
  { value: 'wood', label: 'Wood block' },
  { value: 'beep', label: 'Beep' },
]
const SPLITS = [
  { value: '1', label: 'Beats only' },
  { value: '2', label: 'Eighth notes (2 per beat)' },
  { value: '3', label: 'Triplets (3 per beat)' },
  { value: '4', label: 'Sixteenth notes (4 per beat)' },
] as const
const ACCENT_NAMES = ['silent', 'normal', 'accent']

/** One click as samples, made once per sound and pitch. */
function clickBuffer(ctx: BaseAudioContext, sound: Sound, high: boolean): AudioBuffer {
  const len = Math.round(ctx.sampleRate * 0.09)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  const hz = { click: high ? 2600 : 1900, wood: high ? 1250 : 830, beep: high ? 1320 : 880 }[sound]
  for (let i = 0; i < len; i++) {
    const t = i / ctx.sampleRate
    const env = sound === 'beep' ? Math.min(1, t * 900) * Math.min(1, Math.max(0, 0.06 - t) * 200) : Math.exp(-t * (sound === 'click' ? 190 : 75))
    d[i] = (Math.sin(2 * Math.PI * hz * t) + (sound === 'wood' ? 0.45 * Math.sin(2 * Math.PI * hz * 2.71 * t) * Math.exp(-t * 90) : 0)) * env * 0.8
  }
  return buf
}

export default function Metronome() {
  const [bpm, setBpmState] = useState(100)
  const [accents, setAccents] = useState<Accent[]>([2, 1, 1, 1])
  const [split, setSplit] = useState<(typeof SPLITS)[number]['value']>('1')
  const [sound, setSound] = useState<Sound>('click')
  const [volume, setVolume] = useState(70)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tapped, setTapped] = useState(0)
  const audio = useRef<{ ctx: AudioContext; out: GainNode; clicks: Map<string, AudioBuffer> } | null>(null)
  const live = useRef({ bpm, accents, split: 1, sound })
  live.current = { bpm, accents, split: Number(split), sound }
  /** The next step to schedule: its time on the audio clock and its place in the bar. */
  const next = useRef({ time: 0, step: 0 })
  /** Beats that are scheduled or just sounded, for the drawing. */
  const beats = useRef<{ time: number; beat: number; length: number; swing: number }[]>([])
  const swing = useRef(0)
  const pending = useRef<{ src: AudioBufferSourceNode; time: number }[]>([])
  const taps = useRef<number[]>([])
  const stage = useRef<StageHandle | null>(null)

  const setBpm = (v: number) => setBpmState(Math.min(MAX, Math.max(MIN, Math.round(v))))

  /** Put every click that is due soon on the audio clock. The time between ticks of the page does not matter. */
  const schedule = () => {
    const a = audio.current
    if (!a) return
    const { ctx } = a
    const horizon = ctx.currentTime + (document.hidden ? 1.6 : 0.16)
    const now = ctx.currentTime
    // After a long stop of the page, go on from now and do not play the missed clicks at once.
    if (next.current.time < now - 0.2) next.current.time = now + 0.05
    pending.current = pending.current.filter((p) => p.time > now - 0.2)
    while (next.current.time < horizon) {
      const { bpm: b, accents: bar, split: parts, sound: s } = live.current
      const { time, step } = next.current
      const beat = Math.floor(step / parts) % bar.length
      const on = step % parts === 0
      const level = on ? bar[beat] : bar[beat] === 0 ? 0 : 0.5
      if (level > 0) {
        const high = level === 2
        const key = `${s}${high ? 1 : 0}`
        let buf = a.clicks.get(key)
        if (!buf) a.clicks.set(key, (buf = clickBuffer(ctx, s, high)))
        const src = ctx.createBufferSource()
        const g = ctx.createGain()
        src.buffer = buf
        g.gain.value = level === 2 ? 1 : level === 1 ? 0.65 : 0.25
        src.connect(g).connect(a.out)
        src.start(Math.max(time, now))
        src.onended = () => g.disconnect()
        pending.current.push({ src, time })
      }
      if (on) {
        beats.current.push({ time, beat, length: 60 / b, swing: swing.current })
        swing.current ^= 1
        if (beats.current.length > 24) beats.current.shift()
      }
      const total = bar.length * parts
      next.current = { time: time + 60 / b / parts, step: (step + 1) % total }
    }
  }
  useTicker(playing, schedule, 25)
  useWakeLock(playing)

  const start = async () => {
    try {
      if (!audio.current) {
        const ctx = newAudioContext({ latencyHint: 'interactive' })
        const out = ctx.createGain()
        out.gain.value = (volume / 100) ** 2
        out.connect(ctx.destination)
        audio.current = { ctx, out, clicks: new Map() }
      }
      await audio.current.ctx.resume()
      next.current = { time: audio.current.ctx.currentTime + 0.06, step: 0 }
      beats.current = []
      swing.current = 0
      setError(null)
      setPlaying(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The browser could not open the sound output.')
    }
  }
  const stop = () => {
    for (const p of pending.current) {
      try {
        p.src.stop()
      } catch {
        /* already over */
      }
    }
    pending.current = []
    setPlaying(false)
  }
  const toggle = () => (playing ? stop() : void start())

  const tap = (at: number) => {
    taps.current = [...taps.current.filter((t) => at - t < 12_000), at].slice(-16)
    const r = tapTempo(taps.current)
    setTapped(r?.count ?? 1)
    if (r) setBpm(r.bpm)
  }

  useHotkeys({ ' ': toggle, arrowup: () => setBpm(bpm + 1), arrowdown: () => setBpm(bpm - 1), arrowright: () => setBpm(bpm + 5), arrowleft: () => setBpm(bpm - 5), t: () => tap(performance.now()) })

  useEffect(() => {
    const a = audio.current
    if (a) a.out.gain.setTargetAtTime((volume / 100) ** 2, a.ctx.currentTime, 0.02)
  }, [volume])
  useEffect(
    () => () => {
      void audio.current?.ctx.close()
      audio.current = null
    },
    [],
  )

  const draw = useCallback(
    ({ ctx, w, h, pal, reduced }: Frame) => {
      const a = audio.current
      // What the ear hears now, not what was just scheduled.
      const t = a ? a.ctx.currentTime - (a.ctx.outputLatency || a.ctx.baseLatency || 0) : 0
      let cur = null as (typeof beats.current)[number] | null
      if (playing) for (const b of beats.current) if (b.time <= t) cur = b
      const p = cur ? Math.min(1, (t - cur.time) / cur.length) : 0
      const n = accents.length
      const pendH = h - PITCH * 5
      const cols = Math.floor(w / PITCH)
      const ox = (w - cols * PITCH + 3) / 2

      // The arm swings from one side to the other in one beat and turns on the beat.
      const side = cur ? (cur.swing ? 1 : -1) : 0
      const pos = cur && !reduced ? side * Math.cos(Math.PI * p) : 0
      const angle = pos * 0.62
      const px = Math.floor(cols / 2)
      const rows = Math.floor(pendH / PITCH)
      ctx.fillStyle = pal.ink
      const cells = new Set<string>()
      for (let r = 0; r < rows; r += 0.5) {
        const x = px + Math.round(Math.sin(angle) * r)
        const y = rows - 1 - Math.round(Math.cos(angle) * r)
        cells.add(`${x},${y}`)
        if (Math.abs(r - rows * 0.68) < 1.2) for (const dx of [-1, 1]) cells.add(`${x + dx},${y}`)
      }
      for (const c of cells) {
        const [x, y] = c.split(',').map(Number)
        if (x >= 0 && x < cols && y >= 0) ctx.fillRect(ox + x * PITCH, y * PITCH, 8, 8)
      }

      // One block per beat; the block of this beat fills and drains.
      const gap = 6
      const bw = (w - gap * (n - 1)) / n
      const top = h - PITCH * 3.4
      const bh = PITCH * 3.4
      for (let i = 0; i < n; i++) {
        const x = i * (bw + gap)
        ctx.fillStyle = pal.paper
        ctx.fillRect(x, top, bw, bh)
        const rest = accents[i] === 2 ? 0.42 : accents[i] === 1 ? 0.16 : 0
        const flash = cur?.beat === i ? (reduced ? (p < 0.5 ? 1 : 0) : (1 - p) ** 2) : 0
        const level = accents[i] === 0 ? 0 : Math.max(rest, rest + (1 - rest) * flash)
        ctx.fillStyle = pal.ink
        ctx.fillRect(x, top + bh * (1 - level), bw, bh * level)
        if (accents[i] === 0) {
          ctx.fillStyle = pal.hairline
          ctx.fillRect(x + bw / 2 - 5, top + bh / 2 - 1, 10, 2)
        }
      }
      return playing
    },
    [playing, accents],
  )

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="num text-[4rem] leading-none font-[760] sm:text-[5rem]" translate="no" data-bpm>
              {bpm}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              beats per minute, <span translate="no">{tempoName(bpm)}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="icon" aria-label="One beat slower" onClick={() => setBpm(bpm - 1)}>
              <Minus aria-hidden="true" />
            </Button>
            <Button type="button" variant="outline" size="icon" aria-label="One beat faster" onClick={() => setBpm(bpm + 1)}>
              <Plus aria-hidden="true" />
            </Button>
          </div>
        </div>
        <Dial label="Tempo" value={bpm} min={MIN} max={MAX} show={`${bpm} BPM`} onChange={setBpm} />

        <div className="relative">
          <Stage draw={draw} handle={stage} className="h-56" dir="ltr" />
          <div className="absolute inset-x-0 bottom-0 flex h-[38px] gap-[6px]" dir="ltr">
            {accents.map((a, i) => (
              <button
                key={i}
                type="button"
                className="min-w-0 flex-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                aria-label={`Beat ${i + 1}: ${ACCENT_NAMES[a]}. Press to change it.`}
                onClick={() => setAccents((all) => all.map((x, k) => (k === i ? (((x + 2) % 3) as Accent) : x)))}
              />
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Press a beat to make it an accent, a normal beat or silent.</p>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="lg" className="min-w-32" onClick={toggle}>
            {playing ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? 'Stop' : 'Start'}
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="min-w-32 touch-none"
            onPointerDown={(e) => {
              if (e.button === 0) tap(e.timeStamp)
            }}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault()
                tap(e.timeStamp)
              }
            }}
          >
            Tap the tempo
          </Button>
          <p className="text-sm text-muted-foreground">{tapped === 0 ? 'Tap four times or more.' : tapped === 1 ? 'Tap again.' : `Average of ${tapped} taps`}</p>
        </div>
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          <Kbd>Space</Kbd> starts and stops, <Kbd>T</Kbd> taps, <Kbd>↑</Kbd> and <Kbd>↓</Kbd> change the tempo by 1, <Kbd>←</Kbd> and <Kbd>→</Kbd> by 5.
        </p>
        {error ? <ErrorNote message={error} /> : null}
        <Say>{playing ? 'Playing' : ''}</Say>
      </ToolPanel>

      <ToolPanel title="Bar and sound">
        <div className="space-y-2">
          <p className="text-sm font-medium">Beats per bar</p>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={accents.length === n ? 'default' : 'outline'}
                aria-pressed={accents.length === n}
                className="num px-0"
                onClick={() => setAccents(Array.from({ length: n }, (_, i) => (accents[i] ?? 1) as Accent))}
              >
                {n}
              </Button>
            ))}
          </div>
        </div>
        <div className={cn('grid gap-5 sm:grid-cols-3')}>
          <Pick label="Between the beats" value={split} options={SPLITS} onChange={setSplit} />
          <Pick label="Sound" value={sound} options={SOUNDS} onChange={setSound} />
          <Dial label="Volume" value={volume} min={0} max={100} show={`${volume}%`} onChange={setVolume} />
        </div>
      </ToolPanel>
    </div>
  )
}
