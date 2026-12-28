import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Scissors } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { formatTimecode, runFFmpeg, terminateEngine } from '@/components/tools/media/_ffmpeg'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { LoudnessMeter, SpanCutter, autoThreshold, keptSpans, lengthOf } from '@/lib/files/audio/silence'
import type { SoundStream } from '@/lib/files/audio/sound-stream'
import { CancelledError, errorText, isCancel } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { formatBytes, nextFrame, stripExtension } from '@/lib/utils'
import { MoreOptions, RangeField, SelectField, SourceRow } from '../shared/fields'
import { Waveform } from './Waveform'

const OUTPUTS = [
  { value: 'mp3', label: 'MP3' },
  { value: 'm4a', label: 'M4A (AAC)' },
  { value: 'wav', label: 'WAV (no quality loss)' },
] as const
type Output = (typeof OUTPUTS)[number]['value']
const ENCODE: Record<Exclude<Output, 'wav'>, { args: string[]; mime: string }> = {
  mp3: { args: ['-c:a', 'libmp3lame', '-b:a', '192k'], mime: 'audio/mpeg' },
  m4a: { args: ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'], mime: 'audio/mp4' },
}
/** FFmpeg holds the WAV and the result in memory, up to 2 GB together. */
const FFMPEG_LIMIT = 1.4 * 1024 ** 3

interface Loaded {
  stream: SoundStream
  levels: number[]
  duration: number
}

export default function RemoveSilence() {
  const [file, setFile] = useState<File | null>(null)
  const [sound, setSound] = useState<Loaded | null>(null)
  const [threshold, setThreshold] = useState(-40)
  const [minSilence, setMinSilence] = useState(0.5)
  const [keep, setKeep] = useState(0.15)
  const [output, setOutput] = useState<Output>('mp3')
  const [progress, setProgress] = useState<{ label: string; value?: number } | null>(null)
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  const open = useRef<SoundStream | null>(null)
  const url = useObjectUrl(result?.blob)

  const release = () => {
    abort.current?.abort()
    open.current?.close()
    open.current = null
  }
  useEffect(() => release, [])

  // The picture follows the sliders without holding them up on a long recording.
  const settings = useDeferredValue(useMemo(() => ({ thresholdDb: threshold, minSilence, keep: Math.min(keep, minSilence / 2) }), [threshold, minSilence, keep]))
  const spans = useMemo(() => (sound ? keptSpans(sound.levels, settings) : []), [sound, settings])
  const kept = lengthOf(spans)

  const take = async (next: File) => {
    release()
    const controller = new AbortController()
    abort.current = controller
    setFile(next)
    setSound(null)
    setResult(null)
    setError(null)
    setProgress({ label: 'Listening for pauses…', value: 0 })
    try {
      const { openSound } = await import('@/lib/files/audio/sound-stream')
      const stream = await openSound(next)
      if (controller.signal.aborted) return stream.close()
      open.current = stream
      const meter = new LoudnessMeter(stream.rate)
      let samples = 0
      let drawn = performance.now()
      for await (const piece of stream.pieces()) {
        if (controller.signal.aborted) return
        meter.add(piece)
        samples += piece[0].length
        if (performance.now() - drawn > 50) {
          setProgress({ label: 'Listening for pauses…', value: (samples / stream.rate / stream.duration) * 100 })
          await nextFrame()
          drawn = performance.now()
        }
      }
      const levels = meter.finish()
      setThreshold(autoThreshold(levels))
      setSound({ stream, levels, duration: samples / stream.rate })
    } catch (err) {
      if (!isCancel(err) && !controller.signal.aborted) setError(errorText(err, 'The sound in this file could not be read. Convert it to MP3 or WAV first.'))
    }
    if (abort.current === controller) setProgress(null)
  }

  const run = async () => {
    if (!sound || !file) return
    const controller = new AbortController()
    abort.current = controller
    setResult(null)
    setError(null)
    setProgress({ label: 'Cutting the pauses…', value: 0 })
    const stop = () => terminateEngine()
    try {
      const { WavWriter } = await import('@/lib/files/audio/sound-stream')
      const { stream, duration } = sound
      const writer = new WavWriter(stream.rate, stream.channels)
      const cutter = new SpanCutter(spans, stream.rate, duration)
      let samples = 0
      let drawn = performance.now()
      for await (const piece of stream.pieces()) {
        if (controller.signal.aborted) throw new CancelledError()
        samples += piece[0].length
        const part = cutter.take(piece)
        if (part) writer.write(part)
        if (performance.now() - drawn > 50) {
          setProgress({ label: 'Cutting the pauses…', value: (samples / stream.rate / duration) * 100 })
          await nextFrame()
          drawn = performance.now()
        }
      }
      let blob = writer.finish()
      if (output !== 'wav') {
        if (blob.size > FFMPEG_LIMIT) {
          setError('The result is too long for the MP3 encoder in the browser. Choose WAV instead.')
          setProgress(null)
          return
        }
        setProgress({ label: `Writing the ${output.toUpperCase()}…` })
        controller.signal.addEventListener('abort', stop)
        const { args, mime } = ENCODE[output]
        const encoded = await runFFmpeg({ inputs: [{ name: 'cut.wav', data: blob }], commands: [['-i', 'cut.wav', ...args, `output.${output}`]], output: `output.${output}`, mime, durationSec: kept, onProgress: (value) => setProgress({ label: `Writing the ${output.toUpperCase()}…`, value }) })
        blob = encoded.blob
      }
      if (!controller.signal.aborted) setResult({ blob, name: `${stripExtension(file.name)}-no-silence.${output}` })
    } catch (err) {
      if (!isCancel(err) && !controller.signal.aborted) setError(errorText(err, err instanceof Error ? err.message : 'The file could not be written.'))
    } finally {
      controller.signal.removeEventListener('abort', stop)
    }
    if (abort.current === controller) setProgress(null)
  }

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setResult(null)
  }
  const busy = progress !== null
  const cuts = sound ? spans.length - 1 + (spans.length > 0 && spans[0].start > 0 ? 1 : 0) + (spans.length > 0 && spans[spans.length - 1].end < sound.duration - 0.05 ? 1 : 0) : 0
  const removed = sound ? Math.max(0, sound.duration - kept) : 0

  return (
    <div className="space-y-4">
      <FileDropzone accept=".mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.webm,.mp4,.mov,audio/*,video/*" onFiles={(f) => f[0] && void take(f[0])} title="Drop a recording here" hint="A podcast, lecture, voice memo or the sound of a video." disabled={busy} />
      {file ? <SourceRow name={file.name} facts={[formatBytes(file.size), ...(sound ? [formatTimecode(sound.duration)] : [])].join(', ')} /> : null}

      {sound ? (
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
          <Waveform levels={sound.levels} spans={spans} thresholdDb={settings.thresholdDb} />
          <p className="num text-[1.0625rem] font-[680]" role="status">
            {spans.length === 0 ? 'Everything is below the threshold. Move it to the left.' : removed < 0.05 ? 'No pause is long enough to cut.' : `${formatTimecode(sound.duration)} becomes ${formatTimecode(kept)}, with ${countOf(cuts, 'cut', 'cuts')}.`}
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            <RangeField label="Silence is quieter than" value={threshold} onChange={change(setThreshold)} min={-80} max={-10} format={(v) => `${v} dB`} hint="The page sets this from the noise in your recording." disabled={busy} />
            <RangeField label="Cut pauses longer than" value={minSilence} onChange={change(setMinSilence)} min={0.1} max={3} step={0.05} format={(v) => `${v.toFixed(2)} s`} disabled={busy} />
          </div>
          <MoreOptions>
            <div className="grid gap-6 sm:grid-cols-2">
              <RangeField label="Pause that stays before and after speech" value={keep} onChange={change(setKeep)} min={0} max={0.5} step={0.01} format={(v) => `${v.toFixed(2)} s`} hint="With 0 the words run into each other." disabled={busy} />
              <SelectField label="Save as" value={output} onChange={change(setOutput)} options={OUTPUTS} disabled={busy} />
            </div>
          </MoreOptions>
          <Button type="button" onClick={() => void run()} disabled={busy || spans.length === 0 || removed < 0.05}>
            <Scissors className="size-4" aria-hidden="true" />
            Remove the silence
          </Button>
        </div>
      ) : null}

      {progress ? (
        <div className="space-y-2">
          <ProgressPanel label={progress.label} value={progress.value} />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              abort.current?.abort()
              setProgress(null)
            }}
          >
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="The silence was not removed" message={error} /> : null}
      {result && url ? (
        <div className="space-y-3 rounded-xl bg-card p-4 sm:p-5" data-result={result.blob.size}>
          <audio src={url} controls className="w-full" />
          <DownloadButton blob={result.blob} filename={result.name} label={`Download the ${output.toUpperCase()}`} />
        </div>
      ) : null}
    </div>
  )
}
