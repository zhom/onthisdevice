import { useState } from 'react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import type { ArchiveResult } from '@/lib/files/pdf/archival/convert'
import { countOf } from '@/lib/i18n/count'
import { stripExtension } from '@/lib/utils'
import { useJob } from './use-job'

type Standard = '2' | '1' | '3'

const STANDARDS: { value: Standard; label: string; hint: string }[] = [
  { value: '2', label: 'PDF/A-2b', hint: 'Right for most offices, courts and archives. Keeps transparent parts and layers.' },
  { value: '1', label: 'PDF/A-1b', hint: 'The oldest and strictest form. Choose it only when somebody asks for PDF/A-1.' },
  { value: '3', label: 'PDF/A-3b', hint: 'Like PDF/A-2b, but attached files stay in it, for example the data of an e-invoice.' },
]

const REASONS: Record<ArchiveResult['pictures'][number]['reason'], string> = {
  font: 'A font is not in the file or has wrong data.',
  transparency: 'PDF/A-1 allows no transparent parts.',
  picture: 'PDF/A-1 allows no JPEG 2000 pictures.',
  layers: 'PDF/A-1 allows no layers.',
  annotation: 'A note has no stored look.',
  color: 'A special ink color is not described in the file.',
  content: 'The drawing commands break a rule of the standard.',
}

export default function PdfToPdfA() {
  const [file, setFile] = useState<File | null>(null)
  const [standard, setStandard] = useState<Standard>('2')
  const job = useJob<ArchiveResult & { blob: Blob; standard: Standard }>()

  const convert = (pdf: File, to: Standard) =>
    void job.run(async ({ signal, onProgress }) => {
      const { pdfToArchive } = await import('@/lib/files/pdf/archival/browser')
      const out = await pdfToArchive(pdf, Number(to) as 1 | 2 | 3, onProgress, signal)
      return { ...out, standard: to, blob: new Blob([out.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }) }
    }, 'This PDF could not be converted. Use Repair PDF first, then try again.')

  const take = (files: File[]) => {
    job.reset()
    setFile(files[0])
    convert(files[0], standard)
  }
  const choose = (value: string) => {
    setStandard(value as Standard)
    if (file) convert(file, value as Standard)
  }

  const { result, progress, error } = job
  const removed = result?.removed
  return (
    <div className="space-y-4">
      <FileDropzone accept=".pdf,application/pdf" maxSizeMb={300} onFiles={take} title="Drop a PDF here" />

      {progress !== null ? <ProgressPanel label="Making the archive file…" value={progress} sublabel={file?.name} /> : null}
      {error ? <ErrorNote title="No archive file was made" message={error} /> : null}

      {result && file && progress === null ? (
        <ToolPanel
          title={`Your ${STANDARDS.find((s) => s.value === result.standard)?.label ?? 'PDF/A'} file`}
          description={countOf(result.pages, 'page', 'pages')}
          footer={<DownloadButton blob={result.blob} filename={`${stripExtension(file.name)}-pdfa.pdf`} label="Download PDF/A" />}
        >
          <ul className="space-y-2 text-[0.9375rem]">
            {result.pictures.length === 0 ? <li>All pages keep their text and lines.</li> : null}
            {result.fonts > 0 ? <li>Fonts added to the file: {result.fonts}.</li> : null}
            {removed && removed.scripts > 0 ? <li>Scripts were removed. PDF/A allows none.</li> : null}
            {removed && removed.attachments > 0 ? <li>Attached files were removed. PDF/A-3b keeps them.</li> : null}
            {removed && removed.media > 0 ? <li>Sound, video or 3D parts were removed.</li> : null}
            {removed && removed.signatures > 0 ? <li>The digital signature is gone, because the file changed. Sign the PDF/A file again.</li> : null}
          </ul>
          {result.pictures.length > 0 ? (
            <div className="space-y-2">
              <p className="font-[600]">Pages that became pictures, with searchable text behind them: {result.pictures.length}</p>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-sm text-muted-foreground">
                {result.pictures.map((p) => (
                  <li key={p.page}>
                    Page {p.page}: {REASONS[p.reason]} {p.font ? <span translate="no">({p.font})</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </ToolPanel>
      ) : null}

      <ToolPanel title="Which standard?">
        <RadioGroup value={standard} onValueChange={choose} className="gap-4">
          {STANDARDS.map((s) => (
            <div key={s.value} className="flex items-start gap-3">
              <RadioGroupItem id={`pdfa-${s.value}`} value={s.value} className="mt-0.5" />
              <div className="space-y-0.5">
                <Label htmlFor={`pdfa-${s.value}`} translate="no">
                  {s.label}
                </Label>
                <p className="text-sm text-pretty text-muted-foreground">{s.hint}</p>
              </div>
            </div>
          ))}
        </RadioGroup>
      </ToolPanel>
    </div>
  )
}
