import { useMemo, useRef, useState } from 'react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { NumberSlider, SegmentedField } from '../../generators/GenUi'
import { Toggle } from '../../device/ui'
import { CodeResult, HANDLE, dragHandle } from './CodeResult'
import type { Radii } from './colortools'
import { radiusCss } from './colortools'

const CORNERS = ['Top left', 'Top right', 'Bottom right', 'Bottom left']
const PRESETS: { id: string; label: string; r: Radii }[] = [
  { id: 'card', label: 'Card', r: [8, 8, 8, 8, 8, 8, 8, 8] },
  { id: 'circle', label: 'Ellipse', r: [50, 50, 50, 50, 50, 50, 50, 50] },
  { id: 'tab', label: 'Tab', r: [20, 20, 0, 0, 20, 20, 0, 0] },
  { id: 'leaf', label: 'Leaf', r: [0, 70, 0, 70, 0, 70, 0, 70] },
  { id: 'drop', label: 'Drop', r: [50, 50, 50, 0, 50, 50, 50, 0] },
  { id: 'egg', label: 'Egg', r: [50, 50, 50, 50, 60, 60, 40, 40] },
  { id: 'blob', label: 'Blob', r: [30, 70, 70, 30, 30, 30, 70, 70] },
  { id: 'stone', label: 'Stone', r: [63, 37, 54, 46, 55, 48, 52, 45] },
]

export default function BorderRadiusGenerator() {
  const [r, setR] = useState<Radii>([30, 70, 70, 30, 30, 30, 70, 70])
  const [own, setOwn] = useState(true)
  const [unit, setUnit] = useState<'%' | 'px'>('%')
  const [size, setSize] = useState({ w: 320, h: 320 })
  const box = useRef<HTMLDivElement>(null)

  // Two radii on one side share 100 percent, or the browser shrinks both. The other one gives way.
  const set = (i: number, v: number) => {
    const value = Math.round(Math.min(100, Math.max(0, v)))
    if (own) {
      const next = [...r] as Radii
      const other = [1, 0, 3, 2, 7, 6, 5, 4][i]
      next[i] = value
      next[other] = Math.min(next[other], 100 - value)
      setR(next)
      return
    }
    const c = r.slice(0, 4)
    const k = i % 4
    c[k] = value
    for (const n of [(k + 1) % 4, (k + 3) % 4]) c[n] = Math.min(c[n], 100 - value)
    setR([...c, ...c] as Radii)
  }

  const shown = useMemo(() => (unit === '%' ? r : (r.map((v, i) => Math.round((v / 100) * (i < 4 ? size.w : size.h))) as Radii)), [r, unit, size])
  const css = radiusCss(shown, unit)
  const code = `border-radius: ${css};`
  // Horizontal radii sit on the top and bottom edge, vertical ones on the sides.
  const handles: { i: number; x: number; y: number; label: string }[] = [
    { i: 0, x: r[0], y: 0, label: 'Top left, width' },
    { i: 1, x: 100 - r[1], y: 0, label: 'Top right, width' },
    { i: 2, x: 100 - r[2], y: 100, label: 'Bottom right, width' },
    { i: 3, x: r[3], y: 100, label: 'Bottom left, width' },
    { i: 4, x: 0, y: r[4], label: 'Top left, height' },
    { i: 5, x: 100, y: r[5], label: 'Top right, height' },
    { i: 6, x: 100, y: 100 - r[6], label: 'Bottom right, height' },
    { i: 7, x: 0, y: 100 - r[7], label: 'Bottom left, height' },
  ]

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ToolPanel>
        <div className="grid min-h-[24rem] place-items-center rounded-lg bg-background p-8">
          <div ref={box} className="relative w-full" style={{ maxWidth: Math.min(420, (size.w / Math.max(size.w, size.h)) * 380), aspectRatio: `${size.w} / ${size.h}` }} dir="ltr">
            <div className="absolute inset-0 bg-muted" />
            <div className="absolute inset-0 bg-foreground" style={{ borderRadius: radiusCss(r, '%') }} data-shape />
            {handles
              .filter((h) => own || h.i < 4)
              .map((h) => (
                <button
                  key={h.i}
                  type="button"
                  role="slider"
                  aria-label={own ? h.label : CORNERS[h.i]}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={r[h.i]}
                  className={HANDLE}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  {...dragHandle(box, h, (x, y) => set(h.i, h.i === 0 || h.i === 3 ? x : h.i === 1 || h.i === 2 ? 100 - x : h.i < 6 ? y : 100 - y))}
                />
              ))}
          </div>
        </div>
        <CodeResult code={code} />
      </ToolPanel>
      <ToolPanel>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              variant="outline"
              className="h-12 justify-start"
              onClick={() => {
                setR(p.r)
                if (p.r.some((v, i) => i < 4 && v !== p.r[i + 4])) setOwn(true)
              }}
            >
              <span className="size-6 shrink-0 bg-foreground" style={{ borderRadius: radiusCss(p.r, '%') }} aria-hidden="true" />
              {p.label}
            </Button>
          ))}
        </div>
        <Toggle
          label="Width and height apart"
          hint="Each corner has two radii, which makes organic shapes."
          checked={own}
          onChange={(v) => {
            setOwn(v)
            if (!v) setR([r[0], r[1], r[2], r[3], r[0], r[1], r[2], r[3]].map((x) => Math.min(50, x)) as Radii)
          }}
        />
        <SegmentedField
          label="Unit"
          value={unit}
          options={[
            { value: '%', label: 'Percent' },
            { value: 'px', label: 'Pixels' },
          ]}
          onChange={setUnit}
          hint={unit === 'px' ? 'For a box of the size below.' : 'Follows the size of the box.'}
        />
        <NumberSlider label="Box width" unit="px" value={size.w} min={40} max={1200} onChange={(w) => setSize({ ...size, w: Math.max(1, w) })} />
        <NumberSlider label="Box height" unit="px" value={size.h} min={40} max={1200} onChange={(h) => setSize({ ...size, h: Math.max(1, h) })} />
      </ToolPanel>
    </div>
  )
}
