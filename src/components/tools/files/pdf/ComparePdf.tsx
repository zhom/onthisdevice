import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDownUp, ChevronLeft, ChevronRight, FileDown } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { countOf } from '@/lib/i18n/count'
import { errorText, isCancel } from '@/lib/files/jobs'
import type { PDFDocumentProxy } from '@/lib/files/pdf/document'
import { cn, formatBytes } from '@/lib/utils'
import { SourceRow, SwitchField } from '../shared/fields'
import type { PairResult } from './compare'
import { PairView } from './PairView'

interface Comparison {
  before: PDFDocumentProxy
  after: PDFDocumentProxy
  pairs: PairResult[]
}

function pairLabel(p: PairResult): string {
  if (p.before === null) return `Page ${p.after} is new`
  if (p.after === null) return `Old page ${p.before} is gone`
  return p.before === p.after ? `Page ${p.after}` : `Page ${p.before}, now ${p.after}`
}

export default function ComparePdf() {
  const [files, setFiles] = useState<File[]>([])
  const [progress, setProgress] = useState<{ label: string; value: number } | null>(null)
  const [result, setResult] = useState<Comparison | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const [at, setAt] = useState(0)
  const [report, setReport] = useState<Blob | null>(null)
  const abort = useRef<AbortController | null>(null)
  const open = useRef<PDFDocumentProxy[]>([])

  const release = useCallback(() => {
    abort.current?.abort()
    for (const doc of open.current) void doc.loadingTask.destroy()
    open.current = []
  }, [])
  useEffect(() => release, [release])

  const compare = async (before: File, after: File) => {
    release()
    const controller = new AbortController()
    abort.current = controller
    setResult(null)
    setReport(null)
    setError(null)
    setAt(0)
    setProgress({ label: 'Reading the pages…', value: 0 })
    let current = before
    try {
      const [{ openDocument }, { comparePdfs }] = await Promise.all([import('@/lib/files/pdf/document'), import('./compare')])
      const docs: PDFDocumentProxy[] = []
      for (const file of [before, after]) {
        current = file
        const doc = await openDocument(file)
        docs.push(doc)
        if (controller.signal.aborted) {
          void doc.loadingTask.destroy()
          return
        }
        open.current.push(doc)
      }
      const pairs = await comparePdfs(docs[0], docs[1], (value) => !controller.signal.aborted && setProgress({ label: 'Comparing the pages…', value: value * 100 }), controller.signal)
      if (controller.signal.aborted) return
      setResult({ before: docs[0], after: docs[1], pairs })
    } catch (err) {
      if (controller.signal.aborted || isCancel(err)) return
      setError(`${current.name}: ${errorText(err, 'A page of this PDF could not be read.')}`)
    }
    setProgress(null)
  }

  const take = (next: File[]) => {
    setFiles(next)
    if (next.length === 2) void compare(next[0], next[1])
    else {
      release()
      setResult(null)
      setError(null)
      setProgress(null)
    }
  }

  const add = (more: File[]) => {
    if (files.length === 2) take(more.slice(0, 2))
    else take([...files, ...more].slice(0, 2))
  }

  const makeReport = async () => {
    if (!result) return
    const controller = new AbortController()
    abort.current = controller
    setProgress({ label: 'Writing the report…', value: 0 })
    try {
      const { writeReport } = await import('./compare')
      setReport(await writeReport(result.before, result.after, [files[0].name, files[1].name], result.pairs, (value) => setProgress({ label: 'Writing the report…', value: value * 100 }), controller.signal))
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The report could not be written.'))
    }
    setProgress(null)
  }

  const changed = result?.pairs.filter((p) => p.changed) ?? []
  const shown = all ? (result?.pairs ?? []) : changed
  const pair = shown[Math.min(at, shown.length - 1)]
  const index = pair ? shown.indexOf(pair) : -1

  return (
    <div className="space-y-4">
      <FileDropzone accept=".pdf,application/pdf" multiple onFiles={add} title={files.length === 1 ? 'Now drop the new version' : 'Drop two PDFs here'} hint="The old version first, then the new one." />
      {files.length > 0 ? (
        <div className="space-y-2">
          {files.map((f, i) => (
            <SourceRow key={`${i}-${f.name}`} name={f.name} facts={`${i === 0 ? 'Old version' : 'New version'}, ${formatBytes(f.size)}`} />
          ))}
          {files.length === 1 ? (
            <p className="text-[0.9375rem] font-[600]" role="status">
              Add the new version to compare.
            </p>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => take([files[1], files[0]])}>
              <ArrowDownUp className="size-4" aria-hidden="true" />
              Swap old and new
            </Button>
          )}
        </div>
      ) : null}

      {progress ? <ProgressPanel label={progress.label} value={progress.value} /> : null}
      {error ? <ErrorNote title="The files were not compared" message={error} /> : null}

      {result ? (
        <>
          <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
            <p className="text-[1.0625rem] font-[680]" role="status">
              {changed.length === 0 ? 'The two files look the same on every page.' : `${countOf(changed.length, 'page', 'pages')} changed, ${countOf(result.pairs.length - changed.length, 'page', 'pages')} the same.`}
            </p>
            {changed.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                {report ? (
                  <DownloadButton blob={report} filename="pdf-changes.pdf" label="Download the report" />
                ) : (
                  <Button type="button" onClick={() => void makeReport()} disabled={progress !== null}>
                    <FileDown className="size-4" aria-hidden="true" />
                    Make a PDF report
                  </Button>
                )}
              </div>
            ) : null}
            <SwitchField
              label="Also list pages without changes"
              checked={all}
              onChange={(v) => {
                setAll(v)
                setAt(0)
              }}
            />
            {shown.length > 1 ? (
              <ul className="flex max-h-48 flex-wrap gap-1 overflow-y-auto" aria-label="Pages">
                {shown.map((p, i) => (
                  <li key={`${p.before}-${p.after}`}>
                    <button
                      type="button"
                      aria-current={i === index ? 'page' : undefined}
                      onClick={() => setAt(i)}
                      className={cn('cursor-pointer rounded-md px-3 py-2 text-sm font-[600] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring', i === index ? 'bg-foreground text-background' : 'bg-background hover:bg-muted')}
                    >
                      {pairLabel(p)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {pair ? (
            <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="t-h3">{pairLabel(pair)}</h2>
                  {pair.before && pair.after ? (
                    <p className="num text-sm text-muted-foreground">
                      {countOf(pair.boxes.length, 'changed area', 'changed areas')}, {countOf(pair.added, 'word', 'words')} added, {countOf(pair.removed, 'word', 'words')} removed
                    </p>
                  ) : null}
                </div>
                <div className="flex">
                  <Button type="button" variant="ghost" size="icon" aria-label="Previous page" disabled={index <= 0} onClick={() => setAt(index - 1)}>
                    <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label="Next page" disabled={index >= shown.length - 1} onClick={() => setAt(index + 1)}>
                    <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <PairView key={`${pair.before}-${pair.after}`} before={result.before} after={result.after} pair={pair} />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
