import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Ruler } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { humanPdfError } from '@/components/tools/pdf/pdf-pages-core'
import { Button } from '@/components/ui/button'
import { UserError } from '@/lib/files/jobs'
import type { PDFDocumentProxy } from '@/lib/files/pdf/document'
import type { Skew } from '@/lib/files/pdf/skew'
import { formatBytes, formatNumber, stripExtension } from '@/lib/utils'
import { RangeField } from '../shared/fields'
import { useJob } from './use-job'

/** Smaller angles do not show on paper. */
const VISIBLE = 0.05

export default function DeskewPdf() {
  const [file, setFile] = useState<File | null>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [angles, setAngles] = useState<number[]>([])
  const [page, setPage] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const look = useJob<Skew[]>()
  const job = useJob<Blob>()

  useEffect(() => () => void doc?.loadingTask.destroy(), [doc])

  const take = (files: File[]) => {
    const pdf = files[0]
    job.reset()
    look.reset()
    setDoc(null)
    setAngles([])
    setPage(0)
    setFile(pdf)
    void look.run(async ({ signal, onProgress }) => {
      const [{ openDocument, drawPage }, { findSkew }] = await Promise.all([import('@/lib/files/pdf/document'), import('@/lib/files/pdf/skew')])
      const opened = await openDocument(pdf)
      const found: Skew[] = []
      for (let i = 1; i <= opened.numPages; i++) {
        if (signal.aborted) {
          void opened.loadingTask.destroy()
          break
        }
        const p = await opened.getPage(i)
        const base = p.getViewport({ scale: 1 })
        const drawn = await drawPage(p, { dpi: Math.min(200, (72 * 1100) / Math.max(1, Math.min(base.width, base.height))) })
        const ctx = drawn.getContext('2d')
        if (!ctx) throw new Error('no canvas')
        found.push(findSkew(ctx.getImageData(0, 0, drawn.width, drawn.height)))
        drawn.width = 0
        p.cleanup()
        onProgress(i / opened.numPages)
      }
      if (!signal.aborted) {
        setDoc(opened)
        setAngles(found.map((f) => f.angle))
        const first = found.findIndex((f) => Math.abs(f.angle) >= VISIBLE)
        setPage(Math.max(0, first))
      }
      return found
    }, 'The pages of this PDF could not be read.')
  }

  useEffect(() => {
    if (!doc) return
    let live = true
    const draw = async () => {
      const { drawPage } = await import('@/lib/files/pdf/document')
      const p = await doc.getPage(page + 1)
      const base = p.getViewport({ scale: 1 })
      const drawn = await drawPage(p, { dpi: (72 * 1000) / Math.max(base.width, base.height) })
      const target = canvas.current
      if (live && target) {
        target.width = drawn.width
        target.height = drawn.height
        target.getContext('2d')?.drawImage(drawn, 0, 0)
      }
      drawn.width = 0
    }
    draw().catch(() => {})
    return () => {
      live = false
    }
  }, [doc, page])

  const turned = angles.filter((a) => Math.abs(a) >= VISIBLE).length
  const unsure = look.result?.flatMap((s, i) => (s.sure ? [] : [i + 1])) ?? []
  const straighten = (pdf: File) =>
    void job.run(async () => {
      const [lib, { straighten: turn }] = await Promise.all([import('pdf-lib'), import('@/lib/files/pdf/skew')])
      try {
        const out = await lib.PDFDocument.load(await pdf.arrayBuffer(), { updateMetadata: false })
        turn(lib, out, new Map(angles.map((a, i) => [i, Math.abs(a) >= VISIBLE ? a : 0])))
        return new Blob([(await out.save()) as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
      } catch (err) {
        throw new UserError(humanPdfError(err, pdf.name))
      }
    }, 'The pages could not be straightened.')

  const setAngle = (value: number) => {
    job.reset()
    setAngles((list) => list.map((a, i) => (i === page ? value : a)))
  }
  const degrees = (v: number) => `${formatNumber(v, 2)}°`

  return (
    <div className="space-y-4">
      <FileDropzone accept=".pdf,application/pdf" maxSizeMb={300} onFiles={take} title="Drop a scanned PDF here" />
      {look.progress !== null ? <ProgressPanel label="Measuring the lines on each page…" value={look.progress} sublabel={file?.name} /> : null}
      {look.error ? <ErrorNote title="This PDF cannot be used" message={look.error} /> : null}

      {doc && file && angles.length > 0 ? (
        <ToolPanel
          title={turned > 0 ? `Crooked pages: ${turned}` : 'All pages are straight'}
          description={unsure.length > 0 ? `No clear lines on page ${unsure.slice(0, 20).join(', ')}. Set the angle by hand if necessary.` : undefined}
          footer={
            <>
              <Button type="button" disabled={turned === 0 || job.progress !== null} onClick={() => straighten(file)}>
                <Ruler className="size-4" aria-hidden="true" />
                Straighten the pages
              </Button>
              {job.result ? <DownloadButton blob={job.result} filename={`${stripExtension(file.name)}-straight.pdf`} label="Download PDF" /> : null}
              {job.result ? <span className="num text-sm text-muted-foreground">{formatBytes(file.size)} → {formatBytes(job.result.size)}</span> : null}
            </>
          }
        >
          <div className="relative grid place-items-center overflow-hidden rounded-xl bg-muted p-4">
            <div className="relative overflow-hidden bg-white">
              <canvas ref={canvas} width={600} height={848} role="img" aria-label={`Page ${page + 1}, straightened`} className="max-h-[32rem] max-w-full" style={{ transform: `rotate(${-(angles[page] ?? 0)}deg)` }} />
              <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(to bottom, black 1px, transparent 1px)', backgroundSize: '100% 2.5rem' }} />
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Button type="button" variant="outline" size="icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
            <span className="num text-sm text-muted-foreground" aria-live="polite">
              Page {page + 1} of {angles.length}
            </span>
            <Button type="button" variant="outline" size="icon" aria-label="Next page" disabled={page >= angles.length - 1} onClick={() => setPage(page + 1)}>
              <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </div>
          <RangeField label="Angle of this page" value={angles[page] ?? 0} onChange={setAngle} min={-15} max={15} step={0.05} format={degrees} hint="Move it until the text runs along the gray lines." />
        </ToolPanel>
      ) : null}
      {job.error ? <ErrorNote title="The PDF was not changed" message={job.error} /> : null}
    </div>
  )
}
