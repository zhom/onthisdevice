/** One island for SRT to VTT, VTT to SRT, shifting subtitles and subtitles to text. */
import { useId, useMemo, useState } from 'react'
import { FileArchive, Info, RotateCcw, X } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { uniqueNames } from '@/lib/files/archive/names'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import { runJob } from '@/lib/files/jobs'
import { changeTime, toPlainText, type TextOptions } from '@/lib/files/subtitles/edit'
import { convertCues, formatTime, parseTime, writeSubtitles, type Cue, type SubtitleFormat } from '@/lib/files/subtitles/format'
import { ENCODINGS, encodingLabel } from '@/lib/files/text/encoding'
import { countOf } from '@/lib/i18n/count'
import { cn, downloadBlob, stripExtension } from '@/lib/utils'
import { spawnArchive } from '../archive/useArchive'
import { SelectField, SwitchField } from '../shared/fields'
import { START, TimeSettings, changeFor, type TimeState } from './TimeSettings'
import { useSubtitleFiles, type ReadFile } from './useSubtitleFiles'

export type SubtitleTask = 'srt-to-vtt' | 'vtt-to-srt' | 'shift' | 'text'

interface Output {
  name: string
  text: string
  mime: string
  /** Pairs for the preview: the cue as it was and as it is now. */
  cues: Cue[]
  format: SubtitleFormat
  note: string | null
}

const MIME: Record<SubtitleFormat, string> = { srt: 'application/x-subrip', vtt: 'text/vtt' }
const PREVIEW = 100

function produce(file: ReadFile, task: SubtitleTask, time: TimeState, text: TextOptions): Output | null {
  const source = file.subtitles
  if (!source) return null
  const base = stripExtension(file.name)
  if (task === 'text') return { name: `${base}.txt`, text: toPlainText(source, text), mime: 'text/plain', cues: source.cues, format: source.format, note: null }
  if (task === 'shift') {
    const change = changeFor(time, source.cues)
    if (!change) return null
    const { subtitles, dropped } = changeTime(source, change, time.kind === 'shift' ? (parseTime(time.onlyFrom) ?? 0) : 0)
    return { name: `${base}-synced.${source.format}`, text: writeSubtitles(subtitles), mime: MIME[source.format], cues: subtitles.cues, format: source.format, note: dropped > 0 ? `${countOf(dropped, 'line ends', 'lines end')} before the start of the video and is not in the new file.` : null }
  }
  const to: SubtitleFormat = task === 'srt-to-vtt' ? 'vtt' : 'srt'
  const done = convertCues(source, to)
  return { name: `${base}.${to}`, text: writeSubtitles(done), mime: MIME[to], cues: done.cues, format: to, note: source.format === to ? `This file is already in ${to.toUpperCase()} format. The page only cleaned it up.` : null }
}

const blobOf = (o: Output): Blob => new Blob([o.text], { type: `${o.mime};charset=utf-8` })

function CueList({ cues, format }: { cues: readonly Cue[]; format: SubtitleFormat }) {
  return (
    <div className="max-h-96 overflow-auto rounded-lg bg-background">
      <table className="w-full text-start text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Text</th>
          </tr>
        </thead>
        <tbody translate="no">
          {cues.slice(0, PREVIEW).map((c, i) => (
            <tr key={`${i}-${c.start}`} className="align-top">
              <td className="w-px px-3 py-1.5 font-mono text-[0.8125rem] whitespace-nowrap text-muted-foreground">
                {formatTime(c.start, format)}
                <span className="hidden sm:inline"> – {formatTime(c.end, format)}</span>
              </td>
              <td className="py-1.5 pe-3 whitespace-pre-wrap [overflow-wrap:anywhere]" translate="no">{c.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SubtitleTool({ task }: { task: SubtitleTask }) {
  const pasteId = useId()
  const { files, encoding, setEncoding, add, paste, remove, clear } = useSubtitleFiles()
  const [typed, setTyped] = useState('')
  const [chosen, setChosen] = useState<number | null>(null)
  const [time, setTime] = useState<TimeState>(START)
  const [text, setText] = useState<TextOptions>({ layout: 'sentences', times: false, skipSounds: true })
  const [error, setError] = useState<string | null>(null)

  const outputs = useMemo(() => files.map((f) => produce(f, task, time, text)), [files, task, time, text])
  const at = Math.max(0, files.findIndex((f) => f.id === chosen))
  const file = files[at]
  const output = outputs[at]
  const blob = useMemo(() => (output ? blobOf(output) : null), [output])
  const ready = outputs.filter((o): o is Output => o !== null)

  const zip = async () => {
    setError(null)
    const names = uniqueNames(ready.map((o) => o.name))
    try {
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', level: 6, inputs: ready.map((o, i) => ({ path: names[i], file: blobOf(o), modified: Date.now() })) })
      if (out.type === 'blob') downloadBlob(out.blob, 'subtitles.zip')
    } catch {
      setError('The ZIP could not be made. Download the files one by one.')
    }
  }

  const from = task === 'srt-to-vtt' ? 'SRT' : task === 'vtt-to-srt' ? 'VTT' : 'SRT or VTT'
  return (
    <div className="space-y-4">
      <FileDropzone accept=".srt,.vtt,.txt,.sub" multiple onFiles={(f) => void add(f)} title={`Drop ${from} files here`} hint="Several files at once are fine." />
      {files.length === 0 ? (
        <div className="space-y-1.5">
          <Label htmlFor={pasteId}>Or paste the subtitles</Label>
          <Textarea
            id={pasteId}
            rows={7}
            value={typed}
            spellCheck={false}
            className="font-mono text-sm"
            placeholder={'1\n00:00:01,000 --> 00:00:03,500\nHello there.'}
            onChange={(e) => {
              const value = e.currentTarget.value
              setTyped(value)
              // A paste brings whole cues; typing goes on until the first time line is complete.
              if (/-->\s*\S+[^\n]*\n\s*\S/.test(value)) {
                paste(value)
                setTyped('')
              }
            }}
          />
        </div>
      ) : null}

      {files.length > 1 ? (
        <ul className="rounded-xl bg-card py-2" aria-label="Files">
          {files.map((f, i) => (
            <li key={f.id} className="flex items-center gap-2 px-2">
              <button type="button" aria-current={i === at} onClick={() => setChosen(f.id)} className={cn('min-w-0 flex-1 cursor-pointer truncate rounded-md px-3 py-2 text-start text-[0.9375rem] outline-none focus-visible:ring-2 focus-visible:ring-ring', i === at ? 'bg-foreground text-background' : 'hover:bg-muted')} translate="no">
                {f.name}
              </button>
              <span className="num shrink-0 text-[0.8125rem] text-muted-foreground">{f.subtitles ? countOf(f.subtitles.cues.length, 'line', 'lines') : 'Not read'}</span>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${f.name}`} onClick={() => remove(f.id)}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      {file ? (
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
          {task === 'shift' && file.subtitles ? <TimeSettings value={time} onChange={setTime} cues={file.subtitles.cues} /> : null}
          {task === 'text' ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                label="Layout"
                value={text.layout}
                onChange={(layout) => setText((o) => ({ ...o, layout }))}
                options={[
                  { value: 'sentences', label: 'Paragraphs' },
                  { value: 'lines', label: 'One line for each subtitle' },
                ]}
              />
              <SwitchField label="Show the times" checked={text.times} onChange={(times) => setText((o) => ({ ...o, times }))} className="self-center" />
              <SwitchField label="Leave out sound descriptions" checked={text.skipSounds} onChange={(skipSounds) => setText((o) => ({ ...o, skipSounds }))} hint="Text such as [music] or (door closes)." />
            </div>
          ) : null}
          <SelectField label="Characters in the file" value={encoding} onChange={setEncoding} options={[{ value: 'auto', label: `Found: ${encodingLabel(file.encoding)}` }, ...ENCODINGS]} hint={file.guessed ? 'The file does not say which one it uses. If letters look wrong, choose another one.' : 'The new file is UTF-8.'} className="max-w-md" />
        </div>
      ) : null}

      {file?.error ? <ErrorNote title="No subtitles in this file" message={file.error} /> : null}
      {error ? <ErrorNote message={error} /> : null}

      {file && output && blob ? (
        <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="me-auto min-w-0 truncate text-[0.9375rem] font-[620]" translate="no">
              {output.name}
            </p>
            <CopyButton value={output.text} size="default" />
            {files.length > 1 ? (
              <Button type="button" onClick={() => void zip()}>
                <FileArchive className="size-4" aria-hidden="true" />
                Download all as ZIP
              </Button>
            ) : null}
            <DownloadButton blob={blob} filename={output.name} variant={files.length > 1 ? 'outline' : 'default'} />
          </div>
          {output.note ? (
            <p className="flex items-start gap-2 text-sm text-pretty">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {output.note}
            </p>
          ) : null}
          {task === 'text' ? <Textarea readOnly value={output.text} rows={14} aria-label="Plain text" className="max-h-[60vh] text-[0.9375rem] leading-relaxed" /> : <CueList cues={output.cues} format={output.format} />}
          {task !== 'text' && output.cues.length > PREVIEW ? (
            <p className="text-sm text-muted-foreground">
              The list shows the first {PREVIEW} of {countOf(output.cues.length, 'line', 'lines')}.
            </p>
          ) : null}
        </div>
      ) : null}

      {files.length > 0 ? (
        <Button type="button" variant="ghost" onClick={clear}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Start again
        </Button>
      ) : null}
    </div>
  )
}
