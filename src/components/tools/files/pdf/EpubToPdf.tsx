import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import type { BookOptions, PdfOut } from '@/lib/files/pdf/web/convert'
import { countOf } from '@/lib/i18n/count'
import { stripExtension } from '@/lib/utils'
import { MoreOptions, RangeField, SelectField, SwitchField } from '../shared/fields'
import { PageView } from './PageView'
import { mm, paperOf, PAPERS, type PaperId } from './paper'
import { useJob } from './use-job'

interface Settings {
  paper: PaperId
  textSize: number
  margin: number
  font: BookOptions['font']
  own: boolean
  pageNumbers: boolean
}

const BOOK_PAPERS = PAPERS.filter((p) => !['legal', 'a3', 'tabloid'].includes(p.value))
const START: Settings = { paper: 'a5', textSize: 11, margin: 15, font: 'book', own: true, pageNumbers: true }

export default function EpubToPdf() {
  const [file, setFile] = useState<File | null>(null)
  const [settings, setSettings] = useState(START)
  const [used, setUsed] = useState('')
  const job = useJob<PdfOut & { author: string; chapters: number }>()
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings((s) => ({ ...s, [key]: value }))

  const convert = (book: File) => {
    setUsed(JSON.stringify(settings))
    const { w, h } = paperOf(settings.paper)
    void job.run(async ({ signal, onProgress }) => {
      const { epubToPdf } = await import('@/lib/files/pdf/web/convert')
      return epubToPdf(book, { paper: { width: w, height: h, margin: mm(settings.margin) }, textSize: settings.textSize, font: settings.font, plain: !settings.own, pageNumbers: settings.pageNumbers }, onProgress, signal)
    }, 'This book could not be converted. It may be damaged.')
  }
  const take = (files: File[]) => {
    job.reset()
    setFile(files[0])
    convert(files[0])
  }

  const { result, progress, error } = job
  const changed = file !== null && progress === null && used !== JSON.stringify(settings)
  return (
    <div className="space-y-4">
      <FileDropzone accept=".epub,application/epub+zip" maxSizeMb={300} onFiles={take} title="Drop an EPUB book here" />

      {progress !== null ? <ProgressPanel label="Setting the pages…" value={progress} sublabel={file?.name} /> : null}
      {error ? <ErrorNote title="The book was not converted" message={error} /> : null}

      {result && file && progress === null ? (
        <ToolPanel
          title={<span translate="no">{result.title || file.name}</span>}
          description={countOf(result.pages, 'page', 'pages')}
          footer={
            <>
              <DownloadButton blob={result.blob} filename={`${stripExtension(file.name)}.pdf`} label="Download PDF" />
              {changed ? (
                <Button type="button" variant="outline" onClick={() => convert(file)}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Convert again with these settings
                </Button>
              ) : null}
            </>
          }
        >
          <PageView blob={result.blob} />
          {result.missing.length > 0 ? <p className="text-sm text-muted-foreground">Files that the book names but does not contain: {result.missing.length}.</p> : null}
        </ToolPanel>
      ) : null}

      <ToolPanel title="Pages">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Page size" value={settings.paper} onChange={(v) => set('paper', v)} options={BOOK_PAPERS} />
          <SelectField
            label="Font"
            value={settings.font}
            onChange={(v) => set('font', v)}
            options={[
              { value: 'book', label: 'As in the book' },
              { value: 'serif', label: 'Times (serif)' },
              { value: 'sans', label: 'Helvetica (sans serif)' },
            ]}
          />
          <RangeField label="Text size" value={settings.textSize} onChange={(v) => set('textSize', v)} min={7} max={20} step={0.5} format={(v) => `${v}\u00a0pt`} />
          <RangeField label="Margin" value={settings.margin} onChange={(v) => set('margin', v)} min={5} max={35} format={(v) => `${v}\u00a0mm`} />
        </div>
        <MoreOptions>
          <SwitchField label="Use the design of the book" checked={settings.own} onChange={(v) => set('own', v)} hint="Turn it off when the text is hard to read or the spaces look wrong." />
          <SwitchField label="Page numbers" checked={settings.pageNumbers} onChange={(v) => set('pageNumbers', v)} />
        </MoreOptions>
      </ToolPanel>
    </div>
  )
}
