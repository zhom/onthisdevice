import { useState } from 'react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import type { Damage, Repaired } from '@/lib/files/pdf/repair'
import { formatBytes, stripExtension } from '@/lib/utils'
import { PageView } from './PageView'
import { useJob } from './use-job'

const FOUND: Record<Damage, string> = {
  start: 'Other data stood before the start of the PDF. It is gone now.',
  end: 'The end of the file is missing. The download or the copy probably stopped too early.',
  table: 'The table that says where each part is was missing or wrong. It is new now.',
  catalog: 'The entry that leads to the pages was missing. It is new now.',
  pages: 'The list of pages had gaps. It was built again from the pages in the file.',
}

export default function RepairPdf() {
  const [file, setFile] = useState<File | null>(null)
  const job = useJob<Repaired & { blob: Blob }>()

  const take = (files: File[]) => {
    const pdf = files[0]
    job.reset()
    setFile(pdf)
    void job.run(async ({ onProgress }) => {
      const [lib, { repairPdf }, { openDocument, closeDocument }] = await Promise.all([import('pdf-lib'), import('@/lib/files/pdf/repair'), import('@/lib/files/pdf/document')])
      const bytes = new Uint8Array(await pdf.arrayBuffer())
      onProgress(0.3)
      await new Promise((resolve) => setTimeout(resolve, 30))
      const out = repairPdf(lib, bytes)
      onProgress(0.8)
      const blob = new Blob([out.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
      // The result counts only when a reader opens it.
      await closeDocument(await openDocument(blob))
      return { ...out, blob }
    }, 'This file is damaged too much. No page of it could be saved.')
  }

  const { result, progress, error } = job
  const fine = result && result.damage.length === 0 && result.lost === 0 && result.partial === 0
  return (
    <div className="space-y-4">
      <FileDropzone accept=".pdf,application/pdf" maxSizeMb={300} onFiles={take} title="Drop the damaged PDF here" />

      {progress !== null ? <ProgressPanel label="Looking for readable parts…" value={progress} sublabel={file?.name} /> : null}
      {error ? <ErrorNote title="The PDF was not repaired" message={error} /> : null}

      {result && file && progress === null ? (
        <ToolPanel
          title={fine ? 'This PDF is not damaged' : `Pages saved: ${result.pages}`}
          description={fine ? 'All parts are readable and in their place. If a program does not open the file, try this new copy.' : undefined}
          footer={<DownloadButton blob={result.blob} filename={`${stripExtension(file.name)}-repaired.pdf`} label="Download repaired PDF" />}
        >
          {fine ? null : (
            <ul className="space-y-2 text-[0.9375rem]">
              {result.damage.map((d) => (
                <li key={d}>{FOUND[d]}</li>
              ))}
              {result.partial > 0 ? <li>Parts of which only the start was readable: {result.partial}. Text or a picture can end too early.</li> : null}
              {result.lost > 0 ? <li>Parts that were not readable: {result.lost}.</li> : null}
              {result.empty.length > 0 ? <li>Pages without any content: {result.empty.slice(0, 40).join(', ')}.</li> : null}
            </ul>
          )}
          <PageView blob={result.blob} />
          <p className="num text-sm text-muted-foreground">
            {formatBytes(file.size)} → {formatBytes(result.blob.size)}
          </p>
        </ToolPanel>
      ) : null}
    </div>
  )
}
