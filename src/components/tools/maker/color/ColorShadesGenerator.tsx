import { useMemo, useState } from 'react'
import { Check, Shuffle } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Rgba } from '../../dev/colorlib'
import { contrastRatio, parseColor } from '../../dev/colorlib'
import { Dial } from '../../device/ui'
import { ColorField, SegmentedField } from '../../generators/GenUi'
import { randomBelow } from '../../generators/randomlib'
import { CodeResult } from './CodeResult'
import type { ExportId, MixKind } from './colortools'
import { exportShades, fitRgb, hexOf, mixSteps, shadeScale, showRatio } from './colortools'

type Mode = 'scale' | MixKind
const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: 'scale', label: '50 to 950', hint: 'Eleven steps for a design system. The steps look even, and your color keeps its exact value.' },
  { value: 'tints', label: 'Tints', hint: 'Your color mixed with white.' },
  { value: 'shades', label: 'Shades', hint: 'Your color mixed with black.' },
  { value: 'tones', label: 'Tones', hint: 'Your color mixed with gray.' },
]
const EXPORTS: { value: ExportId; label: string }[] = [
  { value: 'css', label: 'CSS' },
  { value: 'tailwind', label: 'Tailwind 4' },
  { value: 'scss', label: 'SCSS' },
  { value: 'json', label: 'JSON' },
]
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 }
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 }

export default function ColorShadesGenerator() {
  const [input, setInput] = useState('#2563eb')
  const [last, setLast] = useState<Rgba>({ r: 37, g: 99, b: 235, a: 1 })
  const [mode, setMode] = useState<Mode>('scale')
  const [steps, setSteps] = useState(10)
  const [name, setName] = useState('brand')
  const [format, setFormat] = useState<ExportId>('css')
  const [copied, setCopied] = useState<string | null>(null)

  const change = (v: string) => {
    setInput(v)
    const p = parseColor(v)
    if (p) setLast({ ...p, a: 1 })
  }
  const list = useMemo(() => {
    if (mode === 'scale') return shadeScale(last).map((s) => ({ name: String(s.name), rgb: s.rgb, base: s.base }))
    return mixSteps(last, mode, steps).map((rgb, i) => ({ name: String(Math.round((i / steps) * 100)), rgb, base: i === 0 }))
  }, [last, mode, steps])
  const code = useMemo(() => exportShades(name, list.map((s) => ({ name: s.name, hex: hexOf(s.rgb) })), format), [name, list, format])

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <ColorField label="Your color" value={input} onChange={change} />
          <Button type="button" variant="outline" onClick={() => change(hexOf(fitRgb(0.5 + randomBelow(25) / 100, 0.1 + randomBelow(14) / 100, randomBelow(360))))}>
            <Shuffle aria-hidden="true" />
            Random color
          </Button>
        </div>
        <SegmentedField label="Kind" value={mode} options={MODES} onChange={setMode} hint={MODES.find((m) => m.value === mode)?.hint} />
        {mode === 'scale' ? null : <Dial label="Number of steps" value={steps} min={3} max={20} onChange={setSteps} />}

        <ul className="overflow-hidden rounded-lg">
          {list.map((s) => {
            const hex = hexOf(s.rgb)
            const w = contrastRatio(s.rgb, WHITE)
            const b = contrastRatio(s.rgb, BLACK)
            const ink = w >= b ? '#ffffff' : '#000000'
            return (
              <li key={s.name}>
                <button
                  type="button"
                  className="group flex h-12 w-full cursor-pointer items-center gap-3 px-3 sm:gap-4 sm:px-4 text-start text-sm outline-none transition-[background-color] duration-300 ease-(--ease-out) focus-visible:inset-ring-3 focus-visible:inset-ring-current"
                  style={{ background: hex, color: ink }}
                  aria-label={`Copy ${hex}`}
                  data-shade={s.name}
                  onClick={() => {
                    void navigator.clipboard?.writeText(hex).then(
                      () => {
                        setCopied(s.name)
                        window.setTimeout(() => setCopied((c) => (c === s.name ? null : c)), 1400)
                      },
                      () => {},
                    )
                  }}
                >
                  <span className="num w-8 shrink-0 font-[680] sm:w-10">{s.name}</span>
                  <span className="font-mono" translate="no">
                    {hex}
                  </span>
                  {copied === s.name ? (
                    <span className="flex items-center gap-1">
                      <Check className="size-4" aria-hidden="true" />
                      Copied
                    </span>
                  ) : s.base ? (
                    <span className="min-w-0 truncate text-[0.8125rem]">your color</span>
                  ) : null}
                  <span className="num ms-auto shrink-0 text-[0.8125rem] whitespace-nowrap">
                    {ink === '#ffffff' ? 'White' : 'Black'} text {showRatio(Math.max(w, b))}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="text-sm text-muted-foreground">Press a row to copy its color. The number on the right is the contrast of the better text color. Normal text needs 4.5.</p>
      </ToolPanel>

      <ToolPanel title="Export">
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor="shade-name">Name</Label>
            <Input id="shade-name" value={name} maxLength={40} autoComplete="off" spellCheck={false} onChange={(e) => setName(e.target.value)} />
          </div>
          <SegmentedField label="Format" value={format} options={EXPORTS} onChange={setFormat} />
        </div>
        <CodeResult code={code} label="Copy" />
      </ToolPanel>
    </div>
  )
}
