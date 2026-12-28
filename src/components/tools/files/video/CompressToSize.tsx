import { useEffect, useRef, useState } from 'react'
import { Info, Target } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { formatTimecode, probeWithEngine } from '@/components/tools/media/_ffmpeg'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { errorText, isCancel } from '@/lib/files/jobs'
import type { FitProgress, FitResult } from '@/lib/files/video/fit'
import { SIDES, planSize, type VideoFacts } from '@/lib/files/video/size-plan'
import { formatBytes, stripExtension } from '@/lib/utils'
import { MoreOptions, NumberField, SelectField, SourceRow, SwitchField } from '../shared/fields'

const SIZES = [8, 10, 16, 25, 50, 100, 200, 500]
const MB = 1_000_000

const megabytes = (bytes: number): string => `${(bytes / MB).toFixed(bytes < 10 * MB ? 2 : 1)} MB`

export default function CompressToSize({ target = 25 }: { target?: number }) {
  const [file, setFile] = useState<File | null>(null)
  const [facts, setFacts] = useState<VideoFacts | null>(null)
  const [reading, setReading] = useState(false)
  const [preset, setPreset] = useState(String(target))
  const [custom, setCustom] = useState(target)
  const [side, setSide] = useState('0')
  const [sound, setSound] = useState(true)
  const [progress, setProgress] = useState<FitProgress | null>(null)
  const [result, setResult] = useState<(FitResult & { target: number }) | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  const turn = useRef(0)
  useEffect(
    () => () => {
      turn.current++
      abort.current?.abort()
    },
    [],
  )
  const url = useObjectUrl(result?.blob)

  const megabyteTarget = preset === 'custom' ? custom : Number(preset)
  const targetBytes = megabyteTarget * MB
  const planned = facts ? planSize(facts, { targetBytes, keepAudio: sound, shortSide: Number(side) }) : null
  const fits = file !== null && file.size <= targetBytes
  const busy = progress !== null

  const take = async (next: File) => {
    abort.current?.abort()
    const mine = ++turn.current
    setFile(next)
    setFacts(null)
    setResult(null)
    setError(null)
    setReading(true)
    const { readFacts } = await import('@/lib/files/video/fit')
    let found = await readFacts(next)
    if (!found) {
      // AVI, WMV, FLV and others: FFmpeg reads their header.
      const p = await probeWithEngine(next).catch(() => null)
      if (p && p.duration > 0 && p.width > 0) found = { duration: p.duration, width: p.width, height: p.height, fps: 30, hasAudio: p.audioCodec !== null }
    }
    if (mine !== turn.current) return
    setReading(false)
    setFacts(found)
    if (!found) setError('The page found no video in this file. Try another file, or play it first to check that it is complete.')
  }

  const start = async () => {
    if (!file || !facts || !planned?.ok) return
    const controller = new AbortController()
    abort.current = controller
    setError(null)
    setResult(null)
    setProgress({ round: 1, fraction: 0 })
    try {
      const { fitToSize } = await import('@/lib/files/video/fit')
      const out = await fitToSize(file, facts, planned.plan, targetBytes, (p) => !controller.signal.aborted && setProgress(p), controller.signal)
      if (!controller.signal.aborted) setResult({ ...out, target: targetBytes })
    } catch (err) {
      if (!isCancel(err) && !controller.signal.aborted) setError(errorText(err, 'The video could not be encoded. Try a smaller picture size.'))
    }
    setProgress(null)
  }

  const sides = facts ? SIDES.filter((s) => s < Math.min(facts.width, facts.height)) : []
  return (
    <div className="space-y-4">
      <FileDropzone accept=".mp4,.mov,.m4v,.webm,.mkv,.avi,.mpg,.mpeg,.3gp,.wmv,.flv,video/*" onFiles={(f) => f[0] && void take(f[0])} title="Drop a video here" hint="The result is an MP4 file that plays everywhere." disabled={busy} />
      {file ? <SourceRow name={file.name} facts={[formatBytes(file.size), ...(facts ? [formatTimecode(facts.duration, 0), `${facts.width} × ${facts.height}`, `${Math.round(facts.fps)} fps`] : [])].join(', ')} /> : null}
      {reading ? <ProgressPanel label="Reading the video…" /> : null}

      <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Largest file size" value={preset} onChange={setPreset} options={[...SIZES.map((s) => ({ value: String(s), label: `${s} MB` })), { value: 'custom', label: 'Another size' }]} disabled={busy} />
          {preset === 'custom' ? <NumberField label="Size" value={custom} onChange={setCustom} min={0.5} max={4000} step="any" suffix="MB" disabled={busy} /> : null}
        </div>
        <MoreOptions>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Picture size" value={side} onChange={setSide} options={[{ value: '0', label: 'Best for this file size' }, ...sides.map((s) => ({ value: String(s), label: `${s}p` }))]} hint="A smaller picture is sharper at the same file size." disabled={busy} />
            <SwitchField label="Keep the sound" checked={sound} onChange={setSound} disabled={busy} />
          </div>
        </MoreOptions>
        {fits ? (
          <p className="text-[0.9375rem]" role="status">
            This video is {megabytes(file.size)}, so it already fits. You can send it as it is.
          </p>
        ) : null}
        {planned?.ok && !fits ? (
          <p className="num text-sm text-pretty text-muted-foreground" role="status">
            Planned: {planned.plan.width} × {planned.plan.height} at {Math.round(planned.plan.fps)} fps, {Math.round(planned.plan.videoKbps)} kbps video{planned.plan.audioKbps > 0 ? `, ${planned.plan.audioKbps} kbps sound` : ', no sound'}.
          </p>
        ) : null}
        {planned?.ok && !fits && planned.plan.density < 0.05 ? (
          <p className="flex items-start gap-2 text-sm text-pretty">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            This is a long video for {megabyteTarget} MB, so fast motion will show blocks. Cut out the part you need with Trim Video for a better picture.
          </p>
        ) : null}
        {planned && !planned.ok ? (
          <p className="flex items-start gap-2 text-sm text-pretty" role="status">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            The video is too long for {megabyteTarget} MB. At most {formatTimecode(planned.maxSeconds, 0)} fits. Trim the video or choose a larger size.
          </p>
        ) : null}
        <Button type="button" onClick={() => void start()} disabled={!planned?.ok || busy || fits}>
          <Target className="size-4" aria-hidden="true" />
          Compress to {megabyteTarget} MB
        </Button>
      </div>

      {progress ? (
        <div className="space-y-2">
          <ProgressPanel label={progress.round === 1 ? 'First round: encoding…' : `Round ${progress.round}: correcting the size…`} value={progress.fraction * 100} sublabel="The page weighs the first result and encodes again with a corrected bitrate." />
          <Button type="button" variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="The video was not compressed" message={error} /> : null}
      {result && file ? (
        <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
          <p className="num text-[1.0625rem] font-[680]" role="status" data-result={result.blob.size}>
            {megabytes(result.blob.size)} of {result.target / MB} MB
          </p>
          {url ? <video src={url} controls playsInline className="mx-auto max-h-[60vh] max-w-full rounded-lg bg-muted" /> : null}
          <DownloadButton blob={result.blob} filename={`${stripExtension(file.name)}-${result.target / MB}mb.mp4`} label="Download the MP4" />
        </div>
      ) : null}
    </div>
  )
}
