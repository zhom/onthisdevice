import { useEffect, useRef, useState } from 'react'
import { Merge } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileChips } from '@/components/shared/FileChips'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import type { MergeResult, MergeWish } from '@/lib/files/csv/merge'
import { DELIMITERS } from '@/lib/files/csv/records'
import type { CsvRequest, CsvResponse } from '@/lib/files/csv/worker'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { MoreOptions, SelectField, SwitchField } from '../shared/fields'
import { CSV_ACCEPT } from './CsvSettings'
import { spawnCsv } from './useCsv'

export default function MergeCsv() {
  const [files, setFiles] = useState<File[]>([])
  const [wish, setWish] = useState<MergeWish>({ header: true, source: false, skipDuplicates: false, delimiter: ',' })
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<MergeResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const update = (next: File[]) => {
    setFiles(next)
    setResult(null)
    setError(null)
  }
  const set = (patch: Partial<MergeWish>) => {
    setWish((w) => ({ ...w, ...patch }))
    setResult(null)
  }

  const run = async () => {
    const controller = new AbortController()
    abort.current = controller
    setProgress(0)
    setResult(null)
    setError(null)
    try {
      const out = await runJob<CsvRequest, CsvResponse>(spawnCsv, { type: 'merge', files: files.map((file) => ({ name: file.name, file })), wish }, { signal: controller.signal, onProgress: (f) => setProgress(f * 100) })
      if (out.type === 'merged') setResult(out.merged)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'A file could not be read. It may have moved or changed. Add it again.'))
    }
    setProgress(null)
  }

  const busy = progress !== null
  return (
    <div className="space-y-4">
      <FileDropzone accept={CSV_ACCEPT} multiple onFiles={(more) => update([...files, ...more])} title="Drop CSV files here" hint="They can have different columns, delimiters and encodings." disabled={busy} />
      <FileChips
        files={files}
        onRemove={busy ? undefined : (i) => update(files.filter((_, n) => n !== i))}
        onReorder={
          busy
            ? undefined
            : (from, to) => {
                const next = [...files]
                next.splice(to, 0, ...next.splice(from, 1))
                update(next)
              }
        }
      />
      {files.length > 0 ? (
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
          <SwitchField label="The first row has the column names" checked={wish.header} onChange={(header) => set({ header })} hint={wish.header ? 'Columns with the same name go together, in any order. The names appear once.' : 'Columns go together by their position.'} disabled={busy} />
          <SwitchField label="Add a column with the file name" checked={wish.source} onChange={(source) => set({ source })} disabled={busy} />
          <SwitchField label="Leave out repeated rows" checked={wish.skipDuplicates} onChange={(skipDuplicates) => set({ skipDuplicates })} hint="A row goes when all its cells are the same as in an earlier row." disabled={busy} />
          <MoreOptions>
            <SelectField
              label="Between the cells of the new file"
              value={wish.delimiter === '\t' ? 'tab' : wish.delimiter}
              onChange={(v) => set({ delimiter: (v === 'tab' ? '\t' : v) as MergeWish['delimiter'] })}
              options={DELIMITERS.map((d) => ({ value: d.value === '\t' ? 'tab' : d.value, label: d.label }))}
              hint="Excel in many European countries expects a semicolon."
              className="max-w-md"
              disabled={busy}
            />
          </MoreOptions>
          <Button type="button" onClick={() => void run()} disabled={busy || files.length < 2}>
            <Merge className="size-4" aria-hidden="true" />
            Merge {countOf(files.length, 'file', 'files')}
          </Button>
        </div>
      ) : null}
      {busy ? (
        <div className="space-y-2">
          <ProgressPanel label="Merging…" value={progress} />
          <Button type="button" variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="The files were not merged" message={error} /> : null}
      {result ? (
        <div className="space-y-3 rounded-xl bg-card p-4 sm:p-5">
          <p className="num text-[1.0625rem] font-[680]" role="status">
            {countOf(result.rows, 'row', 'rows')}, {countOf(result.columns.length, 'column', 'columns')}
          </p>
          {wish.header ? (
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]" translate="no">
              {result.columns.slice(0, 40).join(', ')}
            </p>
          ) : null}
          {result.duplicates > 0 ? <p className="text-sm">{countOf(result.duplicates, 'repeated row', 'repeated rows')} left out.</p> : null}
          <DownloadButton blob={result.blob} filename={wish.delimiter === '\t' ? 'merged.tsv' : 'merged.csv'} label="Download the file" />
        </div>
      ) : null}
    </div>
  )
}
