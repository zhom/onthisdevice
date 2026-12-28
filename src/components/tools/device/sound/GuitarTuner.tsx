import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, Square, Volume2 } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { describeCaptureError } from '../../media/_gif-audio-capture'
import { newAudioContext } from '../audio'
import { median } from '../measure'
import type { Frame } from '../stage'
import { PITCH, Stage, approach, pixel } from '../stage'
import { NumberField, Pick, Say, Toggle } from '../ui'
import type { Tuning } from './signal'
import { TUNINGS, detectPitch, midiHz, nearestNote, nearestString, noteName } from './signal'

const WINDOW = 4096
/** Within this many cents a string is in tune: most people hear no difference. */
const GOOD = 5

interface Reading {
  hz: number
  /** Distance to the target note. */
  cents: number
  midi: number
  string: number | null
}

export default function GuitarTuner() {
  const [tuningId, setTuningId] = useState('standard')
  const [a4, setA4] = useState(440)
  const [auto, setAuto] = useState(true)
  const [chosen, setChosen] = useState(0)
  const [listening, setListening] = useState(false)
  const [reading, setReading] = useState<Reading | null>(null)
  const [tuned, setTuned] = useState<ReadonlySet<number>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [sounding, setSounding] = useState<number | null>(null)
  const audio = useRef<{ ctx: AudioContext; stream: MediaStream; raf: number } | null>(null)
  const tone = useRef<AudioContext | null>(null)
  const toneTimer = useRef(0)
  const needle = useRef({ at: 0, level: 0 })
  const goodSince = useRef(0)
  const tuning: Tuning = TUNINGS.find((t) => t.id === tuningId) ?? TUNINGS[0]
  const live = useRef({ tuning, a4, auto, chosen })
  live.current = { tuning, a4, auto, chosen }

  const stop = useCallback(() => {
    const a = audio.current
    if (a) {
      cancelAnimationFrame(a.raf)
      a.stream.getTracks().forEach((t) => t.stop())
      void a.ctx.close()
    }
    audio.current = null
    setListening(false)
    setReading(null)
  }, [])
  useEffect(
    () => () => {
      stop()
      window.clearTimeout(toneTimer.current)
      void tone.current?.close()
      tone.current = null
    },
    [stop],
  )

  const start = async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser cannot open the microphone. Use a current browser over HTTPS.')
      return
    }
    try {
      // The filters for speech would cut the long notes of a string.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      const ctx = newAudioContext()
      await ctx.resume()
      const tap = ctx.createAnalyser()
      tap.fftSize = WINDOW
      ctx.createMediaStreamSource(stream).connect(tap)
      const buf = new Float32Array(WINDOW)
      const recent: number[] = []
      let lastRun = 0
      let lastHeard = 0
      const tick = (now: number) => {
        if (!audio.current) return
        audio.current.raf = requestAnimationFrame(tick)
        if (now - lastRun < 45) return
        lastRun = now
        tap.getFloatTimeDomainData(buf)
        // Every second sample is enough for these notes and takes a quarter of the time.
        const x = new Float32Array(WINDOW / 2)
        for (let i = 0; i < x.length; i++) x[i] = (buf[2 * i] + buf[2 * i + 1]) / 2
        const p = detectPitch(x, ctx.sampleRate / 2)
        if (!p || p.clarity < 0.86) {
          if (now - lastHeard > 1200) {
            recent.length = 0
            goodSince.current = 0
            setReading((r) => (r ? null : r))
          }
          return
        }
        // A new note starts a new average.
        if (recent.length && Math.abs(1200 * Math.log2(p.hz / median(recent))) > 60) recent.length = 0
        recent.push(p.hz)
        if (recent.length > 7) recent.shift()
        lastHeard = now
        const hz = median(recent)
        const { tuning: t, a4: ref, auto: free, chosen: pick } = live.current
        let r: Reading
        if (!t.strings.length) {
          const n = nearestNote(hz, ref)
          r = { hz, cents: n.cents, midi: n.midi, string: null }
        } else {
          const s = free ? nearestString(hz, t.strings, ref) : { index: Math.min(pick, t.strings.length - 1), cents: 1200 * Math.log2(hz / midiHz(t.strings[Math.min(pick, t.strings.length - 1)], ref)) }
          r = { hz, cents: s.cents, midi: t.strings[s.index], string: s.index }
        }
        setReading(r)
        if (Math.abs(r.cents) <= GOOD) {
          goodSince.current ||= now
          if (now - goodSince.current > 500 && r.string !== null) setTuned((old) => (old.has(r.string!) ? old : new Set(old).add(r.string!)))
        } else goodSince.current = 0
      }
      audio.current = { ctx, stream, raf: requestAnimationFrame(tick) }
      stream.getAudioTracks()[0]?.addEventListener('ended', stop)
      setListening(true)
    } catch (e) {
      setError(describeCaptureError(e, 'microphone'))
    }
  }

  /** The string as a plucked sound, for tuning by ear. */
  const pluck = (i: number) => {
    try {
      tone.current ??= newAudioContext()
      const ctx = tone.current
      void ctx.resume()
      const f = midiHz(tuning.strings[i], a4)
      const t = ctx.currentTime + 0.02
      const out = ctx.createGain()
      out.gain.setValueAtTime(0, t)
      out.gain.linearRampToValueAtTime(0.35, t + 0.01)
      out.gain.exponentialRampToValueAtTime(0.001, t + 2.6)
      out.connect(ctx.destination)
      ;[1, 0.6, 0.35, 0.2, 0.12].forEach((g, k) => {
        const o = ctx.createOscillator()
        const v = ctx.createGain()
        v.gain.value = g / 2
        o.frequency.value = f * (k + 1)
        o.connect(v).connect(out)
        o.start(t)
        o.stop(t + 2.7)
      })
      setSounding(i)
      window.clearTimeout(toneTimer.current)
      toneTimer.current = window.setTimeout(() => setSounding(null), 2600)
    } catch {
      setError('The browser could not open the sound output.')
    }
  }

  const good = reading !== null && Math.abs(reading.cents) <= GOOD

  // A row of pixels from 50 cents flat to 50 cents sharp. The block follows the string.
  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const cols = Math.floor((w + 3) / PITCH) - ((Math.floor((w + 3) / PITCH) + 1) % 2)
      const rows = Math.floor((h - 18) / PITCH)
      const ox = (w - cols * PITCH + 3) / 2
      const mid = (cols - 1) / 2
      const n = needle.current
      const to = reading ? Math.max(-1, Math.min(1, reading.cents / 50)) : 0
      n.at = reduced ? to : approach(n.at, to, dt, 90)
      const level = reading ? 1 : 0
      n.level = approach(n.level, level, dt, 140)
      const x = mid + n.at * mid
      const near = Math.max(1, (GOOD / 50) * mid)
      for (let c = 0; c < cols; c++)
        for (let r = 0; r < rows; r++) {
          const px = ox + c * PITCH
          const py = r * PITCH
          ctx.fillStyle = pal.paper
          ctx.fillRect(px, py, 8, 8)
          const inZone = Math.abs(c - mid) <= near
          let v = inZone && (r === 0 || r === rows - 1) ? 1 : 0
          // Everything between the needle and the middle fills, so the distance is a shape.
          const a = Math.min(x, mid)
          const b = Math.max(x, mid)
          const inside = c >= a - 0.5 && c <= b + 0.5 && r > 0 && r < rows - 1
          if (inside) v = Math.max(v, n.level * (Math.abs(c - x) < 1.5 ? 1 : 0.45))
          if (Math.abs(c - x) < 1 && r > 0 && r < rows - 1) v = Math.max(v, n.level)
          ctx.fillStyle = pal.ink
          pixel(ctx, px, py, 8, v)
        }
      ctx.font = `500 12px ${pal.font}`
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = pal.grey
      ctx.textAlign = 'left'
      ctx.fillText('-50', ox, h - 2)
      ctx.textAlign = 'center'
      ctx.fillText('0', ox + mid * PITCH + 4, h - 2)
      ctx.textAlign = 'right'
      ctx.fillText('+50 cents', ox + cols * PITCH - 3, h - 2)
      return n.at !== to || n.level !== level
    },
    [reading],
  )

  const word = !listening ? 'Press Start and allow the microphone' : !reading ? 'Play one string' : good ? 'In tune' : reading.cents < 0 ? 'Too low: tighten the string' : 'Too high: loosen the string'
  const target = reading ? reading.midi : tuning.strings.length ? tuning.strings[Math.min(chosen, tuning.strings.length - 1)] : 69

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={cn('num text-[4.5rem] leading-none font-[760] transition-colors sm:text-[6rem]', !reading && 'text-muted-foreground')} translate="no" data-note>
              {noteName(target)}
            </p>
            <p className="num mt-2 min-h-6 text-sm text-muted-foreground" translate="no">
              {reading ? `${reading.hz.toFixed(1)} Hz, ${reading.cents >= 0 ? '+' : ''}${reading.cents.toFixed(0)} cents` : `${midiHz(target, a4).toFixed(1)} Hz`}
            </p>
          </div>
          <Button type="button" size="lg" className="min-w-32" onClick={() => (listening ? stop() : void start())}>
            {listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
            {listening ? 'Stop' : 'Start'}
          </Button>
        </div>
        <Stage draw={draw} className="h-[95px]" dir="ltr" />
        <p className="text-[1.125rem] font-[680]" role="status" data-state={good ? 'good' : reading ? 'off' : 'idle'}>
          {word}
        </p>
        {tuning.strings.length ? (
          <ul className="flex gap-1.5" dir="ltr">
            {tuning.strings.map((m, i) => {
              const now = reading ? reading.string === i : !auto && chosen === i
              return (
                <li key={`${tuning.id}-${i}`} className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      setChosen(i)
                      pluck(i)
                    }}
                    aria-label={`Play ${noteName(m)}`}
                    className={cn(
                      'flex h-16 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring',
                      now ? 'bg-foreground text-background' : tuned.has(i) ? 'bg-chart-4 text-foreground' : 'bg-background text-foreground',
                    )}
                  >
                    <span className="num text-[1.0625rem] font-[700]" translate="no">
                      {noteName(m)}
                    </span>
                    {sounding === i ? <Volume2 className="size-3.5 motion-safe:animate-pulse" aria-hidden="true" /> : tuned.has(i) ? <span className="text-[0.75rem]">Tuned</span> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
        {tuning.strings.length ? <p className="text-sm text-muted-foreground">Press a string to hear its note. The lowest string is on the left.</p> : null}
        {error ? <ErrorNote title="No microphone" message={error} onRetry={() => void start()} /> : null}
        <Say>{listening && reading ? word : ''}</Say>
      </ToolPanel>

      <ToolPanel title="Tuning">
        <div className="grid gap-5 sm:grid-cols-2">
          <Pick
            label="Instrument and tuning"
            value={tuningId}
            options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
            onChange={(id) => {
              setTuningId(id)
              setChosen(0)
              setTuned(new Set())
              setReading(null)
            }}
          />
          <NumberField label="Reference note A4" unit="Hz" value={a4} min={400} max={480} step={0.1} onChange={setA4} />
        </div>
        {tuning.strings.length ? <Toggle label="Find the string by itself" hint="Turn this off when a string is far from its note, then press the string that you want to tune." checked={auto} onChange={setAuto} /> : null}
      </ToolPanel>
    </div>
  )
}
