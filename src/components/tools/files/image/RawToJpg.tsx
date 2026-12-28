import { useState } from 'react'
import { runJob } from '@/lib/files/jobs'
import type { RawRequest, RawResult } from '@/lib/files/raw/worker'
import { formatBytes, stripExtension } from '@/lib/utils'
import { SelectField } from '../shared/fields'
import { Batch, type BatchOutput } from './Batch'

const spawn = () => new Worker(new URL('../../../../lib/files/raw/worker.ts', import.meta.url), { type: 'module', name: 'raw' })

const TURN = [
  { value: 'keep', label: 'Keep the camera JPG as it is' },
  { value: 'upright', label: 'Turn the pixels and save again' },
] as const
type Turn = (typeof TURN)[number]['value']

/** A preview below this share of the sensor pixels is too small to stand in for the photo. */
const SMALL_SHARE = 0.4
const SMALL_PIXELS = 2_000_000

const megapixels = (w: number, h: number): string => ((w * h) / 1e6).toFixed(1)

async function convert(file: File, turn: Turn, signal: AbortSignal): Promise<BatchOutput> {
  const r = await runJob<RawRequest, RawResult>(spawn, { file, upright: turn === 'upright' }, { signal })
  const pixels = r.width * r.height
  const small = r.sensor ? pixels < r.sensor.width * r.sensor.height * SMALL_SHARE : pixels < SMALL_PIXELS
  return {
    blob: r.blob,
    name: `${stripExtension(file.name)}.jpg`,
    facts: [`${r.width} × ${r.height}`, `${megapixels(r.width, r.height)} MP`, formatBytes(r.blob.size), r.camera].filter(Boolean).join(', '),
    note: small ? 'The camera saved only a small preview in this file. For the full size, export the RAW file from the program of the camera maker, or from darktable or RawTherapee.' : undefined,
  }
}

export default function RawToJpg({ accept, title }: { accept: string; title: string }) {
  const [turn, setTurn] = useState<Turn>('keep')
  const [run, setRun] = useState(() => (file: File, signal: AbortSignal) => convert(file, 'keep', signal))
  return (
    <Batch
      accept={accept}
      title={title}
      hint="The page takes out the JPG that the camera stored inside."
      zipName="raw-photos.zip"
      convert={run}
      settingsKey={turn}
      fallbackError="This file could not be read. Copy it from the camera or card again."
      settings={
        <SelectField
          label="Rotation"
          value={turn}
          onChange={(value) => {
            setTurn(value)
            setRun(() => (file: File, signal: AbortSignal) => convert(file, value, signal))
          }}
          options={TURN}
          hint={turn === 'keep' ? 'No quality loss. The rotation is stored in the photo data, which almost every program reads.' : 'For programs that show portrait photos on their side. Saves at 95% quality.'}
          className="max-w-md"
        />
      }
    />
  )
}
