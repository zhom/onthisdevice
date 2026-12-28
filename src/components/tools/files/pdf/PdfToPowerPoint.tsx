import { useEffect, useRef, useState } from 'react'
import { Info, Presentation } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { countOf } from '@/lib/i18n/count'
import { errorText, isCancel } from '@/lib/files/jobs'
import { formatBytes, stripExtension } from '@/lib/utils'
import { SelectField, SourceRow } from '../shared/fields'
import type { SlidesResult, TextMode } from './to-slides'

const MODES = [
  { value: 'edit', label: 'Text you can edit' },
  { value: 'exact', label: 'Exact picture of the page' },
] as const
const MODE_HINT: Record<TextMode, string> = {
  edit: 'Text becomes text boxes. The rest of the page is a picture behind them.',
  exact: 'Each slide looks like the page. You can search and copy the text, but not see a change to it.',
}
const DPI = [
  { value: '110', label: 'Screen (110 DPI)' },
  { value: '160', label: 'Sharp (160 DPI)' },
  { value: '250', label: 'Print (250 DPI)' },
] as const

export default function PdfToPowerPoint() {
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<TextMode>('edit')
  const [dpi, setDpi] = useState<(typeof DPI)[number]['value']>('160')
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<SlidesResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const convert = async () => {
    if (!file) return
    const controller = new AbortController()
    abort.current = controller
    setProgress(0)
    setError(null)
    setResult(null)
    try {
      const { pdfToSlides } = await import('./to-slides')
      const out = await pdfToSlides(file, { mode, dpi: Number(dpi) }, (f) => setProgress(f * 100), controller.signal)
      if (!controller.signal.aborted) setResult(out)
    } catch (err) {
      if (!isCancel(err) && !controller.signal.aborted) setError(errorText(err, 'A page of this PDF could not be read. Try to print it to a new PDF first.'))
    }
    setProgress(null)
  }

  const busy = progress !== null
  const only = result?.picturesOnly.length ?? 0
  return (
    <div className="space-y-4">
      <FileDropzone
        accept=".pdf,application/pdf"
        onFiles={(files) => {
          abort.current?.abort()
          setFile(files[0] ?? null)
          setResult(null)
          setError(null)
        }}
        title="Drop a PDF here"
        hint="Each page becomes one slide."
        disabled={busy}
      />
      {file ? (
        <>
          <SourceRow name={file.name} facts={formatBytes(file.size)} />
          <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Slides with" value={mode} onChange={setMode} options={MODES} hint={MODE_HINT[mode]} disabled={busy} />
              <SelectField label="Picture quality" value={dpi} onChange={setDpi} options={DPI} hint="Higher values make a larger file." disabled={busy} />
            </div>
            <Button type="button" onClick={() => void convert()} disabled={busy}>
              <Presentation className="size-4" aria-hidden="true" />
              Convert to PowerPoint
            </Button>
          </div>
        </>
      ) : null}
      {busy ? (
        <div className="space-y-2">
          <ProgressPanel label="Making the slides…" value={progress} />
          <Button type="button" variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="The PDF was not converted" message={error} /> : null}
      {result && file ? (
        <div className="space-y-3 rounded-xl bg-card p-4 sm:p-5">
          <p className="text-[0.9375rem] font-[620]" role="status">
            {countOf(result.slides, 'slide', 'slides')}, {countOf(result.textBoxes, 'text box', 'text boxes')}
          </p>
          {only > 0 ? (
            <p className="flex items-start gap-2 text-sm text-pretty">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                {countOf(only, 'page has', 'pages have')} no text layer, as in a scan, so the slide is a picture. Run <a href="/ocr-pdf" className="underline underline-offset-4">OCR PDF</a> on the file to read its text.
              </span>
            </p>
          ) : null}
          <DownloadButton blob={result.blob} filename={`${stripExtension(file.name)}.pptx`} label="Download the PPTX" />
        </div>
      ) : null}
    </div>
  )
}
