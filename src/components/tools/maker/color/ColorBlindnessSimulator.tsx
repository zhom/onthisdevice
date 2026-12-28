import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn, downloadBlob, nextFrame, stripExtension } from '@/lib/utils'
import type { Rgba } from '../../dev/colorlib'
import { parseColor } from '../../dev/colorlib'
import { Dial } from '../../device/ui'
import type { VisionId } from './colortools'
import { confusedPairs, hexOf, simulateColor, simulatePixels, visionMatrix } from './colortools'

const TYPES: { id: VisionId; label: string; weak: string; note: string }[] = [
  { id: 'deutan', label: 'Deuteranopia', weak: 'Deuteranomaly', note: 'Green cones. The most common kind: about 6 in 100 men have the weak form.' },
  { id: 'protan', label: 'Protanopia', weak: 'Protanomaly', note: 'Red cones. Red also looks much darker. About 2 in 100 men.' },
  { id: 'tritan', label: 'Tritanopia', weak: 'Tritanomaly', note: 'Blue cones. Rare, and as common in women as in men.' },
  { id: 'achroma', label: 'Achromatopsia', weak: 'Weak color vision', note: 'No color at all. About 1 in 30,000 people.' },
]
const PREVIEW = 1200
const SAMPLE = '#d62728\n#2ca02c\n#1f77b4\n#ff7f0e\n#9467bd\n#8c564b'

interface Loaded {
  name: string
  bitmap: ImageBitmap
}

/** A drawing with typical trouble: ripe and unripe fruit, a map and a chart line. */
function samplePicture(): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = 960
  cv.height = 540
  const c = cv.getContext('2d')!
  c.fillStyle = '#f4efe2'
  c.fillRect(0, 0, 960, 540)
  const hues = ['#d7263d', '#f46036', '#e6b422', '#7fb800', '#1b998b', '#2e7fd1', '#5b4bb7', '#c2408f']
  hues.forEach((h, i) => {
    c.fillStyle = h
    c.fillRect(40 + i * 111, 40, 100, 130)
  })
  // Dots in two colors that differ mostly in red and green, with a ring hidden in them.
  for (let x = 0; x < 30; x++)
    for (let y = 0; y < 10; y++) {
      const px = 56 + x * 29
      const py = 215 + y * 29
      const d = Math.hypot(px - 480, (py - 345) * 1.1)
      const ring = d > 70 && d < 118
      const k = ((x * 7 + y * 13) % 5) * 5
      c.fillStyle = ring ? `rgb(${196 + k} ${106 + k} ${72 + k})` : `rgb(${128 + k} ${146 + k} ${70 + k})`
      c.beginPath()
      c.arc(px, py, 9 + ((x * 3 + y * 5) % 4), 0, Math.PI * 2)
      c.fill()
    }
  return cv
}

export default function ColorBlindnessSimulator() {
  const [type, setType] = useState<VisionId>('deutan')
  const [strength, setStrength] = useState(100)
  const [image, setImage] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [split, setSplit] = useState(50)
  const [saving, setSaving] = useState<number | null>(null)
  const [palette, setPalette] = useState(SAMPLE)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const normal = useRef<HTMLCanvasElement>(null)
  const changed = useRef<HTMLCanvasElement>(null)
  const pixels = useRef<ImageData | null>(null)
  const current = useRef<ImageBitmap | null>(null)
  const alive = useRef(true)
  const matrix = useMemo(() => visionMatrix(type, strength / 100), [type, strength])
  const info = TYPES.find((t) => t.id === type)!

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      current.current?.close()
      current.current = null
    }
  }, [])

  // Original pixels at preview size, drawn once per image.
  useEffect(() => {
    const src: ImageBitmap | HTMLCanvasElement = image?.bitmap ?? samplePicture()
    const k = Math.min(1, PREVIEW / Math.max(src.width, src.height))
    const w = Math.max(1, Math.round(src.width * k))
    const h = Math.max(1, Math.round(src.height * k))
    const cv = normal.current
    const out = changed.current
    if (!cv || !out) return
    cv.width = w
    cv.height = h
    out.width = w
    out.height = h
    const c = cv.getContext('2d', { willReadFrequently: true })!
    c.imageSmoothingQuality = 'high'
    c.drawImage(src, 0, 0, w, h)
    pixels.current = c.getImageData(0, 0, w, h)
    setSize({ w, h })
  }, [image])

  useEffect(() => {
    const p = pixels.current
    const out = changed.current
    if (!p || !out || !size) return
    const raf = requestAnimationFrame(() => {
      const copy = new ImageData(new Uint8ClampedArray(p.data), p.width, p.height)
      simulatePixels(copy.data, matrix)
      out.getContext('2d')?.putImageData(copy, 0, 0)
    })
    return () => cancelAnimationFrame(raf)
  }, [matrix, size, image])

  const open = async (files: File[]) => {
    const f = files[0]
    try {
      const bitmap = await createImageBitmap(f)
      if (!alive.current) return bitmap.close()
      current.current?.close()
      current.current = bitmap
      setImage({ name: f.name, bitmap })
      setError(null)
    } catch {
      setError('The browser cannot read this image. Try a JPG, PNG or WebP file.')
    }
  }

  const save = async () => {
    const src: ImageBitmap | HTMLCanvasElement = image?.bitmap ?? samplePicture()
    const cv = document.createElement('canvas')
    try {
      setSaving(0)
      cv.width = src.width
      cv.height = src.height
      const c = cv.getContext('2d', { willReadFrequently: true })
      if (!c) throw new Error('no canvas')
      c.drawImage(src, 0, 0)
      const band = Math.max(1, Math.floor(1_500_000 / src.width))
      for (let y = 0; y < src.height; y += band) {
        const d = c.getImageData(0, y, src.width, Math.min(band, src.height - y))
        simulatePixels(d.data, matrix)
        c.putImageData(d, 0, y)
        setSaving(Math.round((y / src.height) * 100))
        await nextFrame()
        if (!alive.current) return
      }
      const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'))
      if (!blob) throw new Error('no blob')
      downloadBlob(blob, `${image ? stripExtension(image.name) : 'sample'}-${type}.png`)
    } catch {
      setError('The image is too large for this browser. Make it smaller first.')
    } finally {
      cv.width = 0
      if (alive.current) setSaving(null)
    }
  }

  const colors = useMemo(() => {
    const good: { text: string; rgb: Rgba }[] = []
    const bad: string[] = []
    for (const t of palette.split(/[\n;]+|,(?![^(]*\))/)) {
      const s = t.trim()
      if (!s) continue
      const rgb = parseColor(s) ?? parseColor(`#${s}`)
      if (rgb) good.push({ text: s, rgb })
      else bad.push(s)
    }
    return { good: good.slice(0, 24), bad }
  }, [palette])

  const drag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setSplit(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)))
  }, [])

  return (
    <div className="space-y-4">
      <FileDropzone accept="image/*,.jpg,.png,.webp,.avif,.gif,.svg" title="Drop an image or a screenshot here" onFiles={(f) => void open(f)} />
      {error ? <ErrorNote message={error} /> : null}

      <ToolPanel>
        <div role="radiogroup" aria-label="Kind of color vision" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {TYPES.map((t) => (
            <Button key={t.id} type="button" role="radio" aria-checked={t.id === type} variant={t.id === type ? 'default' : 'outline'} className="min-w-0 px-2" onClick={() => setType(t.id)}>
              <span className="truncate">{strength < 100 ? t.weak : t.label}</span>
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{info.note}</p>
        <div
          className="relative cursor-ew-resize touch-pan-y overflow-hidden rounded-lg bg-background select-none"
          dir="ltr"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e)
          }}
        >
          <canvas ref={normal} className="block h-auto w-full" role="img" aria-label="Your image in normal color vision" />
          <canvas ref={changed} className="absolute inset-0 size-full" style={{ clipPath: `inset(0 0 0 ${split}%)` }} role="img" aria-label={`Your image with ${info.label}`} data-simulated />
          <div className="pointer-events-none absolute inset-y-0 w-[3px] bg-foreground outline-2 outline-background" style={{ left: `calc(${split}% - 1.5px)` }} />
        </div>
        <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} aria-label="Position of the dividing line" className="block w-full" dir="ltr" />
        <div className="flex justify-between text-sm" dir="ltr">
          <span>Normal vision</span>
          <span translate="no">{strength < 100 ? info.weak : info.label}</span>
        </div>
        <Dial label="Strength" value={strength} min={10} max={100} step={5} show={`${strength}%`} onChange={setStrength} />
        {saving !== null ? (
          <ProgressPanel label="Changing the colors" value={saving} />
        ) : (
          <Button type="button" onClick={() => void save()}>
            <Download aria-hidden="true" />
            Download in full size
          </Button>
        )}
      </ToolPanel>

      <ToolPanel title="Check a palette">
        <div className="space-y-1.5">
          <Label htmlFor="cb-palette">Colors, one per line</Label>
          <Textarea id="cb-palette" rows={4} className="max-h-60 font-mono" spellCheck={false} value={palette} onChange={(e) => setPalette(e.target.value)} />
          {colors.bad.length ? (
            <p className="text-sm" role="status">
              Not a color: <span translate="no">{colors.bad.slice(0, 4).join(', ')}</span>
            </p>
          ) : null}
        </div>
        {colors.good.length ? (
          <div className="space-y-3">
            <Row label="Normal vision" colors={colors.good.map((c) => c.rgb)} />
            {TYPES.map((t) => {
              const m = visionMatrix(t.id, strength / 100)
              const pairs = confusedPairs(colors.good.map((c) => c.rgb), m)
              return <Row key={t.id} label={strength < 100 ? t.weak : t.label} colors={colors.good.map((c) => simulateColor(c.rgb, m))} pairs={pairs.map(([a, b]) => `${colors.good[a].text} / ${colors.good[b].text}`)} />
            })}
          </div>
        ) : null}
      </ToolPanel>
    </div>
  )
}

function Row({ label, colors, pairs }: { label: string; colors: Rgba[]; pairs?: string[] }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[9rem_1fr] sm:items-center sm:gap-4" data-row={label}>
      <span className="text-sm font-[600]">{label}</span>
      <div>
        <div className="flex h-10 overflow-hidden rounded-md">
          {colors.map((c, i) => (
            <span key={i} className="flex-1 transition-[background-color] duration-300" style={{ background: hexOf(c) }} />
          ))}
        </div>
        {pairs ? (
          <p className={cn('mt-1 text-[0.8125rem]', pairs.length ? 'text-foreground' : 'text-muted-foreground')}>
            {pairs.length ? (
              <span>
                Hard to tell apart: <span translate="no">{pairs.slice(0, 5).join(', ')}</span>
              </span>
            ) : (
              <span>All colors stay different</span>
            )}
          </p>
        ) : null}
      </div>
    </div>
  )
}
