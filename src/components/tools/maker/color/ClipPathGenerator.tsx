import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Toggle } from '../../device/ui'
import { SegmentedField } from '../../generators/GenUi'
import { CodeResult, HANDLE, dragHandle } from './CodeResult'
import type { Point } from './colortools'
import { num, polygonCss, regular } from './colortools'

type Kind = 'polygon' | 'circle' | 'ellipse' | 'inset'
const PRESETS: { id: string; label: string; points: Point[] }[] = [
  { id: 'triangle', label: 'Triangle', points: [[50, 0], [100, 100], [0, 100]] },
  { id: 'rhombus', label: 'Rhombus', points: [[50, 0], [100, 50], [50, 100], [0, 50]] },
  { id: 'trapezoid', label: 'Trapezoid', points: [[20, 0], [80, 0], [100, 100], [0, 100]] },
  { id: 'parallelogram', label: 'Parallelogram', points: [[25, 0], [100, 0], [75, 100], [0, 100]] },
  { id: 'pentagon', label: 'Pentagon', points: regular(5) },
  { id: 'hexagon', label: 'Hexagon', points: [[25, 0], [75, 0], [100, 50], [75, 100], [25, 100], [0, 50]] },
  { id: 'octagon', label: 'Octagon', points: [[30, 0], [70, 0], [100, 30], [100, 70], [70, 100], [30, 100], [0, 70], [0, 30]] },
  { id: 'star', label: 'Star', points: regular(5, 0.4) },
  { id: 'arrow', label: 'Arrow', points: [[0, 25], [60, 25], [60, 0], [100, 50], [60, 100], [60, 75], [0, 75]] },
  { id: 'chevron', label: 'Chevron', points: [[75, 0], [100, 50], [75, 100], [0, 100], [25, 50], [0, 0]] },
  { id: 'cross', label: 'Cross', points: [[35, 0], [65, 0], [65, 35], [100, 35], [100, 65], [65, 65], [65, 100], [35, 100], [35, 65], [0, 65], [0, 35], [35, 35]] },
  { id: 'message', label: 'Message', points: [[0, 0], [100, 0], [100, 75], [70, 75], [55, 100], [50, 75], [0, 75]] },
  { id: 'slope', label: 'Slanted edge', points: [[0, 0], [100, 0], [100, 80], [0, 100]] },
]
const MAX_POINTS = 40
const clamp = (v: number) => Math.min(100, Math.max(0, v))

export default function ClipPathGenerator() {
  const [kind, setKind] = useState<Kind>('polygon')
  const [points, setPoints] = useState<Point[]>(PRESETS[7].points)
  const [picked, setPicked] = useState(0)
  /** Center and radii in percent, for circle and ellipse. */
  const [round, setRound] = useState({ x: 50, y: 50, rx: 45, ry: 30 })
  const [inset, setInset] = useState({ t: 10, r: 10, b: 10, l: 10 })
  const [snap, setSnap] = useState(true)
  const [image, setImage] = useState<string | null>(null)
  const [ratio, setRatio] = useState(1)
  const [failed, setFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image)
    },
    [image],
  )

  const grid = (v: number) => (snap ? Math.round(clamp(v) / 5) * 5 : Math.round(clamp(v) * 10) / 10)
  const step = snap ? 5 : 1
  const css = useMemo(() => {
    if (kind === 'polygon') return polygonCss(points)
    if (kind === 'circle') return `circle(${num(round.rx, 1)}% at ${num(round.x, 1)}% ${num(round.y, 1)}%)`
    if (kind === 'ellipse') return `ellipse(${num(round.rx, 1)}% ${num(round.ry, 1)}% at ${num(round.x, 1)}% ${num(round.y, 1)}%)`
    return `inset(${num(inset.t, 1)}% ${num(inset.r, 1)}% ${num(inset.b, 1)}% ${num(inset.l, 1)}%)`
  }, [kind, points, round, inset])

  /** A new corner on the side that lies nearest to the pointer. */
  const addAt = (x: number, y: number) => {
    if (points.length >= MAX_POINTS) return
    let best = 0
    let near = Infinity
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length]
      const len = (bx - ax) ** 2 + (by - ay) ** 2
      const t = len ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len)) : 0
      const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))
      if (d < near) {
        near = d
        best = i
      }
    })
    const next = [...points]
    next.splice(best + 1, 0, [grid(x), grid(y)])
    setPoints(next)
    setPicked(best + 1)
  }
  const removePoint = (i: number) => {
    if (points.length <= 3) return
    setPoints(points.filter((_, k) => k !== i))
    setPicked(Math.max(0, i - 1))
  }

  const handles: { key: string; label: string; x: number; y: number; move: (x: number, y: number) => void; index?: number }[] =
    kind === 'polygon'
      ? points.map(([x, y], i) => ({ key: `p${i}`, index: i, label: `Corner ${i + 1}`, x, y, move: (nx, ny) => setPoints(points.map((p, k) => (k === i ? [grid(nx), grid(ny)] : p))) }))
      : kind === 'inset'
        ? [
            { key: 't', label: 'Top edge', x: 50, y: inset.t, move: (_, y) => setInset({ ...inset, t: Math.min(grid(y), 100 - inset.b) }) },
            { key: 'r', label: 'Right edge', x: 100 - inset.r, y: 50, move: (x) => setInset({ ...inset, r: Math.min(grid(100 - x), 100 - inset.l) }) },
            { key: 'b', label: 'Bottom edge', x: 50, y: 100 - inset.b, move: (_, y) => setInset({ ...inset, b: Math.min(grid(100 - y), 100 - inset.t) }) },
            { key: 'l', label: 'Left edge', x: inset.l, y: 50, move: (x) => setInset({ ...inset, l: Math.min(grid(x), 100 - inset.r) }) },
          ]
        : [
            { key: 'c', label: 'Center', x: round.x, y: round.y, move: (x, y) => setRound({ ...round, x: grid(x), y: grid(y) }) },
            { key: 'rx', label: kind === 'circle' ? 'Radius' : 'Width', x: Math.min(100, round.x + round.rx), y: round.y, move: (x) => setRound({ ...round, rx: Math.max(1, grid(Math.abs(x - round.x))) }) },
            ...(kind === 'ellipse' ? [{ key: 'ry', label: 'Height', x: round.x, y: Math.min(100, round.y + round.ry), move: (_: number, y: number) => setRound({ ...round, ry: Math.max(1, grid(Math.abs(y - round.y))) }) }] : []),
          ]

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ToolPanel>
        <div className="grid place-items-center rounded-lg bg-background p-7 sm:p-10">
          <div
            ref={box}
            className={cn('relative w-full max-w-[26rem]', kind === 'polygon' && 'cursor-copy')}
            style={{ aspectRatio: String(ratio) }}
            dir="ltr"
            data-stage
            onClick={(e) => {
              if (kind !== 'polygon' || e.target instanceof HTMLButtonElement) return
              const r = e.currentTarget.getBoundingClientRect()
              addAt(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100)
            }}
          >
            {image ? <img src={image} alt="" className="absolute inset-0 size-full object-cover opacity-20" /> : <div className="absolute inset-0 bg-muted" />}
            <div className="absolute inset-0" style={{ clipPath: css }} data-shape>
              {image ? <img src={image} alt="Your image in the shape" className="size-full object-cover" /> : <div className="size-full bg-foreground" />}
            </div>
            {handles.map((h) => {
              const d = dragHandle(box, h, h.move, step)
              return (
                <button
                  key={h.key}
                  type="button"
                  aria-label={`${h.label}, ${num(h.x, 1)}% ${num(h.y, 1)}%`}
                  className={cn(HANDLE, h.index !== undefined && h.index === picked && 'after:scale-125')}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  onPointerDown={(e) => {
                    if (h.index !== undefined) setPicked(h.index)
                    d.onPointerDown(e)
                  }}
                  onPointerMove={d.onPointerMove}
                  onFocus={() => h.index !== undefined && setPicked(h.index)}
                  onDoubleClick={() => h.index !== undefined && removePoint(h.index)}
                  onKeyDown={(e) => {
                    if ((e.key === 'Delete' || e.key === 'Backspace') && h.index !== undefined) {
                      e.preventDefault()
                      removePoint(h.index)
                    } else d.onKeyDown(e)
                  }}
                />
              )
            })}
          </div>
        </div>
        {kind === 'polygon' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-pretty text-muted-foreground">Drag a corner. Press between two corners to add one. Double-click a corner to remove it.</p>
            <Button type="button" variant="outline" size="sm" disabled={points.length <= 3} onClick={() => removePoint(picked)}>
              <Trash2 aria-hidden="true" />
              Remove corner {picked + 1}
            </Button>
          </div>
        ) : null}
        <CodeResult code={`clip-path: ${css};`} />
      </ToolPanel>
      <ToolPanel>
        <SegmentedField
          label="Shape"
          value={kind}
          options={[
            { value: 'polygon', label: 'Polygon' },
            { value: 'circle', label: 'Circle' },
            { value: 'ellipse', label: 'Ellipse' },
            { value: 'inset', label: 'Rectangle' },
          ]}
          onChange={setKind}
        />
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              variant="outline"
              size="sm"
              className="h-10 min-w-0 justify-start"
              onClick={() => {
                setKind('polygon')
                setPoints(p.points)
                setPicked(0)
              }}
            >
              <span className="size-5 shrink-0 bg-foreground" style={{ clipPath: polygonCss(p.points) }} aria-hidden="true" />
              <span className="truncate">{p.label}</span>
            </Button>
          ))}
        </div>
        <Toggle label="Snap to 5% steps" checked={snap} onChange={setSnap} />
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            const url = URL.createObjectURL(f)
            const img = new Image()
            img.onload = () => {
              setRatio(Math.min(2.5, Math.max(0.5, img.naturalWidth / (img.naturalHeight || 1))))
              setImage(url)
              setFailed(false)
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              setFailed(true)
            }
            img.src = url
          }}
        />
        <Button type="button" variant="outline" className="w-full" onClick={() => file.current?.click()}>
          <ImagePlus aria-hidden="true" />
          Try it on an image
        </Button>
        {failed ? <p className="text-sm">The browser cannot read this image.</p> : null}
      </ToolPanel>
    </div>
  )
}
