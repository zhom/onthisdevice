import { ShownError } from '@/lib/shown-error'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn, formatNumber } from '@/lib/utils'
import { tapTempo, tempoName } from '../../clock/time'
import type { Frame, StageHandle } from '../stage'
import { PITCH, Stage, pixel } from '../stage'
import { Kbd, Readouts, Say, useHotkeys } from '../ui'
import type { Tempo } from './signal'

interface Result {
  name: string
  tempo: Tempo | null
  /** Onsets at 200 per second, and the second at which they start. */
  env: Float32Array
  start: number
  url: string
}

export default function BpmCounter() {
  const [taps, setTaps] = useState<number[]>([])
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const tapsRef = useRef<number[]>([])
  const rings = useRef<number[]>([])
  const pad = useRef<StageHandle | null>(null)
  const player = useRef<HTMLAudioElement | null>(null)
  const job = useRef(0)
  const worker = useRef<Worker | null>(null)
  const url = useRef('')

  const tap = (at: number) => {
    const list = tapsRef.current
    tapsRef.current = list.length && at - list[list.length - 1] > 2000 ? [at] : [...list, at].slice(-64)
    setTaps(tapsRef.current)
    rings.current.push(performance.now())
    pad.current?.wake()
  }
  const reset = () => {
    tapsRef.current = []
    setTaps([])
  }
  useHotkeys({ t: () => tap(performance.now()), ' ': () => tap(performance.now()), r: reset })
  const tapped = tapTempo(taps)

  const clear = () => {
    worker.current?.terminate()
    worker.current = null
    player.current?.pause()
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = ''
  }
  useEffect(
    () => () => {
      job.current++
      clear()
    },
    [],
  )

  const open = async (files: File[]) => {
    const file = files[0]
    const mine = ++job.current
    clear()
    setResult(null)
    setPicked(null)
    setPlaying(false)
    setError(null)
    setProgress(2)
    try {
      const bytes = await file.arrayBuffer()
      // 22 kHz holds every drum and needs half the memory.
      const sound = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes)
      if (mine !== job.current) return
      setProgress(30)
      const data = new Float32Array(sound.length)
      for (let c = 0; c < sound.numberOfChannels; c++) {
        const ch = sound.getChannelData(c)
        for (let i = 0; i < data.length; i++) data[i] += ch[i] / sound.numberOfChannels
      }
      if (sound.duration < 5) throw new ShownError('The file is too short. The tempo needs at least 5 seconds of music.')
      const w = new Worker(new URL('./tempo.worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      w.onerror = () => {
        if (mine === job.current) {
          setError('The analysis stopped. Try a shorter file.')
          setProgress(null)
        }
      }
      w.onmessage = (e: MessageEvent<{ progress: number; done?: boolean; tempo: Tempo | null; env: Float32Array; start: number }>) => {
        if (mine !== job.current) return
        setProgress(30 + e.data.progress * 70)
        if (!e.data.done) return
        w.terminate()
        worker.current = null
        url.current = URL.createObjectURL(file)
        setProgress(null)
        setResult({ name: file.name, tempo: e.data.tempo, env: e.data.env, start: e.data.start, url: url.current })
        setPicked(e.data.tempo?.bpm ?? null)
      }
      w.postMessage({ data, rate: sound.sampleRate }, [data.buffer])
    } catch (e) {
      if (mine !== job.current) return
      setProgress(null)
      setError(e instanceof ShownError ? e.message : 'The browser cannot read this file. Try an MP3, WAV, M4A, OGG or FLAC file.')
    }
  }

  const drawPad = useCallback(
    ({ ctx, w, h, pal, reduced }: Frame) => {
      const now = performance.now()
      const cols = Math.floor((w + 3) / PITCH)
      const rows = Math.floor((h + 3) / PITCH)
      const ox = (w - cols * PITCH + 3) / 2
      rings.current = rings.current.filter((t) => now - t < 700)
      const cx = (cols - 1) / 2
      const cy = (rows - 1) / 2
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const d = Math.hypot(c - cx, r - cy)
          let v = 0
          for (const t of rings.current) {
            const p = (now - t) / 700
            if (reduced) v = Math.max(v, p < 0.2 ? 0.6 : 0)
            else v = Math.max(v, (1 - Math.min(1, Math.abs(d - p * cols * 0.6) / 1.6)) * (1 - p))
          }
          ctx.fillStyle = pal.fill
          ctx.fillRect(ox + c * PITCH, r * PITCH, 8, 8)
          ctx.fillStyle = pal.ink
          pixel(ctx, ox + c * PITCH, r * PITCH, 8, v)
        }
      return rings.current.length > 0
    },
    [],
  )

  // Eight seconds of onsets around the play position, with a grid of beats at the chosen tempo.
  const drawBeats = useCallback(
    ({ ctx, w, h, pal }: Frame) => {
      if (!result) return false
      const { env, start } = result
      const span = 8
      const total = env.length / 200
      const t = player.current ? player.current.currentTime - start : 0
      const from = Math.max(0, Math.min(Math.max(0, total - span), t - span / 2))
      const cols = Math.floor(w / 5)
      const per = (span * 200) / cols
      let top = 1e-6
      for (let i = 0; i < env.length; i += 1) if (env[i] > top) top = env[i]
      if (picked) {
        // Move the grid to where it meets the most sound.
        const beat = 60 / picked
        let best = 0
        let at = 0
        for (let k = 0; k < 40; k++) {
          let s = 0
          const o = (k / 40) * beat
          for (let b = Math.ceil((from - o) / beat); b * beat + o < from + span; b++) {
            const i = Math.round((b * beat + o) * 200)
            s += (env[i] ?? 0) + (env[i - 1] ?? 0) + (env[i + 1] ?? 0) + (env[i + 2] ?? 0)
          }
          if (s > best) {
            best = s
            at = o
          }
        }
        ctx.fillStyle = pal.paper
        for (let b = Math.ceil((from - at) / beat); b * beat + at < from + span; b++) ctx.fillRect(((b * beat + at - from) / span) * w - 5, 0, 10, h)
      }
      ctx.fillStyle = pal.ink
      for (let c = 0; c < cols; c++) {
        let v = 0
        for (let i = Math.floor(from * 200 + c * per); i < from * 200 + (c + 1) * per; i++) v = Math.max(v, env[i] ?? 0)
        const tall = Math.max(2, Math.sqrt(v / top) * h)
        ctx.fillRect(c * 5, h - tall, 3, tall)
      }
      if (player.current && (playing || t > 0)) ctx.fillRect(((t - from) / span) * w - 1, 0, 2, h)
      return playing
    },
    [result, picked, playing],
  )

  const choices = result?.tempo ? [result.tempo.bpm, ...result.tempo.others] : []

  return (
    <div className="space-y-4">
      <ToolPanel title="Tap the beat">
        <button
          type="button"
          data-pad
          className="relative block w-full cursor-pointer touch-none overflow-hidden rounded-lg bg-background p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onPointerDown={(e) => {
            if (e.button === 0) tap(e.timeStamp)
          }}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault()
              tap(e.timeStamp)
            }
          }}
          aria-label="Tap here on every beat"
        >
          <Stage draw={drawPad} handle={pad} className="h-52" />
          <span className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="rounded-md bg-background px-5 py-2 text-center">
              <span className="num block text-[3.5rem] leading-none font-[760]" translate="no" data-bpm>
                {tapped ? tapped.bpm.toFixed(1) : taps.length ? '…' : 'Tap'}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">{tapped ? 'beats per minute' : taps.length ? 'Go on, at least 4 taps' : 'Tap here on every beat'}</span>
            </span>
          </span>
        </button>
        <Readouts
          items={[
            { label: 'Rounded', value: tapped ? Math.round(tapped.bpm) : 0 },
            { label: 'Taps', value: taps.length },
            { label: 'Time per beat', value: tapped ? `${formatNumber(60000 / tapped.bpm, 0)} ms` : '0 ms' },
            { label: 'Tempo name', value: tapped ? tempoName(tapped.bpm) : '…' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            Start over
          </Button>
          <p className="text-sm text-muted-foreground">
            <span className="hidden pointer-fine:inline">
              <Kbd>Space</Kbd> or <Kbd>T</Kbd> also taps.{' '}
            </span>
            A pause of 2 seconds starts a new count.
          </p>
        </div>
      </ToolPanel>

      <ToolPanel title="Find the tempo of a file">
        <FileDropzone accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac" onFiles={(f) => void open(f)} title="Drop a song here" maxSizeMb={300} />
        {progress !== null ? <ProgressPanel label="Listening for beats" value={progress} /> : null}
        {error ? <ErrorNote message={error} /> : null}
        {result ? (
          result.tempo ? (
            <div className="reveal space-y-5" data-result>
              <div>
                <p className="truncate text-sm text-muted-foreground" translate="no">
                  {result.name}
                </p>
                <p className="num text-[3rem] leading-tight font-[760]" translate="no" data-file-bpm>
                  {picked?.toFixed(1)} BPM
                </p>
              </div>
              <Stage draw={drawBeats} className="h-24" label="Starts of notes and drums, with the beats of the chosen tempo" dir="ltr" />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  onClick={() => {
                    const p = player.current
                    if (!p) return
                    if (p.paused) void p.play()
                    else p.pause()
                  }}
                >
                  {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                  {playing ? 'Pause' : 'Play along'}
                </Button>
                {choices.map((c) => (
                  <Button key={c} type="button" variant="outline" aria-pressed={c === picked} className={cn('num', c === picked && 'inset-ring-2 inset-ring-foreground')} onClick={() => setPicked(c)}>
                    {c.toFixed(1)}
                  </Button>
                ))}
              </div>
              <p className="text-sm text-pretty text-muted-foreground">
                {result.tempo.confidence < 0.25
                  ? 'The beat is weak, so this is a guess. Tap along above to check it.'
                  : 'If the song feels twice as slow or fast as the number, choose another value. The light columns are the beats at the chosen tempo.'}
              </p>
              <audio
                ref={(el) => {
                  player.current = el
                }}
                src={result.url}
                onLoadedMetadata={(e) => {
                  e.currentTarget.currentTime = result.start
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
              />
            </div>
          ) : (
            <p className="text-sm">No steady beat was found. Tap along to the song instead.</p>
          )
        ) : null}
        <Say>{result?.tempo && picked ? `${Math.round(picked)} beats per minute` : tapped && taps.length % 4 === 0 ? `${Math.round(tapped.bpm)}` : ''}</Say>
      </ToolPanel>
    </div>
  )
}
