import { useCallback, useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { runJob } from '@/lib/files/jobs'
import type { ColorMode } from '@/lib/files/psd/decode'
import type { PsdRequest, PsdResult } from '@/lib/files/psd/worker'
import { countOf } from '@/lib/i18n/count'
import { formatBytes, stripExtension } from '@/lib/utils'
import { RangeField } from '../shared/fields'
import { Batch, type BatchOutput } from './Batch'

const spawn = () => new Worker(new URL('../../../../lib/files/psd/worker.ts', import.meta.url), { type: 'module', name: 'psd' })

const MODE_NAME: Record<ColorMode, string> = { bitmap: 'Bitmap', gray: 'Grayscale', indexed: 'Indexed', rgb: 'RGB', cmyk: 'CMYK', duotone: 'Duotone', lab: 'Lab' }

export default function PsdConvert({ to }: { to: 'png' | 'jpeg' }) {
  const colorId = useId()
  const [quality, setQuality] = useState(90)
  const [background, setBackground] = useState('#ffffff')
  const jpg = to === 'jpeg'

  const convert = useCallback(
    async (file: File, signal: AbortSignal): Promise<BatchOutput> => {
      const r = await runJob<PsdRequest, PsdResult>(spawn, { file, to, quality, background }, { signal })
      return {
        blob: r.blob,
        name: `${stripExtension(file.name)}.${jpg ? 'jpg' : 'png'}`,
        facts: [`${r.width} × ${r.height}`, `${MODE_NAME[r.mode]} ${r.depth}-bit`, ...(r.layers > 0 ? [countOf(r.layers, 'layer', 'layers')] : []), formatBytes(r.blob.size)].join(', '),
        note: r.mode === 'cmyk' ? 'CMYK colors were changed to RGB with a simple formula, so strong colors can look brighter than in print.' : undefined,
      }
    },
    [to, jpg, quality, background],
  )

  return (
    <Batch
      accept=".psd,.psb"
      title="Drop Photoshop files here"
      hint="PSD and PSB. The page shows the merged picture of each file."
      zipName={`psd-to-${jpg ? 'jpg' : 'png'}.zip`}
      convert={convert}
      settingsKey={`${quality} ${background}`}
      fallbackError="This file could not be converted. Save it again in Photoshop and try once more."
      settings={
        jpg ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <RangeField label="JPG quality" value={quality} onChange={setQuality} min={40} max={100} />
            <div className="space-y-1.5">
              <Label htmlFor={colorId}>Color for transparent parts</Label>
              <Input id={colorId} type="color" value={background} onChange={(e) => setBackground(e.currentTarget.value)} className="w-24 cursor-pointer p-1" />
            </div>
          </div>
        ) : undefined
      }
    />
  )
}
