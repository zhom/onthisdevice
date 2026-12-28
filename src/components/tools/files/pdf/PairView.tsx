/** One pair of pages: laid on top of each other with a fade, or side by side, and the changed words. */
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { drawPage, type PDFDocumentProxy } from '@/lib/files/pdf/document'
import type { Box, WordPart } from '@/lib/files/pdf/diff'
import type { PairResult } from './compare'

function PagePicture({ doc, page, label, className, style }: { doc: PDFDocumentProxy; page: number; label: string; className?: string; style?: CSSProperties }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    let canvas: HTMLCanvasElement | null = null
    void (async () => {
      const next = await drawPage(await doc.getPage(page), { dpi: 130 })
      if (!live || !host.current) {
        next.width = 0
        return
      }
      canvas = next
      next.className = 'block w-full'
      host.current.replaceChildren(next)
    })().catch(() => {})
    return () => {
      live = false
      if (canvas) canvas.width = 0
    }
  }, [doc, page])
  return <div ref={host} role="img" aria-label={label} className={className} style={style} />
}

function Frames({ boxes, width, height }: { boxes: Box[]; width: number; height: number }) {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 size-full motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0" aria-hidden="true">
      {boxes.map((b) => (
        <g key={`${b.x}-${b.y}`} fill="none">
          <rect x={b.x - 3} y={b.y - 3} width={b.width + 6} height={b.height + 6} stroke="#fff" strokeWidth="4" />
          <rect x={b.x - 3} y={b.y - 3} width={b.width + 6} height={b.height + 6} stroke="#000" strokeWidth="2" />
        </g>
      ))}
    </svg>
  )
}

/** Words kept on each side of a change. */
const CONTEXT = 6

function Words({ parts }: { parts: readonly WordPart[] }) {
  return (
    <p className="max-h-96 overflow-y-auto text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere]" translate="no">
      {parts.map((part, i) => {
        if (part.type !== 'same') {
          const Tag = part.type === 'removed' ? 'del' : 'ins'
          return (
            <Fragment key={i}>
              <Tag className={part.type === 'removed' ? 'text-muted-foreground decoration-foreground decoration-2' : 'box-decoration-clone rounded-sm bg-foreground px-1 text-background no-underline'}>{part.words.join(' ')}</Tag>{' '}
            </Fragment>
          )
        }
        const first = i === 0
        const last = i === parts.length - 1
        const { words } = part
        if (words.length <= CONTEXT * 2) return <span key={i}>{words.join(' ')} </span>
        return (
          <span key={i}>
            {first ? '' : words.slice(0, CONTEXT).join(' ')} … {last ? '' : words.slice(-CONTEXT).join(' ')}{' '}
          </span>
        )
      })}
    </p>
  )
}

type Layout = 'overlay' | 'side'

export function PairView({ before, after, pair }: { before: PDFDocumentProxy; after: PDFDocumentProxy; pair: PairResult }) {
  const [layout, setLayout] = useState<Layout>('overlay')
  const [fade, setFade] = useState(100)
  const both = pair.before !== null && pair.after !== null
  const wordChanges = pair.added + pair.removed > 0
  const ratio = { aspectRatio: `${pair.width} / ${pair.height}` }
  const old = pair.before ? <PagePicture doc={before} page={pair.before} label={`Old version, page ${pair.before}`} className="absolute inset-x-0 top-0" /> : null
  const frames = <Frames boxes={pair.boxes} width={pair.width} height={pair.height} />

  return (
    <div className="space-y-4">
      {both ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Tabs value={layout} onValueChange={(v) => setLayout(v as Layout)}>
            <TabsList aria-label="View">
              <TabsTrigger value="overlay">On top of each other</TabsTrigger>
              <TabsTrigger value="side">Side by side</TabsTrigger>
            </TabsList>
          </Tabs>
          {layout === 'overlay' ? (
            <div className="flex min-w-56 flex-1 items-center gap-3 text-sm">
              <button type="button" className="cursor-pointer rounded-md px-1 py-1.5 font-[600] outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setFade(0)}>
                Old
              </button>
              <Slider aria-label="Fade from the old to the new version" min={0} max={100} value={[fade]} onValueChange={(v) => setFade(v[0] ?? 100)} />
              <button type="button" className="cursor-pointer rounded-md px-1 py-1.5 font-[600] outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setFade(100)}>
                New
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {both && layout === 'side' && pair.before && pair.after ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { doc: before, page: pair.before, name: 'Old' },
            { doc: after, page: pair.after, name: 'New' },
          ].map((s) => (
            <figure key={s.name} className="min-w-0">
              <figcaption className="mb-1.5 text-sm font-[600]">
                {s.name}, page {s.page}
              </figcaption>
              <div className="relative overflow-hidden rounded-lg bg-white" style={ratio}>
                <PagePicture doc={s.doc} page={s.page} label={`${s.name}, page ${s.page}`} />
                {frames}
              </div>
            </figure>
          ))}
        </div>
      ) : (
        <div className="relative mx-auto max-w-3xl overflow-hidden rounded-lg bg-white" style={ratio}>
          {old}
          {pair.after ? <PagePicture doc={after} page={pair.after} label={`New version, page ${pair.after}`} className="absolute inset-x-0 top-0 bg-white" style={{ opacity: both ? fade / 100 : 1 }} /> : null}
          {both ? frames : null}
        </div>
      )}

      {both && wordChanges ? (
        <section className="space-y-2">
          <h3 className="t-h3">Changed words</h3>
          <Words parts={pair.words} />
        </section>
      ) : null}
      {both && !wordChanges ? <p className="text-sm text-muted-foreground">The words on this page are the same. The difference is in the picture, the position or the look.</p> : null}
    </div>
  )
}
