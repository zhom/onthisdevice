import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Download, Play, Square, TriangleAlert } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, formatNumber } from '@/lib/utils'
import { SegmentedField } from '../../generators/GenUi'
import { glide, newAudioContext } from '../audio'
import type { Frame } from '../stage'
import { Stage } from '../stage'
import { Dial, Kbd, More, NumberField, Say, useHotkeys } from '../ui'
import type { Wave } from './signal'
import { midiHz, nearestNote, noteName, parseNote, renderTone, waveAt, wavFile } from './signal'

const LOW = 1
const HIGH = 22000
const WAVES: { value: Wave; label: string }[] = [
  { value: 'sine', label: 'Sine' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'square', label: 'Square' },
  { value: 'sawtooth', label: 'Sawtooth' },
]
const PRESETS = [50, 60, 100, 440, 528, 1000, 8000, 12000, 15000, 17400]
const STEPS = 2000
const toSlider = (hz: number) => Math.round((Math.log(hz / 20) / Math.log(20000 / 20)) * STEPS)
const toHz = (s: number) => {
  const hz = 20 * 1000 ** (s / STEPS)
  return hz < 100 ? Math.round(hz * 10) / 10 : Math.round(hz)
}

export default function ToneGenerator() {
  const [hz, setHzState] = useState(440)
  const [text, setText] = useState('440')
  const [wave, setWave] = useState<Wave>('sine')
  const [volume, setVolume] = useState(20)
  const [pan, setPan] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [seconds, setSeconds] = useState(5)
  const [error, setError] = useState<string | null>(null)
  const id = useId()
  const graph = useRef<{ ctx: AudioContext; osc: OscillatorNode | null; gain: GainNode; pan: StereoPannerNode } | null>(null)
  const shown = useRef({ hz: 440, amp: 0, phase: 0 })

  const setHz = useCallback((v: number, keepText = false) => {
    const next = Math.min(HIGH, Math.max(LOW, v))
    setHzState(next)
    if (!keepText) setText(String(Math.round(next * 100) / 100))
    const g = graph.current
    if (g?.osc) g.osc.frequency.setTargetAtTime(next, g.ctx.currentTime, 0.012)
  }, [])

  const start = async () => {
    try {
      if (!graph.current) {
        const ctx = newAudioContext()
        const gain = ctx.createGain()
        gain.gain.value = 0
        const p = ctx.createStereoPanner()
        gain.connect(p).connect(ctx.destination)
        graph.current = { ctx, osc: null, gain, pan: p }
      }
      const g = graph.current
      await g.ctx.resume()
      if (g.osc) return
      const osc = g.ctx.createOscillator()
      osc.type = wave
      osc.frequency.value = hz
      osc.connect(g.gain)
      osc.start()
      g.osc = osc
      g.pan.pan.value = pan / 100
      glide(g.gain.gain, (volume / 100) ** 2, g.ctx, 0.03)
      setError(null)
      setPlaying(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The browser could not open the sound output.')
    }
  }
  const stop = () => {
    const g = graph.current
    if (g?.osc) {
      glide(g.gain.gain, 0, g.ctx, 0.04)
      g.osc.stop(g.ctx.currentTime + 0.06)
      g.osc = null
    }
    setPlaying(false)
  }
  const toggle = () => (playing ? stop() : void start())
  const note = useMemo(() => nearestNote(hz), [hz])
  const semitone = (by: number) => setHz(midiHz(note.midi + (Math.abs(note.cents) < 1 ? by : by > 0 && note.cents < 0 ? 0 : by < 0 && note.cents > 0 ? 0 : by)))
  useHotkeys({ ' ': toggle, arrowup: () => semitone(1), arrowdown: () => semitone(-1), arrowright: () => setHz(Math.round(hz) + 1), arrowleft: () => setHz(Math.round(hz) - 1) })

  useEffect(() => {
    if (graph.current?.osc) graph.current.osc.type = wave
  }, [wave])
  useEffect(() => {
    const g = graph.current
    if (g?.osc) glide(g.gain.gain, (volume / 100) ** 2, g.ctx)
  }, [volume])
  useEffect(() => {
    const g = graph.current
    if (g) g.pan.pan.setTargetAtTime(pan / 100, g.ctx.currentTime, 0.02)
  }, [pan])
  useEffect(
    () => () => {
      void graph.current?.ctx.close()
      graph.current = null
    },
    [],
  )

  // The drawing shows 10 ms of the wave, so a higher tone has more hills. It scrolls while the tone plays.
  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const s = shown.current
      const k = reduced ? 1 : 1 - Math.exp(-dt / 70)
      s.hz *= (hz / s.hz) ** k
      const amp = playing ? 0.25 + 0.75 * Math.sqrt(volume / 100) : 0.2
      s.amp += (amp - s.amp) * k
      if (playing && !reduced) s.phase = (s.phase + dt * 0.0006) % 1
      const cols = Math.floor((w + 3) / 7)
      const mid = h / 2
      ctx.fillStyle = pal.ink
      // Above this many hills the pixels can no longer show them, so the drawing stops at that density.
      const turns = Math.min(s.hz * 0.01, cols / 6)
      for (let c = 0; c < cols; c++) {
        const v = waveAt(wave, (c / cols) * turns + s.phase)
        const y = mid - v * s.amp * (mid - 6)
        const tall = Math.max(5, Math.abs(y - mid))
        ctx.fillStyle = pal.paper
        ctx.fillRect(c * 7, 0, 5, h)
        ctx.fillStyle = pal.ink
        ctx.fillRect(c * 7, Math.min(y, mid) - (tall === 5 ? 2.5 : 0), 5, tall)
      }
      return playing || Math.abs(s.hz - hz) > hz * 0.002 || Math.abs(s.amp - amp) > 0.004
    },
    [hz, wave, volume, playing],
  )

  const type = (value: string) => {
    setText(value)
    const midi = parseNote(value)
    const n = Number(value.replace(',', '.'))
    if (midi !== null) setHz(midiHz(midi), true)
    else if (value.trim() && Number.isFinite(n) && n >= LOW && n <= HIGH) setHz(n, true)
  }
  const invalid = parseNote(text) === null && !(Number(text.replace(',', '.')) >= LOW && Number(text.replace(',', '.')) <= HIGH)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <p className="flex items-start gap-2 text-sm text-pretty">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Start with a low volume. A steady tone can harm your hearing, and very high or low tones are louder than they seem.</span>
        </p>
        <Stage draw={draw} className="h-32" />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="num text-[2.75rem] leading-none font-[760] sm:text-[4rem]" translate="no" data-hz>
              {formatNumber(hz, 2)} Hz
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Nearest note:{' '}
              <span className="num text-foreground" translate="no">
                {note.name}
                {note.octave}, {note.cents >= 0.5 ? '+' : ''}
                {formatNumber(Math.round(note.cents) || 0, 0)} cents
              </span>
            </p>
          </div>
          <Button type="button" size="lg" className="min-w-32" onClick={toggle}>
            {playing ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? 'Stop' : 'Play'}
          </Button>
        </div>
        <Dial label="Frequency" value={Math.min(STEPS, Math.max(0, toSlider(hz)))} min={0} max={STEPS} show="20 to 20,000 Hz" onChange={(v) => setHz(toHz(v))} />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={id}>Frequency in Hz, or a note</Label>
            <Input id={id} value={text} onChange={(e) => type(e.target.value)} onBlur={() => setText(String(Math.round(hz * 100) / 100))} aria-invalid={invalid} autoComplete="off" spellCheck={false} placeholder="440 or A4" />
            {invalid ? <p className="text-sm text-muted-foreground">Write 1 to 22,000, or a note such as A4 or C#3.</p> : null}
          </div>
          <SegmentedField label="Wave" value={wave} options={WAVES} onChange={setWave} />
          <Dial label="Volume" value={volume} min={0} max={100} show={`${volume}%`} onChange={setVolume} />
          <Dial label="Balance" value={pan} min={-100} max={100} step={5} show={pan === 0 ? 'Center' : pan < 0 ? `${-pan}% left` : `${pan}% right`} onChange={setPan} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button key={p} type="button" size="sm" variant={hz === p ? 'default' : 'outline'} aria-pressed={hz === p} onClick={() => setHz(p)}>
              {formatNumber(p, 0)} Hz
            </Button>
          ))}
        </div>
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          <Kbd>Space</Kbd> plays and stops. <Kbd>←</Kbd> and <Kbd>→</Kbd> move by 1 Hz, <Kbd>↑</Kbd> and <Kbd>↓</Kbd> to the next note.
        </p>
        <More label="Save the tone as a file">
          <div className="flex flex-wrap items-end gap-4">
            <NumberField label="Length" unit="s" value={seconds} min={0.1} max={600} step={0.1} onChange={setSeconds} className="w-36" />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const data = renderTone(wave, hz, seconds, 48000)
                downloadBlob(new Blob([wavFile([data], 48000)], { type: 'audio/wav' }), `tone-${Math.round(hz)}hz-${wave}.wav`)
              }}
            >
              <Download aria-hidden="true" />
              Download WAV
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">Mono, 48 kHz, 16 bit, at 80% of full level.</p>
        </More>
        {error ? <ErrorNote message={error} /> : null}
        <Say>{playing ? `Playing ${noteName(note.midi)}` : ''}</Say>
      </ToolPanel>
    </div>
  )
}
