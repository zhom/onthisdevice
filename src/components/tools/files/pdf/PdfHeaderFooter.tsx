import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { PanelTop } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { humanPdfError, parsePageRanges } from '@/components/tools/pdf/pdf-pages-core'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { UserError } from '@/lib/files/jobs'
import type { Family, Rgb } from '@/lib/files/pdf/paint/text'
import { PLACES, type NumberedPage, type Place, type RunningText } from '@/lib/files/pdf/running-text'
import { countOf } from '@/lib/i18n/count'
import { l } from '@/lib/i18n/text'
import { stripExtension } from '@/lib/utils'
import { MoreOptions, NumberField, RangeField, SelectField, SwitchField } from '../shared/fields'
import { PageView } from './PageView'
import { mm } from './paper'
import { useJob } from './use-job'

type Scope = 'all' | 'rest' | 'custom'

const FIELDS: { place: Place; label: string }[] = [
  { place: 'topLeft', label: 'Header left' },
  { place: 'topCenter', label: 'Header center' },
  { place: 'topRight', label: 'Header right' },
  { place: 'bottomLeft', label: 'Footer left' },
  { place: 'bottomCenter', label: 'Footer center' },
  { place: 'bottomRight', label: 'Footer right' },
]
const VALUES = [
  { token: '{page}', label: 'Page number' },
  { token: '{total}', label: 'Number of pages' },
  { token: '{date}', label: 'Date' },
  { token: '{file}', label: 'File name' },
  { token: '{title}', label: 'Document title' },
]

const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb

/** `n` is the place of the page in the file, from 1. */
const numbered = (n: number, first: number): NumberedPage => ({ index: n - 1, number: n + first - 1, even: n % 2 === 0 })

export default function PdfHeaderFooter() {
  const uid = useId()
  const [file, setFile] = useState<File | null>(null)
  const [count, setCount] = useState(0)
  const [texts, setTexts] = useState<Record<Place, string>>({ topLeft: '', topCenter: '', topRight: '{file}', bottomLeft: '{date}', bottomCenter: '', bottomRight: '{page} / {total}' })
  const [family, setFamily] = useState<Family>('sans')
  const [size, setSize] = useState(10)
  const [color, setColor] = useState('#333333')
  const [weight, setWeight] = useState<'normal' | 'bold' | 'italic'>('normal')
  const [side, setSide] = useState(15)
  const [edge, setEdge] = useState(10)
  const [mirror, setMirror] = useState(false)
  const [rule, setRule] = useState(false)
  const [scope, setScope] = useState<Scope>('all')
  const [range, setRange] = useState('2-')
  const [first, setFirst] = useState(1)
  const [preview, setPreview] = useState<Blob | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const active = useRef<Place>('bottomCenter')
  const inputs = useRef<Partial<Record<Place, HTMLInputElement | null>>>({})
  const job = useJob<Blob>()
  const { reset } = job

  const selection = useMemo((): { pages: number[]; error: string | null } => {
    if (count === 0) return { pages: [], error: null }
    if (scope !== 'custom') return { pages: Array.from({ length: count }, (_, i) => i + 1).slice(scope === 'rest' ? 1 : 0), error: null }
    try {
      return { pages: parsePageRanges(range, count).sort((a, b) => a - b), error: null }
    } catch (err) {
      return { pages: [], error: err instanceof Error ? err.message : null }
    }
  }, [count, scope, range])

  const text = useMemo(
    (): RunningText => ({ texts, family, bold: weight === 'bold', italic: weight === 'italic', size, color: rgbOf(color), sideMargin: mm(side), topMargin: mm(edge), mirror, rule }),
    [texts, family, weight, size, color, side, edge, mirror, rule],
  )
  const values = useMemo(() => ({ total: count + first - 1, date: new Date().toLocaleDateString(l('en-US')), file: file ? stripExtension(file.name) : '' }), [count, first, file])

  const take = async (files: File[]) => {
    const pdf = files[0]
    setFile(null)
    setPreview(null)
    setProblem(null)
    reset()
    try {
      const lib = await import('pdf-lib')
      const doc = await lib.PDFDocument.load(await pdf.arrayBuffer(), { updateMetadata: false })
      setCount(doc.getPageCount())
      setFile(pdf)
    } catch (err) {
      setProblem(humanPdfError(err, pdf.name))
    }
  }

  // The preview runs the real job on the first pages, a moment after the last change.
  useEffect(() => {
    reset()
    if (!file || selection.pages.length === 0) return
    let live = true
    const timer = window.setTimeout(async () => {
      try {
        const [lib, { addRunningText }] = await Promise.all([import('pdf-lib'), import('@/lib/files/pdf/running-text')])
        const source = await lib.PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false })
        const small = await lib.PDFDocument.create()
        const shown = Array.from({ length: Math.min(4, count) }, (_, i) => i + 1)
        for (const page of await small.copyPages(source, shown.map((n) => n - 1))) small.addPage(page)
        const wanted = new Set(selection.pages)
        const bytes = await addRunningText(lib, await small.save(), shown.filter((n) => wanted.has(n)).map((n) => numbered(n, first)), text, { ...values, title: source.getTitle() ?? '' })
        if (live) setPreview(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }))
      } catch (err) {
        if (live) setProblem(humanPdfError(err, file.name))
      }
    }, 250)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
  }, [file, count, first, selection, text, values, reset])

  const add = (pdf: File) =>
    void job.run(async ({ onProgress }) => {
      const [lib, { addRunningText }] = await Promise.all([import('pdf-lib'), import('@/lib/files/pdf/running-text')])
      try {
        const bytes = await addRunningText(lib, new Uint8Array(await pdf.arrayBuffer()), selection.pages.map((n) => numbered(n, first)), text, values, onProgress)
        return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
      } catch (err) {
        throw new UserError(humanPdfError(err, pdf.name))
      }
    }, 'The header and footer could not be added.')

  const insert = (token: string) => {
    const place = active.current
    const input = inputs.current[place]
    const at = input?.selectionStart ?? texts[place].length
    const end = input?.selectionEnd ?? at
    setTexts((t) => ({ ...t, [place]: t[place].slice(0, at) + token + t[place].slice(end) }))
    input?.focus()
  }

  const empty = PLACES.every((p) => texts[p].trim() === '')
  return (
    <div className="space-y-4">
      <FileDropzone accept=".pdf,application/pdf" maxSizeMb={300} onFiles={(files) => void take(files)} title="Drop a PDF here" />
      {problem ? <ErrorNote title="This PDF cannot be used" message={problem} /> : null}

      <div className={file ? 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]' : undefined}>
        <ToolPanel
          title="Header and footer"
          description={file ? `${file.name}, ${countOf(count, 'page', 'pages')}` : undefined}
          footer={
            <Button type="button" disabled={!file || empty || selection.pages.length === 0 || job.progress !== null} onClick={() => file && add(file)}>
              <PanelTop className="size-4" aria-hidden="true" />
              Add header and footer
            </Button>
          }
        >
          {/* Left and right are places on the paper, also in a language that runs from right to left. */}
          <div className="grid gap-4 sm:grid-cols-3 rtl:[direction:ltr]">
            {FIELDS.map(({ place, label }) => (
              <div key={place} className="space-y-1.5 rtl:[direction:rtl]">
                <Label htmlFor={`${uid}-${place}`}>{label}</Label>
                <Input
                  id={`${uid}-${place}`}
                  ref={(el) => {
                    inputs.current[place] = el
                  }}
                  value={texts[place]}
                  onFocus={() => {
                    active.current = place
                  }}
                  onChange={(e) => setTexts((t) => ({ ...t, [place]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Put a value into the field that you used last:</p>
            <div className="flex flex-wrap gap-2">
              {VALUES.map((v) => (
                <Button key={v.token} type="button" size="sm" variant="outline" onClick={() => insert(v.token)}>
                  {v.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="Font"
              value={family}
              onChange={setFamily}
              options={[
                { value: 'sans', label: 'Helvetica (sans serif)' },
                { value: 'serif', label: 'Times (serif)' },
                { value: 'mono', label: 'Courier (monospaced)' },
              ]}
            />
            <RangeField label="Text size" value={size} onChange={setSize} min={6} max={24} step={0.5} format={(v) => `${v}\u00a0pt`} />
            <SelectField
              label="Pages"
              value={scope}
              onChange={setScope}
              options={[
                { value: 'all', label: 'All pages' },
                { value: 'rest', label: 'All but the first page' },
                { value: 'custom', label: 'Some pages' },
              ]}
            />
            {scope === 'custom' ? (
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-range`}>Page numbers</Label>
                <Input id={`${uid}-range`} value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 7, 10-" aria-describedby={`${uid}-range-error`} />
                <p id={`${uid}-range-error`} className="text-[0.8125rem] text-pretty" role="status">
                  {selection.error}
                </p>
              </div>
            ) : null}
          </div>
          <MoreOptions>
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                label="Style"
                value={weight}
                onChange={setWeight}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'bold', label: 'Bold' },
                  { value: 'italic', label: 'Italic' },
                ]}
              />
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-color`}>Color</Label>
                <input id={`${uid}-color`} type="color" className="block h-10 w-16 cursor-pointer rounded-md bg-background" value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
              <RangeField label="Distance from the sides" value={side} onChange={setSide} min={3} max={50} format={(v) => `${v}\u00a0mm`} />
              <RangeField label="Distance from top and bottom" value={edge} onChange={setEdge} min={3} max={50} format={(v) => `${v}\u00a0mm`} />
              <NumberField label="Number of the first page" value={first} onChange={(v) => setFirst(Math.round(v))} min={-9999} max={99999} />
            </div>
            <SwitchField label="Swap left and right on even pages" checked={mirror} onChange={setMirror} hint="For print on both sides, so page numbers are always at the outer edge." />
            <SwitchField label="Line between text and page" checked={rule} onChange={setRule} />
          </MoreOptions>
        </ToolPanel>

        {file && preview ? (
          <ToolPanel title="Preview" description={count > 4 ? 'The first 4 pages.' : undefined}>
            <PageView blob={preview} />
          </ToolPanel>
        ) : null}
      </div>

      {job.progress !== null ? <ProgressPanel label="Writing the header and footer…" value={job.progress} /> : null}
      {job.error ? <ErrorNote title="Nothing was added" message={job.error} /> : null}
      {job.result && file && job.progress === null ? (
        <ToolPanel title="Your PDF is ready">
          <DownloadButton blob={job.result} filename={`${stripExtension(file.name)}-header-footer.pdf`} label="Download PDF" />
        </ToolPanel>
      ) : null}
    </div>
  )
}
