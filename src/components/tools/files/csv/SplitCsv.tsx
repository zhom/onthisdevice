import { useEffect, useRef, useState } from 'react'
import { Download, FileArchive, Split } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import type { CsvPart, SplitWish } from '@/lib/files/csv/split'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { downloadBlob, formatBytes, stripExtension } from '@/lib/utils'
import { spawnArchive } from '../archive/useArchive'
import { NumberField, SelectField, SourceRow } from '../shared/fields'
import { CSV_ACCEPT, CsvSettings } from './CsvSettings'
import { useCsv } from './useCsv'

const TYPES = [
  { value: 'files', label: 'A number of files' },
  { value: 'rows', label: 'Rows in each file' },
  { value: 'size', label: 'Size of each file' },
  { value: 'column', label: 'The values in a column' },
] as const
type WishType = SplitWish['type']
const SHOWN = 100

export default function SplitCsv() {
  const { state, options, open, ask, setHeader } = useCsv()
  const [type, setType] = useState<WishType>('files')
  const [count, setCount] = useState(2)
  const [rows, setRows] = useState(10_000)
  const [megabytes, setMegabytes] = useState(10)
  const [column, setColumn] = useState('0')
  const [parts, setParts] = useState<CsvPart[]>([])
  const [progress, setProgress] = useState<{ label: string; value: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const wish: SplitWish = type === 'files' ? { type, count } : type === 'rows' ? { type, rows } : type === 'size' ? { type, bytes: megabytes * 1_000_000 } : { type, column: Number(column) }

  const run = async () => {
    if (state.type !== 'open') return
    setParts([])
    setError(null)
    setProgress({ label: 'Splitting…', value: 0 })
    try {
      const out = await ask({ type: 'split', base: stripExtension(state.file.name), header: state.header, wish }, (value) => setProgress({ label: 'Splitting…', value: value * 100 }))
      if (out.type === 'parts') setParts(out.parts)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The file could not be split. It may have changed after you opened it. Open it again.'))
    }
    setProgress(null)
  }

  const zip = async () => {
    const controller = new AbortController()
    abort.current = controller
    setProgress({ label: 'Making the ZIP…', value: 0 })
    try {
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', level: 6, inputs: parts.map((p) => ({ path: p.name, file: p.blob, modified: Date.now() })) }, { signal: controller.signal, onProgress: (value) => setProgress({ label: 'Making the ZIP…', value: value * 100 }) })
      if (out.type === 'blob' && state.type === 'open') downloadBlob(out.blob, `${stripExtension(state.file.name)}-split.zip`)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The ZIP could not be made.'))
    }
    setProgress(null)
  }

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setParts([])
  }
  const busy = progress !== null
  const names = state.type === 'open' ? Array.from({ length: state.info.columns }, (_, i) => ({ value: String(i), label: state.header ? state.info.firstRow[i]?.trim() || `Column ${i + 1}` : `Column ${i + 1}` })) : []

  return (
    <div className="space-y-4">
      <FileDropzone
        accept={CSV_ACCEPT}
        onFiles={(f) => {
          if (!f[0]) return
          setParts([])
          setError(null)
          setColumn('0')
          void open(f[0])
        }}
        title="Drop a CSV file here"
        hint="Files of several GB are fine."
        disabled={busy}
      />
      {state.type === 'opening' ? <ProgressPanel label="Counting the rows…" value={state.progress * 100} /> : null}
      {state.type === 'failed' ? <ErrorNote title="The file did not open" message={state.message} /> : null}
      {state.type === 'open' ? (
        <>
          <SourceRow name={state.file.name} facts={[formatBytes(state.file.size), countOf(state.info.records - (state.header ? 1 : 0), 'row', 'rows'), countOf(state.info.columns, 'column', 'columns')].join(', ')} />
          <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Split by" value={type} onChange={change(setType)} options={TYPES} disabled={busy} />
              {type === 'files' ? <NumberField label="Number of files" value={count} onChange={change((v: number) => setCount(Math.round(v)))} min={2} max={2000} disabled={busy} /> : null}
              {type === 'rows' ? <NumberField label="Rows in each file" value={rows} onChange={change((v: number) => setRows(Math.round(v)))} min={1} hint="Excel opens at most 1,048,576 rows." disabled={busy} /> : null}
              {type === 'size' ? <NumberField label="Largest size" value={megabytes} onChange={change(setMegabytes)} min={0.01} step="any" suffix="MB" disabled={busy} /> : null}
              {type === 'column' ? <SelectField label="Column" value={column} onChange={change(setColumn)} options={names} hint="Each different value gets a file." disabled={busy} /> : null}
            </div>
            <CsvSettings info={state.info} options={options} header={state.header} onHeader={change(setHeader)} onOptions={change((o) => void open(state.file, o))} disabled={busy} />
            <Button type="button" onClick={() => void run()} disabled={busy}>
              <Split className="size-4" aria-hidden="true" />
              Split the file
            </Button>
          </div>
        </>
      ) : null}
      {progress ? <ProgressPanel label={progress.label} value={progress.value} /> : null}
      {error ? <ErrorNote title="The file was not split" message={error} /> : null}
      {parts.length > 0 ? (
        <div className="space-y-3 rounded-xl bg-card py-4">
          <div className="flex flex-wrap items-center gap-3 px-4 sm:px-5">
            <p className="num me-auto text-[0.9375rem] font-[620]" role="status">
              {countOf(parts.length, 'file', 'files')}
              {state.type === 'open' && state.header ? ', each with the column names' : ''}
            </p>
            <Button type="button" onClick={() => void zip()} disabled={busy}>
              <FileArchive className="size-4" aria-hidden="true" />
              Download all as ZIP
            </Button>
          </div>
          <ul aria-label="Files">
            {parts.slice(0, SHOWN).map((p) => (
              <li key={p.name} className="flex items-center gap-2 py-0.5 ps-4 pe-2 sm:ps-5 sm:pe-3">
                <span className="min-w-0 flex-1 truncate text-[0.9375rem]" translate="no" title={p.name}>
                  {p.name}
                </span>
                <span className="num shrink-0 text-[0.8125rem] text-muted-foreground">
                  {countOf(p.rows, 'row', 'rows')}, {formatBytes(p.blob.size)}
                </span>
                <Button type="button" variant="ghost" size="icon" aria-label={`Download ${p.name}`} onClick={() => downloadBlob(p.blob, p.name)}>
                  <Download className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          {parts.length > SHOWN ? <p className="px-4 text-sm text-muted-foreground sm:px-5">The list shows the first {SHOWN}. The ZIP has all of them.</p> : null}
        </div>
      ) : null}
    </div>
  )
}
