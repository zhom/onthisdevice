import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { humanPdfError } from '@/components/tools/pdf/pdf-pages-core'
import { Button } from '@/components/ui/button'
import { UserError } from '@/lib/files/jobs'
import type { Booklet } from '@/lib/files/pdf/booklet'
import { stripExtension } from '@/lib/utils'
import { MoreOptions, RangeField, SelectField } from '../shared/fields'
import { PageView } from './PageView'
import { homePaper, mm, paperOf, PAPERS, type PaperId } from './paper'
import { useJob } from './use-job'

type Printer = 'short' | 'long' | 'one'

interface Settings {
  paper: PaperId
  printer: Printer
  spine: 'left' | 'right'
  part: '0' | '1' | '2' | '4' | '5' | '8'
  margin: number
  fold: number
}

interface Made extends Omit<Booklet, 'files'> {
  files: { kind: 'all' | 'fronts' | 'backs'; blob: Blob }[]
  printer: Printer
}

const SHEETS = PAPERS.filter((p) => !['a6', 'trade'].includes(p.value))

export default function PdfBooklet() {
  const [file, setFile] = useState<File | null>(null)
  const [settings, setSettings] = useState<Settings>({ paper: 'a4', printer: 'short', spine: 'left', part: '0', margin: 7, fold: 5 })
  const [used, setUsed] = useState('')
  const job = useJob<Made>()
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings((s) => ({ ...s, [key]: value }))

  const make = (pdf: File, chosen: Settings) => {
    setUsed(JSON.stringify(chosen))
    const { w, h } = paperOf(chosen.paper)
    void job.run(async ({ onProgress }) => {
      const [lib, { makeBooklet }] = await Promise.all([import('pdf-lib'), import('@/lib/files/pdf/booklet')])
      try {
        const out = await makeBooklet(
          lib,
          new Uint8Array(await pdf.arrayBuffer()),
          { paper: { w, h }, sheetsPerPart: Number(chosen.part), rightToLeft: chosen.spine === 'right', margin: mm(chosen.margin), fold: mm(chosen.fold), longEdge: chosen.printer === 'long', separate: chosen.printer === 'one' },
          onProgress,
        )
        return { ...out, printer: chosen.printer, files: out.files.map((f) => ({ kind: f.kind, blob: new Blob([f.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }) })) }
      } catch (err) {
        throw err instanceof UserError ? err : new UserError(humanPdfError(err, pdf.name))
      }
    }, 'The booklet could not be made.')
  }
  const take = (files: File[]) => {
    const chosen = file ? settings : { ...settings, paper: homePaper() }
    setSettings(chosen)
    job.reset()
    setFile(files[0])
    make(files[0], chosen)
  }

  const { result, progress, error } = job
  const stem = stripExtension(file?.name ?? 'document')
  const changed = result !== null && progress === null && used !== JSON.stringify(settings)
  return (
    <div className="space-y-4">
      <FileDropzone accept=".pdf,application/pdf" maxSizeMb={300} onFiles={take} title="Drop a PDF here" />

      {progress !== null ? <ProgressPanel label="Putting the pages in order…" value={progress} sublabel={file?.name} /> : null}
      {error ? <ErrorNote title="No booklet was made" message={error} /> : null}

      {result && file && progress === null ? (
        <ToolPanel
          title="Your booklet"
          description={result.blank > 0 ? `Sheets of paper: ${result.sheets.length}. Empty pages at the end: ${result.blank}, because each sheet has 4 pages.` : `Sheets of paper: ${result.sheets.length}.`}
          footer={
            <>
              {result.files.map((f) => (
                <DownloadButton key={f.kind} blob={f.blob} filename={`${stem}-${f.kind === 'all' ? 'booklet' : f.kind}.pdf`} label={f.kind === 'all' ? 'Download booklet' : f.kind === 'fronts' ? 'Download front sides' : 'Download back sides'} variant={f.kind === 'backs' ? 'outline' : 'default'} />
              ))}
              {changed ? (
                <Button type="button" variant="outline" onClick={() => make(file, settings)}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Make it again with these settings
                </Button>
              ) : null}
            </>
          }
        >
          <PageView blob={result.files[0].blob} caption={(page, pages) => (result.printer === 'one' ? `Sheet ${page} of ${pages}, front` : page % 2 === 1 ? `Sheet ${(page + 1) / 2}, front` : `Sheet ${page / 2}, back`)} />
          <p className="text-[0.9375rem] text-pretty">
            {result.printer === 'one'
              ? 'Print the front sides first. Put the stack back into the printer with the empty side up, then print the back sides. Try it with one sheet.'
              : result.printer === 'short'
                ? 'Print on both sides at 100% (actual size), and choose “flip on short edge”. Then fold the stack in the middle.'
                : 'Print on both sides at 100% (actual size), and choose “flip on long edge”. Then fold the stack in the middle.'}
          </p>
        </ToolPanel>
      ) : null}

      <ToolPanel title="Paper and printer">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Paper in the printer" value={settings.paper} onChange={(v) => set('paper', v)} options={SHEETS} hint="Each page gets half of a sheet." />
          <SelectField
            label="Your printer"
            value={settings.printer}
            onChange={(v) => set('printer', v)}
            options={[
              { value: 'short', label: 'Both sides, flips on the short edge' },
              { value: 'long', label: 'Both sides, flips on the long edge' },
              { value: 'one', label: 'One side only' },
            ]}
          />
          <SelectField
            label="Reading direction"
            value={settings.spine}
            onChange={(v) => set('spine', v)}
            options={[
              { value: 'left', label: 'Left to right' },
              { value: 'right', label: 'Right to left (Arabic, Hebrew, manga)' },
            ]}
          />
          <SelectField
            label="Fold together"
            value={settings.part}
            onChange={(v) => set('part', v)}
            options={[
              { value: '0', label: 'All sheets' },
              { value: '1', label: '1 sheet (4 pages)' },
              { value: '2', label: '2 sheets (8 pages)' },
              { value: '4', label: '4 sheets (16 pages)' },
              { value: '5', label: '5 sheets (20 pages)' },
              { value: '8', label: '8 sheets (32 pages)' },
            ]}
            hint="Above about 60 pages, make several parts and sew or glue them."
          />
        </div>
        <MoreOptions>
          <div className="grid gap-5 sm:grid-cols-2">
            <RangeField label="Outer margin" value={settings.margin} onChange={(v) => set('margin', v)} min={0} max={25} format={(v) => `${v}\u00a0mm`} />
            <RangeField label="Space at the fold" value={settings.fold} onChange={(v) => set('fold', v)} min={0} max={25} format={(v) => `${v}\u00a0mm`} />
          </div>
        </MoreOptions>
      </ToolPanel>
    </div>
  )
}
