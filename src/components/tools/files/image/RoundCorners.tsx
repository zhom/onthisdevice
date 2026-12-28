import { useCallback, useId, useState } from 'react'
import { createCanvas, decodeImage, encodeCanvas, get2d, outputName } from '@/components/tools/image-edit/image-utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MoreOptions, RangeField, SelectField, SwitchField } from '../shared/fields'
import { LiveEdit, type Edited } from './LiveEdit'

const CORNERS = [
  { id: 'tl', label: 'Top left' },
  { id: 'tr', label: 'Top right' },
  { id: 'bl', label: 'Bottom left' },
  { id: 'br', label: 'Bottom right' },
] as const
type Corner = (typeof CORNERS)[number]['id']
const FORMATS = [
  { value: 'png', label: 'PNG, transparent corners' },
  { value: 'webp', label: 'WebP, transparent corners' },
  { value: 'jpeg', label: 'JPG, colored corners' },
] as const
type Format = (typeof FORMATS)[number]['value']

export default function RoundCorners() {
  const colorId = useId()
  const [percent, setPercent] = useState(10)
  const [corners, setCorners] = useState<Record<Corner, boolean>>({ tl: true, tr: true, bl: true, br: true })
  const [format, setFormat] = useState<Format>('png')
  const [color, setColor] = useState('#ffffff')

  const edit = useCallback(
    async (file: File): Promise<Edited> => {
      const { bitmap, width, height } = await decodeImage(file)
      const canvas = createCanvas(width, height)
      try {
        const ctx = get2d(canvas)
        const r = (Math.min(width, height) * percent) / 100
        if (format === 'jpeg') {
          ctx.fillStyle = color
          ctx.fillRect(0, 0, width, height)
        }
        ctx.beginPath()
        ctx.roundRect(0, 0, width, height, [corners.tl ? r : 0, corners.tr ? r : 0, corners.br ? r : 0, corners.bl ? r : 0])
        ctx.clip()
        ctx.drawImage(bitmap, 0, 0)
        return { blob: await encodeCanvas(canvas, format, 0.92), name: outputName(file, '-rounded', format), width, height }
      } finally {
        bitmap.close()
        canvas.width = 0
      }
    },
    [percent, corners, format, color],
  )

  return (
    <LiveEdit
      title="Drop pictures here"
      hint="Each one gets the same corners."
      zipName="rounded-pictures.zip"
      edit={edit}
      settings={
        <>
          <RangeField label="Radius" value={percent} onChange={setPercent} min={0} max={50} format={(v) => `${v}%`} hint="Part of the shorter side. At 50% a square becomes a circle." />
          <SelectField label="Save as" value={format} onChange={setFormat} options={FORMATS} />
          {format === 'jpeg' ? (
            <div className="space-y-1.5">
              <Label htmlFor={colorId}>Color of the corners</Label>
              <Input id={colorId} type="color" value={color} onChange={(e) => setColor(e.currentTarget.value)} className="w-24 cursor-pointer p-1" />
            </div>
          ) : null}
          <MoreOptions label="Choose the corners">
            <div className="space-y-3">
              {CORNERS.map((c) => (
                <SwitchField key={c.id} label={c.label} checked={corners[c.id]} onChange={(on) => setCorners((o) => ({ ...o, [c.id]: on }))} />
              ))}
            </div>
          </MoreOptions>
        </>
      }
    />
  )
}
