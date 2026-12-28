import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Info } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { openPdf } from '../pdf-convert/pdf-utils'
import type { PaperId } from './paper'
import { defaultPaper } from './paper'

export interface Built {
  bytes: Uint8Array
  /** Some text went in as a picture. */
  pictured: boolean
}
export interface PdfState {
  blob: Blob | null
  pictured: boolean
  error: string | null
  busy: boolean
}

/** Builds a PDF again a moment after `build` changes. Keep `build` stable with useCallback. */
export function usePdf(build: (() => Promise<Built>) | null, delay = 250): PdfState {
  const [state, setState] = useState<PdfState>({ blob: null, pictured: false, error: null, busy: true })
  const run = useRef(0)
  useEffect(() => {
    const mine = ++run.current
    if (!build) {
      setState({ blob: null, pictured: false, error: null, busy: false })
      return
    }
    setState((s) => ({ ...s, busy: true }))
    const id = window.setTimeout(() => {
      build().then(
        (b) => {
          if (mine === run.current) setState({ blob: new Blob([b.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), pictured: b.pictured, error: null, busy: false })
        },
        (e: unknown) => {
          if (mine === run.current) setState({ blob: null, pictured: false, error: e instanceof Error ? e.message : 'The PDF could not be made.', busy: false })
        },
      )
    }, delay)
    return () => window.clearTimeout(id)
  }, [build, delay])
  return state
}

/** Paper size that fits the visitor's country, after the first render. */
export function usePaper(): [PaperId, (p: PaperId) => void] {
  const [paper, setPaper] = useState<PaperId>('letter')
  useEffect(() => setPaper(defaultPaper(navigator.language)), [])
  return [paper, setPaper]
}

type PdfDoc = Awaited<ReturnType<typeof openPdf>>

/** The pages of the finished PDF, drawn from its own bytes, with the download button. */
export function PdfPane({ state, filename, label = 'Download PDF', maxHeight = 640, children, className }: { state: PdfState; filename: string; label?: string; maxHeight?: number; children?: React.ReactNode; className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const doc = useRef<PdfDoc | null>(null)
  const [pages, setPages] = useState(0)
  const [page, setPage] = useState(1)
  const [ratio, setRatio] = useState(612 / 792)
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState(false)
  /** The file whose page is on the canvas now. */
  const [painted, setPainted] = useState<Blob | null>(null)
  const source = useRef<Blob | null>(null)

  useEffect(() => {
    if (!state.blob) return
    let gone = false
    openPdf(state.blob).then(
      (d) => {
        if (gone) return void d.loadingTask.destroy()
        void doc.current?.loadingTask.destroy()
        doc.current = d
        source.current = state.blob
        setPages(d.numPages)
        setPage((p) => Math.min(p, d.numPages))
        setFailed(false)
        setVersion((v) => v + 1)
      },
      () => !gone && setFailed(true),
    )
    return () => {
      gone = true
    }
  }, [state.blob])
  useEffect(
    () => () => {
      void doc.current?.loadingTask.destroy()
      doc.current = null
    },
    [],
  )

  const paint = useCallback(async (signal: { gone: boolean }, n: number) => {
    const d = doc.current
    const cv = canvas.current
    const box = host.current
    const from = source.current
    if (!d || !cv || !box) return
    const p = await d.getPage(n)
    if (signal.gone) return
    const base = p.getViewport({ scale: 1 })
    setRatio(base.width / base.height)
    const css = Math.min(box.clientWidth, maxHeight * (base.width / base.height))
    const viewport = p.getViewport({ scale: (css / base.width) * Math.min(3, window.devicePixelRatio || 1) })
    // Draw into a second canvas and copy it over, so the old page stays until the new one is ready.
    const back = document.createElement('canvas')
    back.width = Math.round(viewport.width)
    back.height = Math.round(viewport.height)
    await p.render({ canvas: back, viewport }).promise
    if (!signal.gone) {
      cv.width = back.width
      cv.height = back.height
      cv.getContext('2d')?.drawImage(back, 0, 0)
      setPainted(from)
    }
    back.width = 0
  }, [maxHeight])

  useEffect(() => {
    if (!version) return
    const signal = { gone: false }
    paint(signal, page).catch(() => !signal.gone && setFailed(true))
    let width = host.current?.clientWidth ?? 0
    const ro = new ResizeObserver(() => {
      const w = host.current?.clientWidth ?? 0
      if (Math.abs(w - width) < 8) return
      width = w
      paint(signal, page).catch(() => {})
    })
    if (host.current) ro.observe(host.current)
    return () => {
      signal.gone = true
      ro.disconnect()
    }
  }, [version, page, paint])

  const fresh = painted !== null && painted === state.blob && !state.busy
  const style = useMemo(() => ({ aspectRatio: String(ratio), maxHeight }), [ratio, maxHeight])

  return (
    <div className={cn('space-y-4', className)}>
      <div ref={host} className="flex justify-center">
        {/* The sheet is white in both themes, as on paper. */}
        <canvas ref={canvas} style={style} className={cn('max-w-full rounded-sm transition-opacity duration-200', !version ? 'w-full bg-background opacity-60' : fresh ? 'opacity-100' : 'opacity-70')} role="img" aria-label={`Preview of page ${page}`} data-pdf-ready={fresh ? '' : undefined} data-pages={pages} />
      </div>
      {state.error ? <ErrorNote message={state.error} /> : null}
      {failed ? <p className="text-sm text-muted-foreground">The preview could not be drawn. The download still works.</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <DownloadButton blob={state.blob} filename={filename} label={label} />
        {children}
        {pages > 1 ? (
          <div className="ms-auto flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="rtl:-scale-x-100" aria-hidden="true" />
            </Button>
            <span className="num text-sm" role="status">
              Page {page} of {pages}
            </span>
            <Button type="button" variant="ghost" size="icon" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              <ChevronRight className="rtl:-scale-x-100" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>
      {state.pictured ? (
        <p className="flex items-start gap-2 text-sm text-pretty text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Some text uses letters that the built-in PDF fonts do not have. It went into the PDF as a sharp picture, so it prints correctly, but it cannot be selected or searched.</span>
        </p>
      ) : null}
    </div>
  )
}
