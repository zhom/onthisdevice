import { useCallback, useEffect, useRef, useState } from 'react'
import { Square, TriangleAlert, Volume2 } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn, formatNumber } from '@/lib/utils'
import { glide, newAudioContext } from './audio'
import type { Frame } from './stage'
import { PITCH, Stage, pixel } from './stage'
import { Dial, Say } from './ui'

type Mode = 'left' | 'right' | 'both' | 'invert' | 'sweep'

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'left', label: 'Left', hint: 'You hear notes from the left speaker only.' },
  { id: 'right', label: 'Right', hint: 'You hear notes from the right speaker only.' },
  { id: 'both', label: 'Both', hint: 'The sound comes from the middle, between the speakers.' },
  { id: 'invert', label: 'Phase', hint: 'The right speaker plays the same noise upside down. It sounds wide and thin. If it sounds full and centered, the wires of one speaker are swapped.' },
  { id: 'sweep', label: 'Sweep', hint: 'One tone rises from 20 Hz to 20,000 Hz. Rattles and gaps in this sweep are faults of the speaker.' },
]

const SWEEP_SECONDS = 20
const SWEEP_LOW = 20
const SWEEP_HIGH = 20000

interface Graph {
  ctx: AudioContext
  master: GainNode
  taps: [AnalyserNode, AnalyserNode]
  sources: AudioScheduledSourceNode[]
}

export default function SpeakerTest() {
  const [mode, setMode] = useState<Mode | null>(null)
  const [volume, setVolume] = useState(25)
  const [hz, setHz] = useState(SWEEP_LOW)
  const [channels, setChannels] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const graph = useRef<Graph | null>(null)
  const sweepStart = useRef(0)
  const energy = useRef<[number, number]>([0, 0])
  const buffer = useRef(new Float32Array(1024))

  const silence = useCallback(() => {
    const g = graph.current
    if (!g) return
    glide(g.master.gain, 0, g.ctx, 0.04)
    for (const s of g.sources) s.stop(g.ctx.currentTime + 0.06)
    g.sources = []
  }, [])

  const stop = useCallback(() => {
    silence()
    setMode(null)
  }, [silence])

  useEffect(
    () => () => {
      void graph.current?.ctx.close()
      graph.current = null
    },
    [],
  )

  const ensure = (): Graph => {
    if (graph.current) return graph.current
    const ctx = newAudioContext()
    const master = ctx.createGain()
    master.gain.value = 0
    const split = ctx.createChannelSplitter(2)
    const taps: [AnalyserNode, AnalyserNode] = [ctx.createAnalyser(), ctx.createAnalyser()]
    master.connect(ctx.destination)
    master.connect(split)
    taps.forEach((t, i) => {
      t.fftSize = 1024
      split.connect(t, i)
    })
    graph.current = { ctx, master, taps, sources: [] }
    setChannels(ctx.destination.maxChannelCount)
    return graph.current
  }

  const play = async (next: Mode) => {
    try {
      const g = ensure()
      await g.ctx.resume()
      silence()
      const { ctx } = g
      const t0 = ctx.currentTime + 0.08
      const merge = ctx.createChannelMerger(2)
      merge.connect(g.master)
      if (next === 'sweep') {
        const osc = ctx.createOscillator()
        osc.frequency.setValueAtTime(SWEEP_LOW, t0)
        osc.frequency.exponentialRampToValueAtTime(SWEEP_HIGH, t0 + SWEEP_SECONDS)
        osc.connect(merge, 0, 0)
        osc.connect(merge, 0, 1)
        osc.start(t0)
        osc.stop(t0 + SWEEP_SECONDS)
        osc.onended = () => setMode((m) => (m === 'sweep' && graph.current?.sources[0] === osc ? null : m))
        g.sources = [osc]
        sweepStart.current = t0
      } else {
        // Two seconds of audio, looped: three notes for one side, soft noise for both.
        const len = ctx.sampleRate * 2
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const data = buf.getChannelData(0)
        if (next === 'left' || next === 'right') {
          const base = next === 'left' ? 440 : 587.33
          for (let i = 0; i < len; i++) {
            const t = i / ctx.sampleRate
            const n = Math.floor(t / 0.35)
            const u = t - n * 0.35
            data[i] = n < 3 ? Math.sin(2 * Math.PI * base * (1 + n * 0.25) * u) * Math.min(1, u * 120) * Math.exp(-u * 7) * 0.9 : 0
          }
        } else {
          let b0 = 0
          let b1 = 0
          let b2 = 0
          for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1
            b0 = 0.99765 * b0 + white * 0.099046
            b1 = 0.963 * b1 + white * 0.2965164
            b2 = 0.57 * b2 + white * 1.0526913
            const edge = Math.min(1, i / 4000, (len - i) / 4000)
            data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16 * edge
          }
        }
        const src = ctx.createBufferSource()
        src.buffer = buf
        src.loop = true
        if (next !== 'right') src.connect(merge, 0, 0)
        if (next === 'invert') {
          const flip = ctx.createGain()
          flip.gain.value = -1
          src.connect(flip).connect(merge, 0, 1)
        } else if (next !== 'left') src.connect(merge, 0, 1)
        src.start(t0)
        g.sources = [src]
      }
      g.master.gain.cancelScheduledValues(ctx.currentTime)
      g.master.gain.setValueAtTime(0, ctx.currentTime + 0.07)
      g.master.gain.linearRampToValueAtTime((volume / 100) ** 2, ctx.currentTime + 0.12)
      setMode(next)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The browser could not open the sound output.')
    }
  }

  // The frequency readout of the sweep.
  useEffect(() => {
    if (mode !== 'sweep') return
    let raf = 0
    const tick = () => {
      const g = graph.current
      if (g) setHz(SWEEP_LOW * (SWEEP_HIGH / SWEEP_LOW) ** Math.min(1, Math.max(0, (g.ctx.currentTime - sweepStart.current) / SWEEP_SECONDS)))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const g = graph.current
      const cols = Math.floor((w + 3) / PITCH)
      const rows = Math.floor((h + 3) / PITCH)
      const ox = (w - cols * PITCH + 3) / 2
      const cy = (rows - 1) / 2
      let live = mode !== null
      const loud = Math.max(0.02, (volume / 100) ** 2)
      for (const side of [0, 1] as const) {
        let rms = 0
        if (g && mode) {
          g.taps[side].getFloatTimeDomainData(buffer.current)
          for (const v of buffer.current) rms += v * v
          rms = Math.sqrt(rms / buffer.current.length) / loud
        }
        const e = energy.current
        const target = Math.min(1, rms * 1.7)
        e[side] = target > e[side] ? target : e[side] + (target - e[side]) * (1 - Math.exp(-dt / 160))
        if (e[side] > 0.01) live = true
        const cx = side === 0 ? Math.floor(cols * 0.25) : cols - 1 - Math.floor(cols * 0.25)
        const reach = Math.min(cols * 0.25, rows / 2)
        for (let r = 0; r < rows; r++) {
          for (let c = side === 0 ? 0 : Math.ceil(cols / 2); c < (side === 0 ? Math.floor(cols / 2) : cols); c++) {
            const d = Math.hypot(c - cx, r - cy)
            const cone = d < 2.2 ? 1 : 0
            const wave = d <= reach ? Math.max(0, Math.min(1, (reduced ? (e[side] > 0.05 ? reach : 0) : e[side] * reach * 1.15) - d + 0.6)) * (1 - (d / (reach + 1)) * 0.55) : 0
            ctx.fillStyle = pal.fill
            ctx.fillRect(ox + c * PITCH, r * PITCH, 8, 8)
            ctx.fillStyle = pal.ink
            pixel(ctx, ox + c * PITCH, r * PITCH, 8, Math.max(cone, wave))
          }
        }
      }
      return live
    },
    [mode, volume],
  )

  const current = MODES.find((m) => m.id === mode)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <p className="flex items-start gap-2 text-sm text-pretty">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Turn your device volume down before the first sound, most of all with headphones. Then raise it step by step.</span>
        </p>
        <div className="rounded-lg bg-background p-3" dir="ltr">
          <Stage draw={draw} className="h-44" />
          <div className="mt-2 grid grid-cols-2 text-center text-sm font-[600]">
            <span>Left</span>
            <span>Right</span>
          </div>
        </div>
        <div className="grid grid-cols-6 gap-2" dir="ltr">
          {MODES.map((m) => (
            <Button
              key={m.id}
              type="button"
              variant={mode === m.id ? 'default' : 'outline'}
              aria-pressed={mode === m.id}
              className={cn('h-12 min-w-0 px-2', m.id === 'invert' || m.id === 'sweep' ? 'col-span-3' : 'col-span-2')}
              onClick={() => (mode === m.id ? stop() : void play(m.id))}
            >
              {mode === m.id ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
              <span className="truncate">{m.label}</span>
            </Button>
          ))}
        </div>
        <p className="min-h-10 text-sm text-pretty text-muted-foreground" role="status">
          {current ? current.hint : 'Press a button. Press it again to stop.'}
        </p>
        {mode === 'sweep' ? (
          <p className="num text-[2rem] leading-none font-[740]" translate="no" data-hz>
            {formatNumber(hz, 0)} Hz
          </p>
        ) : null}
        <Dial
          label="Volume of the test"
          value={volume}
          min={1}
          max={100}
          show={`${volume}%`}
          onChange={(v) => {
            setVolume(v)
            const g = graph.current
            if (g && mode) glide(g.master.gain, (v / 100) ** 2, g.ctx)
          }}
        />
        {channels !== null && channels < 2 ? <p className="text-sm text-muted-foreground">The browser reports a mono output, so left and right come from the same speaker.</p> : null}
        {error ? <ErrorNote message={error} /> : null}
        <Say>{current ? `${current.label} is playing` : 'Stopped'}</Say>
      </ToolPanel>
    </div>
  )
}
