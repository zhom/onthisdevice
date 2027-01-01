import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PDFDocumentProxy } from '@/lib/files/pdf/document'
import { cn } from '@/lib/utils'

export interface PageViewProps {
  blob: Blob
  /** Text under the page. */
  caption?: (page: number, pages: number) => string
  className?: string
}

/** Shows the pages of a finished PDF, one at a time. */
export function PageView({ blob, caption, className }: PageViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    let opened: PDFDocumentProxy | null = null
    setFailed(false)
    void import('@/lib/files/pdf/document')
      .then(({ openDocument }) => openDocument(blob))
      .then(
        (d) => {
          opened = d
          if (!live) {
            void d.loadingTask.destroy()
            return
          }
          setDoc(d)
          setPage((p) => Math.min(p, d.numPages))
        },
        () => live && setFailed(true),
      )
    return () => {
      live = false
      if (opened) void opened.loadingTask.destroy()
    }
  }, [blob])

  useEffect(() => {
    if (!doc) return
    let live = true
    const draw = async () => {
      const { drawPage } = await import('@/lib/files/pdf/document')
      const p = await doc.getPage(Math.min(page, doc.numPages))
      const base = p.getViewport({ scale: 1 })
      const drawn = await drawPage(p, { dpi: (72 * 900) / Math.max(base.width, base.height) })
      const target = canvas.current
      if (live && target) {
        target.width = drawn.width
        target.height = drawn.height
        target.getContext('2d')?.drawImage(drawn, 0, 0)
      }
      drawn.width = 0
    }
    draw().catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [doc, page])

  if (failed) return null
  const pages = doc?.numPages ?? 1
  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid place-items-center rounded-xl bg-muted p-4">
        <canvas ref={canvas} width={600} height={848} role="img" aria-label={`Page ${page}`} className="max-h-[30rem] max-w-full bg-white" />
      </div>
      <div className="flex items-center justify-center gap-3">
        <Button type="button" variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
        <span className="num text-sm text-muted-foreground" aria-live="polite">
          {caption ? caption(page, pages) : `Page ${page} of ${pages}`}
        </span>
        <Button type="button" variant="outline" size="icon" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}>
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
