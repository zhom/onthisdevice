import { useEffect, useMemo, useState } from 'react'
import { Check, Download } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { IMAGE_ACCEPT, createCanvas, decodeImage, get2d } from '@/components/tools/image-edit/image-utils'
import { Button } from '@/components/ui/button'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { hexOf, hslOf, toOklab } from '@/lib/files/image/color'
import { extractPalette, writeAse, type PaletteColor } from '@/lib/files/image/palette'
import { errorText } from '@/lib/files/jobs'
import { downloadBlob, stripExtension } from '@/lib/utils'
import { RangeField, SelectField } from '../shared/fields'

/** The colors are counted on a small copy. It has enough pixels for shares of 0.1%. */
const SAMPLE_SIDE = 360

const NOTATIONS = [
  { value: 'hex', label: 'HEX' },
  { value: 'rgb', label: 'RGB' },
  { value: 'hsl', label: 'HSL' },
] as const
type Notation = (typeof NOTATIONS)[number]['value']
const ORDERS = [
  { value: 'share', label: 'Most common first' },
  { value: 'light', label: 'Dark to light' },
] as const

function write({ rgb }: PaletteColor, notation: Notation): string {
  if (notation === 'hex') return hexOf(rgb)
  if (notation === 'rgb') return `rgb(${rgb.join(', ')})`
  const [h, s, l] = hslOf(rgb)
  return `hsl(${h}, ${s}%, ${l}%)`
}

function Swatch({ color, text }: { color: PaletteColor; text: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])
  const ink = toOklab(color.rgb)[0] > 0.62 ? '#000000' : '#ffffff'
  const percent = color.share * 100
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
        aria-label={`Copy ${text}`}
        className="grid h-24 w-full cursor-pointer place-items-center rounded-lg outline-none transition-[scale] duration-150 ease-(--ease-out) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97] motion-reduce:active:scale-100"
        style={{ backgroundColor: hexOf(color.rgb), color: ink }}
      >
        {copied ? <Check className="size-6" aria-hidden="true" /> : null}
      </button>
      <p className="mt-1.5 truncate font-mono text-[0.8125rem]" translate="no">
        {text}
      </p>
      <p className="num text-[0.8125rem] text-muted-foreground" role={copied ? 'status' : undefined}>
        {copied ? 'Copied' : `${percent < 1 ? percent.toFixed(1) : Math.round(percent)}%`}
      </p>
    </li>
  )
}

export default function ImagePalette() {
  const [file, setFile] = useState<File | null>(null)
  const [sample, setSample] = useState<Uint8ClampedArray | null>(null)
  const [count, setCount] = useState(6)
  const [notation, setNotation] = useState<Notation>('hex')
  const [order, setOrder] = useState<(typeof ORDERS)[number]['value']>('share')
  const [error, setError] = useState<string | null>(null)
  const url = useObjectUrl(file)

  useEffect(() => {
    if (!file) return
    let live = true
    setSample(null)
    setError(null)
    decodeImage(file).then(
      ({ bitmap, width, height }) => {
        const scale = Math.min(1, SAMPLE_SIDE / Math.max(width, height))
        const canvas = createCanvas(width * scale, height * scale)
        const ctx = get2d(canvas, { willReadFrequently: true })
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        bitmap.close()
        if (live) setSample(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
      },
      (err: unknown) => live && setError(errorText(err, err instanceof Error ? err.message : 'The picture could not be opened.')),
    )
    return () => {
      live = false
    }
  }, [file])

  const colors = useMemo(() => {
    if (!sample) return []
    const found = extractPalette(sample, count)
    return order === 'share' ? found : [...found].sort((a, b) => toOklab(a.rgb)[0] - toOklab(b.rgb)[0])
  }, [sample, count, order])

  const css = `:root {\n${colors.map((c, i) => `  --color-${i + 1}: ${write(c, notation)};`).join('\n')}\n}\n`
  const base = file ? stripExtension(file.name) : 'picture'
  const saveStrip = () => {
    const canvas = createCanvas(200 * colors.length, 200)
    const ctx = get2d(canvas)
    colors.forEach((c, i) => {
      ctx.fillStyle = hexOf(c.rgb)
      ctx.fillRect(i * 200, 0, 200, 200)
    })
    canvas.toBlob((blob) => blob && downloadBlob(blob, `${base}-palette.png`), 'image/png')
  }

  return (
    <div className="space-y-4">
      <FileDropzone accept={IMAGE_ACCEPT} onFiles={(f) => setFile(f[0] ?? null)} title="Drop a picture here" hint="A photo, a painting, a logo or a screenshot." />
      {error ? <ErrorNote title="The picture did not open" message={error} /> : null}
      {file && url && !error ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
            <img src={url} alt="" className="mx-auto block max-h-80 max-w-full rounded-lg" />
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4" aria-label="Colors">
              {colors.map((c) => (
                <Swatch key={hexOf(c.rgb)} color={c} text={write(c, notation)} />
              ))}
            </ul>
            {sample && colors.length < count ? <p className="text-sm text-muted-foreground">The picture has fewer different colors than you asked for.</p> : null}
          </div>
          <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
            <RangeField label="Number of colors" value={count} onChange={setCount} min={2} max={16} />
            <SelectField label="Order" value={order} onChange={setOrder} options={ORDERS} />
            <SelectField label="Write colors as" value={notation} onChange={setNotation} options={NOTATIONS} />
            <div className="flex flex-wrap gap-2">
              <CopyButton value={colors.map((c) => write(c, notation)).join('\n')} label="Copy all" />
              <CopyButton value={css} label="Copy as CSS" />
              <Button type="button" variant="outline" size="sm" disabled={colors.length === 0} onClick={saveStrip}>
                <Download className="size-4" aria-hidden="true" />
                PNG
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={colors.length === 0} onClick={() => downloadBlob(writeAse(colors.map((c) => c.rgb)), `${base}.ase`)}>
                <Download className="size-4" aria-hidden="true" />
                Adobe swatches (ASE)
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
