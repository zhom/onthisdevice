import { useState } from 'react'
import { Scissors } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { humanPdfError } from '@/components/tools/pdf/pdf-pages-core'
import { Button } from '@/components/ui/button'
import { UserError } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { formatBytes, stripExtension } from '@/lib/utils'
import { NumberField, SourceRow } from '../shared/fields'
import { useJob } from './use-job'

interface Part {
  name: string
  from: number
  to: number
  blob: Blob
  over: boolean
}

interface Made {
  parts: Part[]
  zip: Blob | null
}

const COMMON = [5, 10, 20, 25]

export default function SplitPdfBySize() {
  const [file, setFile] = useState<File | null>(null)
  const [limit, setLimit] = useState(10)
  const job = useJob<Made>()

  const split = (pdf: File) =>
    void job.run(async ({ signal, onProgress }) => {
      const [lib, { splitBySize }, { zipSync }] = await Promise.all([import('pdf-lib'), import('@/lib/files/pdf/split-size'), import('fflate')])
      let parts
      try {
        // A MB counts as 1,000,000 bytes, so the parts also fit where it counts as 1,048,576.
        parts = await splitBySize(lib, new Uint8Array(await pdf.arrayBuffer()), limit * 1_000_000, onProgress, signal)
      } catch (err) {
        if (signal.aborted) throw err
        throw new UserError(humanPdfError(err, pdf.name))
      }
      const stem = stripExtension(pdf.name)
      const digits = String(parts.length).length
      const named = parts.map((p, i) => ({ ...p, name: `${stem}-part-${String(i + 1).padStart(digits, '0')}.pdf` }))
      const zip = named.length > 1 ? new Blob([zipSync(Object.fromEntries(named.map((p) => [p.name, p.bytes])), { level: 0 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }) : null
      return { zip, parts: named.map(({ bytes, ...p }) => ({ ...p, blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }) })) }
    }, 'This PDF could not be split.')

  const { result, progress, error } = job
  const over = result?.parts.filter((p) => p.over) ?? []
  return (
    <div className="space-y-4">
      <FileDropzone
        accept=".pdf,application/pdf"
        maxSizeMb={500}
        onFiles={(files) => {
          job.reset()
          setFile(files[0])
        }}
        title="Drop a PDF here"
      />

      {file ? <SourceRow name={file.name} facts={formatBytes(file.size)} /> : null}

      <ToolPanel
        title="Largest size of a part"
        footer={
          <Button type="button" disabled={!file || progress !== null} onClick={() => file && split(file)}>
            <Scissors className="size-4" aria-hidden="true" />
            Split into parts of up to {limit} MB
          </Button>
        }
      >
        <div className="flex flex-wrap items-end gap-3">
          <NumberField label="Megabytes" value={limit} onChange={setLimit} min={0.1} max={500} step="any" suffix="MB" className="w-40" />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Common limits">
            {COMMON.map((v) => (
              <Button key={v} type="button" variant={limit === v ? 'default' : 'outline'} aria-pressed={limit === v} onClick={() => setLimit(v)}>
                {v} MB
              </Button>
            ))}
          </div>
        </div>
      </ToolPanel>

      {progress !== null ? <ProgressPanel label="Splitting the PDF…" value={progress} /> : null}
      {error ? <ErrorNote title="The PDF was not split" message={error} /> : null}

      {result && file && progress === null ? (
        <ToolPanel
          title={result.parts.length === 1 && over.length === 0 ? 'The PDF is already small enough' : countOf(result.parts.length, 'part', 'parts')}
          footer={result.zip ? <DownloadButton blob={result.zip} filename={`${stripExtension(file.name)}-parts.zip`} label="Download all (ZIP)" /> : undefined}
        >
          {over.length > 0 ? (
            <p className="text-[0.9375rem] text-pretty">
              A single page is above the limit: {over.map((p) => p.from).join(', ')}. Make the file smaller with <a href="/compress-pdf" className="underline underline-offset-4">Compress PDF</a>, then split it.
            </p>
          ) : null}
          <ul className="space-y-2">
            {result.parts.map((p) => (
              <li key={p.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-background p-3">
                <div className="min-w-0">
                  <p className="truncate font-[600]" translate="no">
                    {p.name}
                  </p>
                  <p className="num text-sm text-muted-foreground">{p.from === p.to ? `Page ${p.from}` : `Pages ${p.from} to ${p.to}`}</p>
                </div>
                <DownloadButton blob={p.blob} filename={p.name} variant={result.zip ? 'secondary' : 'default'} />
              </li>
            ))}
          </ul>
        </ToolPanel>
      ) : null}
    </div>
  )
}
