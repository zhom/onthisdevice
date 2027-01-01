import { useId, useState } from 'react'
import { FileDown, RotateCcw } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { UserError } from '@/lib/files/jobs'
import type { PdfOut } from '@/lib/files/pdf/web/convert'
import { countOf } from '@/lib/i18n/count'
import { stripExtension } from '@/lib/utils'
import { pathOf } from '../shared/dropped-folders'
import { MoreOptions, RangeField, SelectField, SwitchField } from '../shared/fields'
import { PageView } from './PageView'
import { homePaper, mm, paperOf, PAPERS, type PaperId } from './paper'
import { useJob } from './use-job'

interface Settings {
  paper: PaperId
  turned: 'portrait' | 'landscape'
  margin: number
  width: 'paper' | '1024' | '1280' | '1600'
  print: boolean
  pageNumbers: boolean
}

const ACCEPT = '.html,.htm,.xhtml,.mhtml,.mht,.zip,.css,.png,.jpg,.jpeg,.gif,.webp,.avif,.svg,.bmp,.ico,.woff,.woff2,.ttf,.otf,text/html'
const PAGE = /\.(?:x?html?|mht(?:ml)?|zip)$/i

export default function HtmlToPdf() {
  const codeId = useId()
  const [files, setFiles] = useState<File[]>([])
  const [code, setCode] = useState('')
  const [settings, setSettings] = useState<Settings>(() => ({ paper: 'a4', turned: 'portrait', margin: 12, width: 'paper', print: true, pageNumbers: false }))
  const [used, setUsed] = useState('')
  const job = useJob<PdfOut>()
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings((s) => ({ ...s, [key]: value }))

  const convert = (list: File[], chosen: Settings = settings) => {
    setUsed(JSON.stringify(chosen))
    const { w, h } = paperOf(chosen.paper)
    const [width, height] = chosen.turned === 'landscape' ? [h, w] : [w, h]
    void job.run(async ({ signal, onProgress }) => {
      const { pagesToPdf, readPages } = await import('@/lib/files/pdf/web/convert')
      const pages = await readPages(list.map(pathOf))
      if (pages.length === 0) throw new UserError('Add the HTML file too. These are only parts of a page.')
      return pagesToPdf(pages, { paper: { width, height, margin: mm(chosen.margin), layoutWidth: chosen.width === 'paper' ? undefined : Number(chosen.width) }, print: chosen.print, pageNumbers: chosen.pageNumbers }, onProgress, signal)
    }, 'This page could not be converted. Save it again in the browser, and try the new file.')
  }

  const take = (more: File[]) => {
    // Pictures and styles can come after the page. A new page starts again.
    const list = more.some((f) => PAGE.test(f.name)) ? more : [...files, ...more]
    const first = files.length === 0 && !result
    const chosen = first ? { ...settings, paper: homePaper() } : settings
    if (first) setSettings(chosen)
    setFiles(list)
    convert(list, chosen)
  }

  const { result, progress, error } = job
  const changed = files.length > 0 && progress === null && result !== null && used !== JSON.stringify(settings)
  const name = stripExtension(files.find((f) => PAGE.test(f.name))?.name ?? 'page')
  return (
    <div className="space-y-4">
      <Tabs defaultValue="files">
        <TabsList>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="code" className="whitespace-nowrap">HTML code</TabsTrigger>
        </TabsList>
        <TabsContent value="files" className="mt-3">
          <FileDropzone accept={ACCEPT} multiple maxSizeMb={200} onFiles={take} title="Drop HTML files here" hint="Add the pictures and style files of the page too, or one ZIP with all of them." />
        </TabsContent>
        <TabsContent value="code" className="mt-3 space-y-3">
          <Label htmlFor={codeId}>HTML code</Label>
          <Textarea id={codeId} value={code} onChange={(e) => setCode(e.target.value)} rows={10} spellCheck={false} className="font-mono text-sm" placeholder="<h1>Invoice 27</h1>" />
          <Button type="button" disabled={code.trim() === '' || progress !== null} onClick={() => take([new File([code], 'page.html', { type: 'text/html' })])}>
            <FileDown className="size-4" aria-hidden="true" />
            Make a PDF
          </Button>
        </TabsContent>
      </Tabs>

      {progress !== null ? <ProgressPanel label="Setting the pages…" value={progress} /> : null}
      {error ? <ErrorNote title="No PDF was made" message={error} /> : null}

      {result && progress === null ? (
        <ToolPanel
          title={<span translate="no">{result.title}</span>}
          description={countOf(result.pages, 'page', 'pages')}
          footer={
            <>
              <DownloadButton blob={result.blob} filename={`${name}.pdf`} label="Download PDF" />
              {changed ? (
                <Button type="button" variant="outline" onClick={() => convert(files)}>
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Convert again with these settings
                </Button>
              ) : null}
            </>
          }
        >
          <PageView blob={result.blob} />
          {result.missing.length > 0 ? (
            <div className="space-y-2 text-sm">
              <p className="font-[600]">Missing files: {result.missing.length}. Add them above, or save the page as one web archive file (.mhtml).</p>
              <ul className="max-h-32 space-y-1 overflow-y-auto text-muted-foreground" translate="no">
                {result.missing.slice(0, 50).map((m) => (
                  <li key={m} className="truncate">
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </ToolPanel>
      ) : null}

      <ToolPanel title="Pages">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Page size" value={settings.paper} onChange={(v) => set('paper', v)} options={PAPERS} />
          <SelectField
            label="Orientation"
            value={settings.turned}
            onChange={(v) => set('turned', v)}
            options={[
              { value: 'portrait', label: 'Portrait' },
              { value: 'landscape', label: 'Landscape' },
            ]}
          />
          <RangeField label="Margin" value={settings.margin} onChange={(v) => set('margin', v)} min={0} max={35} format={(v) => `${v}\u00a0mm`} />
          <SelectField
            label="Width of the layout"
            value={settings.width}
            onChange={(v) => set('width', v)}
            options={[
              { value: 'paper', label: 'As wide as the paper' },
              { value: '1024', label: 'Tablet (1024 px)' },
              { value: '1280', label: 'Laptop (1280 px)' },
              { value: '1600', label: 'Desktop (1600 px)' },
            ]}
            hint="A wider layout shows the page as on a computer, with smaller text."
          />
        </div>
        <MoreOptions>
          <SwitchField label="Use the print design of the page" checked={settings.print} onChange={(v) => set('print', v)} hint="Many pages hide menus and buttons for print. Turn it off to get the page as on the screen." />
          <SwitchField label="Page numbers" checked={settings.pageNumbers} onChange={(v) => set('pageNumbers', v)} />
        </MoreOptions>
      </ToolPanel>
    </div>
  )
}
