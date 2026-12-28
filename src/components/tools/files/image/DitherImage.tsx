import { useCallback, useId, useState } from 'react'
import type { DitherMethod } from '@/lib/files/image/dither'
import type { DitherRequest, DitherResult } from '@/lib/files/image/dither-worker'
import { runJob } from '@/lib/files/jobs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { stripExtension } from '@/lib/utils'
import { MoreOptions, NumberField, RangeField, SelectField } from '../shared/fields'
import { LiveEdit, type Edited } from './LiveEdit'

const spawn = () => new Worker(new URL('../../../../lib/files/image/dither-worker.ts', import.meta.url), { type: 'module', name: 'dither' })

const METHODS: { value: DitherMethod; label: string }[] = [
  { value: 'floyd-steinberg', label: 'Floyd-Steinberg, fine dots' },
  { value: 'atkinson', label: 'Atkinson, high contrast' },
  { value: 'stucki', label: 'Stucki, sharp details' },
  { value: 'bayer4', label: 'Bayer 4 × 4, coarse pattern' },
  { value: 'bayer8', label: 'Bayer 8 × 8, even pattern' },
  { value: 'none', label: 'No dots, flat areas' },
]

const PALETTES = [
  { value: 'bw', label: 'Black and white' },
  { value: 'gray4', label: '4 grays' },
  { value: 'gray16', label: '16 grays' },
  { value: 'handheld', label: '4 greens, old handheld' },
  { value: 'epaper', label: 'Black, white and red e-paper' },
  { value: 'epaper6', label: '6-color e-paper' },
  { value: 'two', label: 'Two colors of your own' },
  { value: 'picture', label: 'Colors from the picture' },
] as const
type PaletteId = (typeof PALETTES)[number]['value']
const gray = (n: number): string[] => Array.from({ length: n }, (_, i) => `#${Math.round((i * 255) / (n - 1)).toString(16).padStart(2, '0').repeat(3)}`)
const FIXED: Partial<Record<PaletteId, string[]>> = {
  bw: gray(2),
  gray4: gray(4),
  gray16: gray(16),
  handheld: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
  epaper: ['#000000', '#ffffff', '#ff0000'],
  epaper6: ['#000000', '#ffffff', '#ff0000', '#ffff00', '#0000ff', '#00ff00'],
}

export default function DitherImage() {
  const darkId = useId()
  const lightId = useId()
  const [method, setMethod] = useState<DitherMethod>('floyd-steinberg')
  const [palette, setPalette] = useState<PaletteId>('bw')
  const [dots, setDots] = useState(400)
  const [dot, setDot] = useState(2)
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(0)
  const [count, setCount] = useState(8)
  const [own, setOwn] = useState(['#1a1a40', '#ffd9a0'])

  const edit = useCallback(
    async (file: File, signal: AbortSignal): Promise<Edited> => {
      const colors = palette === 'picture' ? count : palette === 'two' ? own : (FIXED[palette] ?? gray(2))
      const out = await runJob<DitherRequest, DitherResult>(spawn, { file, longSide: dots, dot, method, colors, tones: palette === 'handheld' || palette === 'two', brightness, contrast }, { signal })
      return { ...out, name: `${stripExtension(file.name)}-dithered.png` }
    },
    [method, palette, dots, dot, brightness, contrast, count, own],
  )

  return (
    <LiveEdit
      title="Drop pictures here"
      hint="Photos with clear shapes work best."
      zipName="dithered-pictures.zip"
      edit={edit}
      pixelated
      settings={
        <>
          <SelectField label="Colors" value={palette} onChange={setPalette} options={PALETTES} />
          {palette === 'picture' ? <RangeField label="Number of colors" value={count} onChange={setCount} min={2} max={32} /> : null}
          {palette === 'two' ? (
            <div className="grid grid-cols-2 gap-4">
              {[
                { id: darkId, label: 'Dark' },
                { id: lightId, label: 'Light' },
              ].map((c, i) => (
                <div key={c.id} className="space-y-1.5">
                  <Label htmlFor={c.id}>{c.label}</Label>
                  <Input id={c.id} type="color" value={own[i]} onChange={(e) => setOwn((list) => list.map((v, n) => (n === i ? e.target.value : v)))} className="cursor-pointer p-1" />
                </div>
              ))}
            </div>
          ) : null}
          <SelectField label="Pattern" value={method} onChange={setMethod} options={METHODS} />
          <RangeField label="Dots on the long side" value={dots} onChange={setDots} min={40} max={2000} step={10} />
          <RangeField label="Brightness" value={brightness} onChange={setBrightness} min={-100} max={100} />
          <RangeField label="Contrast" value={contrast} onChange={setContrast} min={-100} max={100} />
          <MoreOptions>
            <NumberField label="Pixels for each dot" value={dot} onChange={(v) => setDot(Math.round(v))} min={1} max={20} hint="Use 1 for a display with exactly this many pixels, or to print." />
          </MoreOptions>
        </>
      }
    />
  )
}
