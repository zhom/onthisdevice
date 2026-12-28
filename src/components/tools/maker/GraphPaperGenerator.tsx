import { useCallback, useState } from 'react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Dial, NumberField, Pick, Toggle } from '../device/ui'
import { SegmentedField } from '../generators/GenUi'
import type { Pattern } from './graphpaper'
import { graphPdf } from './graphpaper'
import { PAPERS } from './paper'
import { PdfPane, usePaper, usePdf } from './PdfPane'

const PATTERNS: { id: Pattern; label: string; step: number }[] = [
  { id: 'grid', label: 'Squares', step: 5 },
  { id: 'engineering', label: 'Engineering', step: 2 },
  { id: 'dots', label: 'Dots', step: 5 },
  { id: 'lines', label: 'Lined', step: 8 },
  { id: 'iso', label: 'Isometric', step: 5 },
  { id: 'hex', label: 'Hexagons', step: 8 },
  { id: 'music', label: 'Music', step: 2 },
  { id: 'polar', label: 'Polar', step: 5 },
  { id: 'semilog', label: 'Semi-log', step: 5 },
  { id: 'loglog', label: 'Log-log', step: 5 },
]

export default function GraphPaperGenerator() {
  const [pattern, setPattern] = useState<Pattern>('grid')
  const [unit, setUnit] = useState<'mm' | 'in'>('mm')
  /** Always in mm. */
  const [step, setStep] = useState(5)
  const [margin, setMargin] = useState(10)
  const [ink, setInk] = useState(45)
  const [weight, setWeight] = useState(4)
  const [pages, setPages] = useState(1)
  const [landscape, setLandscape] = useState(false)
  const [paper, setPaper] = usePaper()
  const build = useCallback(() => graphPdf({ pattern, paper, landscape, step, margin, ink: ink / 100, weight: weight / 10, pages }), [pattern, paper, landscape, step, margin, ink, weight, pages])
  const pdf = usePdf(build)
  const show = (mm: number) => (unit === 'mm' ? Math.round(mm * 100) / 100 : Math.round((mm / 25.4) * 1000) / 1000)
  const read = (v: number) => (unit === 'mm' ? v : v * 25.4)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ToolPanel>
        <div className="space-y-2">
          <p className="text-sm font-medium">Pattern</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {PATTERNS.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={pattern === p.id ? 'default' : 'outline'}
                aria-pressed={pattern === p.id}
                onClick={() => {
                  setPattern(p.id)
                  setStep(p.step)
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>
        <SegmentedField
          label="Units"
          value={unit}
          options={[
            { value: 'mm', label: 'Millimeters' },
            { value: 'in', label: 'Inches' },
          ]}
          onChange={(u) => {
            setUnit(u)
            // Go to the usual size of the other system: 5 mm and a quarter inch.
            if (pattern !== 'music') setStep(u === 'in' ? (step < 4 ? 2.54 : 6.35) : step < 4 ? 2 : 5)
          }}
        />
        <div className="grid grid-cols-2 gap-4">
          <NumberField label={pattern === 'loglog' ? 'Spacing (not used)' : 'Spacing'} unit={unit} value={show(step)} min={show(1)} max={show(60)} step={unit === 'mm' ? 0.5 : 0.05} onChange={(v) => setStep(read(v))} />
          <NumberField label="Margin" unit={unit} value={show(margin)} min={0} max={show(50)} step={unit === 'mm' ? 1 : 0.05} onChange={(v) => setMargin(read(v))} />
          <Pick label="Paper" value={paper} options={PAPERS} onChange={setPaper} />
          <NumberField label="Pages" value={pages} min={1} max={200} onChange={(v) => setPages(Math.round(v))} />
        </div>
        <Dial label="Darkness" value={ink} min={10} max={100} show={`${ink}%`} onChange={setInk} />
        <Dial label="Line width" value={weight} min={1} max={15} show={`${(weight / 10).toFixed(1)} pt`} onChange={setWeight} />
        <Toggle label="Landscape" checked={landscape} onChange={setLandscape} />
      </ToolPanel>
      <ToolPanel>
        <PdfPane state={pdf} filename={`graph-paper-${pattern}.pdf`} maxHeight={560} />
        <p className="text-sm text-muted-foreground">Print at 100% or "Actual size". "Fit to page" makes the squares smaller.</p>
      </ToolPanel>
    </div>
  )
}
