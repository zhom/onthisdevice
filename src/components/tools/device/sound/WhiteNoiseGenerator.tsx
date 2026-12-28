import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Play, Square } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { downloadBlob, nextFrame } from '@/lib/utils'
import { useTicker } from '../../clock/kit'
import { countdownText } from '../../clock/time'
import { SegmentedField } from '../../generators/GenUi'
import { glide, newAudioContext } from '../audio'
import type { Frame } from '../stage'
import { PITCH, Stage, approach, pixel } from '../stage'
import { Dial, Kbd, More, Pick, Say, useHotkeys } from '../ui'
import type { NoiseColor } from './signal'
import { renderNoise, wavFile } from './signal'

const COLORS: { value: NoiseColor; label: string; hint: string }[] = [
  { value: 'white', label: 'White', hint: 'All frequencies at the same level, like an old TV without a signal. Bright and hissing.' },
  { value: 'pink', label: 'Pink', hint: 'Less treble, like steady rain. Each octave has the same energy.' },
  { value: 'brown', label: 'Brown', hint: 'Mostly bass, like a distant waterfall or the inside of a plane.' },
]
const TIMES = [
  { value: '0', label: 'No, play until I stop it' },
  { value: '15', label: 'After 15 minutes' },
  { value: '30', label: 'After 30 minutes' },
  { value: '60', label: 'After 1 hour' },
  { value: '120', label: 'After 2 hours' },
  { value: '480', label: 'After 8 hours' },
] as const
const LOOP_SECONDS = 24
const FADE_SECONDS = 20
const FULL = 20000

export default function WhiteNoiseGenerator() {
  const [color, setColor] = useState<NoiseColor>('brown')
  const [volume, setVolume] = useState(35)
  const [soft, setSoft] = useState(100)
  const [playing, setPlaying] = useState(false)
  const [stopAfter, setStopAfter] = useState<(typeof TIMES)[number]['value']>('0')
  const [endAt, setEndAt] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [, setTick] = useState(0)
  const graph = useRef<{ ctx: AudioContext; filter: BiquadFilterNode; gain: GainNode; tap: AnalyserNode; src: AudioBufferSourceNode | null; fade: GainNode | null } | null>(null)
  const buffers = useRef(new Map<NoiseColor, AudioBuffer>())
  const bins = useRef(new Uint8Array(0))
  const levels = useRef(new Float32Array(0))
  const fading = useRef(false)

  const cutoff = 200 * (FULL / 200) ** (soft / 100)

  const noise = (ctx: AudioContext, c: NoiseColor) => {
    let b = buffers.current.get(c)
    if (!b) {
      const n = Math.round(ctx.sampleRate * LOOP_SECONDS)
      b = ctx.createBuffer(2, n, ctx.sampleRate)
      // Two unrelated channels make the noise wide.
      b.copyToChannel(renderNoise(c, n) as Float32Array<ArrayBuffer>, 0)
      b.copyToChannel(renderNoise(c, n) as Float32Array<ArrayBuffer>, 1)
      buffers.current.set(c, b)
    }
    return b
  }

  /** Start one color and fade the last one out under it. */
  const run = (c: NoiseColor) => {
    const g = graph.current
    if (!g) return
    const t = g.ctx.currentTime
    const src = g.ctx.createBufferSource()
    const fade = g.ctx.createGain()
    src.buffer = noise(g.ctx, c)
    src.loop = true
    fade.gain.setValueAtTime(0, t)
    fade.gain.linearRampToValueAtTime(1, t + 0.6)
    src.connect(fade).connect(g.filter)
    src.start(t, Math.random() * LOOP_SECONDS)
    if (g.src && g.fade) {
      glide(g.fade.gain, 0, g.ctx, 0.6)
      g.src.stop(t + 0.7)
    }
    g.src = src
    g.fade = fade
  }

  const start = async () => {
    try {
      if (!graph.current) {
        const ctx = newAudioContext({ latencyHint: 'playback' })
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.Q.value = 0.5
        const gain = ctx.createGain()
        const tap = ctx.createAnalyser()
        tap.fftSize = 2048
        tap.smoothingTimeConstant = 0.75
        filter.connect(gain).connect(ctx.destination)
        filter.connect(tap)
        graph.current = { ctx, filter, gain, tap, src: null, fade: null }
      }
      const g = graph.current
      setBusy(true)
      await nextFrame()
      await g.ctx.resume()
      g.filter.frequency.value = Math.min(cutoff, g.ctx.sampleRate / 2)
      g.gain.gain.cancelScheduledValues(0)
      g.gain.gain.value = (volume / 100) ** 2 * 2
      run(color)
      fading.current = false
      setEndAt(stopAfter === '0' ? null : Date.now() + Number(stopAfter) * 60_000)
      setError(null)
      setPlaying(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The browser could not open the sound output.')
    } finally {
      setBusy(false)
    }
  }
  const stop = () => {
    const g = graph.current
    if (g?.src && g.fade) {
      glide(g.fade.gain, 0, g.ctx, 0.25)
      g.src.stop(g.ctx.currentTime + 0.3)
      g.src = null
      g.fade = null
    }
    setPlaying(false)
    setEndAt(null)
  }
  const toggle = () => (playing ? stop() : void start())
  useHotkeys({ ' ': toggle })

  useTicker(
    playing && endAt !== null,
    () => {
      const left = endAt! - Date.now()
      const g = graph.current
      if (left <= FADE_SECONDS * 1000 && !fading.current && g) {
        fading.current = true
        glide(g.gain.gain, 0, g.ctx, Math.max(0.1, left / 1000))
      }
      if (left <= 0) stop()
      setTick((n) => n + 1)
    },
    500,
  )

  useEffect(() => {
    const g = graph.current
    if (g?.src && !fading.current) glide(g.gain.gain, (volume / 100) ** 2 * 2, g.ctx, 0.05)
  }, [volume])
  useEffect(() => {
    const g = graph.current
    if (g) g.filter.frequency.setTargetAtTime(Math.min(cutoff, g.ctx.sampleRate / 2), g.ctx.currentTime, 0.05)
  }, [cutoff])
  useEffect(
    () => () => {
      void graph.current?.ctx.close()
      graph.current = null
    },
    [],
  )

  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const cols = Math.floor((w + 3) / PITCH)
      const rows = Math.floor((h + 3) / PITCH)
      const size = (w - (cols - 1) * 3) / cols
      if (levels.current.length !== cols) levels.current = new Float32Array(cols)
      const g = graph.current
      if (g && playing) {
        if (bins.current.length !== g.tap.frequencyBinCount) bins.current = new Uint8Array(g.tap.frequencyBinCount)
        g.tap.getByteFrequencyData(bins.current as Uint8Array<ArrayBuffer>)
      }
      let moving = playing
      for (let c = 0; c < cols; c++) {
        let to = 0
        if (g && playing) {
          // Columns go up in equal steps of pitch, from 30 Hz to 18 kHz.
          const per = g.ctx.sampleRate / 2 / bins.current.length
          const a = (30 * 600 ** (c / cols)) / per
          const b = Math.max(a + 1, (30 * 600 ** ((c + 1) / cols)) / per)
          let s = 0
          let n = 0
          for (let i = Math.floor(a); i < Math.min(b, bins.current.length); i++) {
            s += bins.current[i]
            n++
          }
          to = Math.max(0, Math.min(1, (n ? s / n / 255 : 0) * 1.15 - 0.08))
        }
        const v = reduced && playing ? (levels.current[c] ? levels.current[c] : to) : approach(levels.current[c], to, dt, playing ? 60 : 160)
        levels.current[c] = v
        if (v > 0) moving = true
        for (let r = 0; r < rows; r++) {
          const x = c * (size + 3)
          const y = (rows - 1 - r) * PITCH
          ctx.fillStyle = pal.paper
          ctx.fillRect(x, y, size, 8)
          ctx.fillStyle = pal.ink
          pixel(ctx, x, y, Math.min(size, 8), Math.min(1, v * rows - r))
        }
      }
      return moving
    },
    [playing],
  )

  const pick = (c: NoiseColor) => {
    setColor(c)
    if (graph.current?.src) run(c)
  }

  return (
    <div className="space-y-4">
      <ToolPanel>
        <Stage draw={draw} className="h-44" label="Loudness of the noise from low to high frequencies" dir="ltr" />
        <SegmentedField label="Color of the noise" value={color} options={COLORS} onChange={pick} hint={COLORS.find((c) => c.value === color)?.hint} />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="button" size="lg" className="min-w-32" onClick={toggle} disabled={busy}>
            {playing ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? 'Stop' : 'Play'}
          </Button>
          {endAt !== null && playing ? (
            <p className="num text-sm text-muted-foreground">Stops in {countdownText(endAt - Date.now())}</p>
          ) : (
            <p className="hidden text-sm text-muted-foreground pointer-fine:block">
              <Kbd>Space</Kbd> plays and stops.
            </p>
          )}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Dial label="Volume" value={volume} min={0} max={100} show={`${volume}%`} onChange={setVolume} />
          <Dial label="Treble" value={soft} min={0} max={100} show={soft === 100 ? 'Full' : `${soft}%`} onChange={setSoft} />
          <Pick
            label="Stop by itself"
            value={stopAfter}
            options={TIMES}
            onChange={(v) => {
              setStopAfter(v)
              fading.current = false
              if (playing) {
                setEndAt(v === '0' ? null : Date.now() + Number(v) * 60_000)
                const g = graph.current
                if (g) glide(g.gain.gain, (volume / 100) ** 2 * 2, g.ctx, 0.2)
              }
            }}
          />
        </div>
        <More label="Save as a file">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                await nextFrame()
                await nextFrame()
                const n = 44100 * 60
                const left = renderNoise(color, n)
                await nextFrame()
                const right = renderNoise(color, n)
                await nextFrame()
                downloadBlob(new Blob([wavFile([left, right], 44100)], { type: 'audio/wav' }), `${color}-noise.wav`)
                setBusy(false)
              }}
            >
              <Download aria-hidden="true" />
              Download WAV
            </Button>
            <p className="text-sm text-muted-foreground">One minute in stereo, about 10 MB. It repeats without a gap when your player loops it. The Treble setting does not change the file.</p>
          </div>
        </More>
        {error ? <ErrorNote message={error} /> : null}
        <Say>{playing ? 'Playing' : ''}</Say>
      </ToolPanel>
    </div>
  )
}
