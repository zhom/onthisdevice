import { useEffect, useRef, useState } from 'react'
import { Camera, ChevronLeft, ChevronRight, Images } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { formatTimecode } from '@/components/tools/media/_ffmpeg'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { frameCount, type FrameWish, type StillFormat } from '@/lib/files/video/frame-times'
import type { OpenVideo, Still } from '@/lib/files/video/frames'
import { countOf } from '@/lib/i18n/count'
import { downloadBlob, formatBytes, stripExtension } from '@/lib/utils'
import { spawnArchive } from '../archive/useArchive'
import { NumberField, SelectField, SourceRow } from '../shared/fields'

const TYPES = [
  { value: 'interval', label: 'One every few seconds' },
  { value: 'count', label: 'A fixed number, evenly spread' },
  { value: 'all', label: 'Every frame' },
] as const
type WishType = (typeof TYPES)[number]['value']
const FORMATS = [
  { value: 'jpg', label: 'JPG' },
  { value: 'png', label: 'PNG (lossless, large)' },
] as const

/** More pictures than this need several hundred MB, so the page says so first. */
const MANY = 600
const SHOWN = 60

function StillCard({ still }: { still: Still }) {
  const url = useObjectUrl(still.blob)
  return (
    <li className="min-w-0">
      <button type="button" onClick={() => downloadBlob(still.blob, still.name)} aria-label={`Download ${still.name}`} className="block w-full cursor-pointer overflow-hidden rounded-lg bg-muted outline-none transition-[scale] duration-150 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]">
        {url ? <img src={url} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-contain motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0" /> : <span className="block aspect-video" />}
      </button>
      <p className="num mt-1 text-[0.8125rem] text-muted-foreground">{formatTimecode(still.time, 2)}</p>
    </li>
  )
}

export default function ExtractFrames() {
  const [file, setFile] = useState<File | null>(null)
  const [video, setVideo] = useState<OpenVideo | null>(null)
  const [type, setType] = useState<WishType>('interval')
  const [seconds, setSeconds] = useState(1)
  const [count, setCount] = useState(10)
  const [range, setRange] = useState({ start: 0, end: 0 })
  const [format, setFormat] = useState<StillFormat>('jpg')
  const [stills, setStills] = useState<Still[]>([])
  const [progress, setProgress] = useState<{ label: string; value: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const player = useRef<HTMLVideoElement>(null)
  const abort = useRef<AbortController | null>(null)
  const current = useRef<OpenVideo | null>(null)
  const turn = useRef(0)
  const url = useObjectUrl(file)

  const release = () => {
    turn.current++
    abort.current?.abort()
    current.current?.close()
    current.current = null
  }
  useEffect(() => release, [])

  const take = async (next: File) => {
    release()
    const mine = turn.current
    setFile(next)
    setVideo(null)
    setStills([])
    setError(null)
    setProgress(null)
    try {
      const { openVideo } = await import('@/lib/files/video/frames')
      const opened = await openVideo(next)
      if (mine !== turn.current) return opened.close()
      current.current = opened
      setVideo(opened)
      setRange({ start: 0, end: Number(opened.duration.toFixed(2)) })
      setSeconds(opened.duration > 300 ? 10 : opened.duration > 60 ? 5 : 1)
    } catch (err) {
      if (mine === turn.current) setError(errorText(err, 'The video could not be read.'))
    }
  }

  const base = file ? stripExtension(file.name) : 'frame'
  const span = { start: range.start, end: Math.max(range.start, range.end) }
  const wish: FrameWish = type === 'interval' ? { type, seconds, ...span } : type === 'count' ? { type, count, ...span } : { type, ...span }
  const expected = video ? frameCount(wish, video.duration, video.fps) : 0
  const busy = progress !== null

  const run = async () => {
    if (!video) return
    const controller = new AbortController()
    abort.current = controller
    setStills([])
    setError(null)
    setProgress({ label: 'Taking the pictures…', value: 0 })
    const found: Still[] = []
    let shown = 0
    try {
      await video.stills(
        wish,
        format,
        base,
        (still) => {
          found.push(still)
          // Redraw the list a few times a second, not for each picture.
          const now = performance.now()
          if (now - shown > 200) {
            shown = now
            setStills([...found])
          }
        },
        (value) => setProgress({ label: 'Taking the pictures…', value: value * 100 }),
        controller.signal,
      )
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The video could not be decoded to the end. The pictures below are complete.'))
    }
    if (current.current === video) {
      setStills([...found])
      setProgress(null)
    }
  }

  const single = async () => {
    if (!video || !player.current) return
    try {
      const still = await video.still(player.current.currentTime, format, base)
      setStills((list) => [still, ...list])
      downloadBlob(still.blob, still.name)
    } catch (err) {
      setError(errorText(err, 'This picture could not be taken.'))
    }
  }

  const step = (direction: 1 | -1) => {
    const el = player.current
    if (!el || !video) return
    el.pause()
    el.currentTime = Math.min(video.duration, Math.max(0, el.currentTime + direction / video.fps))
  }

  const zip = async () => {
    const controller = new AbortController()
    abort.current = controller
    setProgress({ label: 'Making the ZIP…', value: 0 })
    try {
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', level: 0, inputs: stills.map((s) => ({ path: s.name, file: s.blob, modified: Date.now() })) }, { signal: controller.signal, onProgress: (f) => setProgress({ label: 'Making the ZIP…', value: f * 100 }) })
      if (out.type === 'blob') downloadBlob(out.blob, `${base}-frames.zip`)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The ZIP could not be made.'))
    }
    setProgress(null)
  }

  const bytes = stills.reduce((n, s) => n + s.blob.size, 0)
  return (
    <div className="space-y-4">
      <FileDropzone accept=".mp4,.mov,.m4v,.webm,.mkv,.ts,.mts,video/*" onFiles={(f) => f[0] && void take(f[0])} title="Drop a video here" hint="Save one frame or a whole series as pictures." disabled={busy} />
      {file ? <SourceRow name={file.name} facts={[formatBytes(file.size), ...(video ? [formatTimecode(video.duration), `${video.width} × ${video.height}`, `${Number(video.fps.toFixed(2))} fps`] : [])].join(', ')} /> : null}

      {video && url ? (
        <>
          <div className="space-y-3 rounded-xl bg-card p-4 sm:p-5">
            <h2 className="t-h3">One frame</h2>
            <video ref={player} src={url} controls playsInline preload="metadata" className="mx-auto max-h-[55vh] max-w-full rounded-lg bg-muted" />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" variant="outline" size="icon" aria-label="One frame back" onClick={() => step(-1)}>
                <ChevronLeft className="size-5" aria-hidden="true" />
              </Button>
              <Button type="button" onClick={() => void single()} disabled={busy}>
                <Camera className="size-4" aria-hidden="true" />
                Save this frame
              </Button>
              <Button type="button" variant="outline" size="icon" aria-label="One frame forward" onClick={() => step(1)}>
                <ChevronRight className="size-5" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
            <h2 className="t-h3">Many frames</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Which frames" value={type} onChange={setType} options={TYPES} disabled={busy} />
              {type === 'interval' ? <NumberField label="Time between two frames" value={seconds} onChange={setSeconds} min={0.04} max={3600} step="any" suffix="seconds" disabled={busy} /> : null}
              {type === 'count' ? <NumberField label="Number of frames" value={count} onChange={(v) => setCount(Math.round(v))} min={1} max={2000} disabled={busy} /> : null}
              <NumberField label="From" value={range.start} onChange={(start) => setRange((r) => ({ ...r, start }))} min={0} max={video.duration} step="any" suffix="seconds" disabled={busy} />
              <NumberField label="To" value={range.end} onChange={(end) => setRange((r) => ({ ...r, end }))} min={0} max={Number(video.duration.toFixed(2))} step="any" suffix="seconds" disabled={busy} />
              <SelectField label="Picture format" value={format} onChange={setFormat} options={FORMATS} disabled={busy} />
            </div>
            {expected > MANY ? <p className="text-sm text-pretty text-muted-foreground">So many pictures can take several hundred MB of memory. A shorter part or a longer time between frames is safer.</p> : null}
            <Button type="button" onClick={() => void run()} disabled={busy || expected === 0}>
              <Images className="size-4" aria-hidden="true" />
              Save {countOf(expected, 'frame', 'frames')}
            </Button>
          </div>
        </>
      ) : null}

      {progress ? (
        <div className="space-y-2">
          <ProgressPanel label={progress.label} value={progress.value} />
          <Button type="button" variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Stop
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="Not all frames were saved" message={error} /> : null}

      {stills.length > 0 ? (
        <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <p className="num me-auto text-[0.9375rem] font-[620]" role="status">
              {countOf(stills.length, 'picture', 'pictures')}, {formatBytes(bytes)}
            </p>
            {stills.length === 1 ? (
              <DownloadButton blob={stills[0].blob} filename={stills[0].name} />
            ) : (
              <Button type="button" onClick={() => void zip()} disabled={busy}>
                Download all as ZIP
              </Button>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Pictures">
            {stills.slice(0, SHOWN).map((s) => (
              <StillCard key={s.name} still={s} />
            ))}
          </ul>
          {stills.length > SHOWN ? <p className="text-sm text-muted-foreground">The list shows the first {SHOWN}. The ZIP has all of them.</p> : null}
        </div>
      ) : null}
    </div>
  )
}
