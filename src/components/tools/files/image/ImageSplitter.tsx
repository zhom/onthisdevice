import { useEffect, useMemo, useRef, useState } from 'react'
import { FileArchive } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { IMAGE_ACCEPT, createCanvas, decodeImage, encodeCanvas, formatFromFile, get2d, outputName, type OutputFormat } from '@/components/tools/image-edit/image-utils'
import { Button } from '@/components/ui/button'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import type { ZipInput } from '@/lib/files/archive/zip-write'
import { gridTiles, sizeTiles, type Tile } from '@/lib/files/image/grid'
import { CancelledError, UserError, errorText, isCancel, runJob } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { downloadBlob, formatBytes, nextFrame, stripExtension } from '@/lib/utils'
import { spawnArchive } from '../archive/useArchive'
import { MoreOptions, NumberField, SelectField, SourceRow, SwitchField } from '../shared/fields'

const LAYOUTS = [
  { value: '3x3', label: '3 × 3 grid' },
  { value: '1x3', label: '3 side by side' },
  { value: '3x1', label: '3 on top of each other' },
  { value: '2x2', label: '2 × 2 grid' },
  { value: 'grid', label: 'Other rows and columns' },
  { value: 'size', label: 'Tiles of a fixed size' },
] as const
type Layout = (typeof LAYOUTS)[number]['value']
const FORMATS = [
  { value: 'same', label: 'Same as the picture' },
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPG' },
  { value: 'webp', label: 'WebP' },
] as const
const MAX_TILES = 2500

interface Picture {
  file: File
  bitmap: ImageBitmap
  width: number
  height: number
}

export default function ImageSplitter() {
  const [picture, setPicture] = useState<Picture | null>(null)
  const [layout, setLayout] = useState<Layout>('3x3')
  const [rows, setRows] = useState(4)
  const [columns, setColumns] = useState(4)
  const [tile, setTile] = useState({ width: 512, height: 512 })
  const [square, setSquare] = useState(false)
  const [gap, setGap] = useState(0)
  const [reverse, setReverse] = useState(false)
  const [format, setFormat] = useState<(typeof FORMATS)[number]['value']>('same')
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  const current = useRef<Picture | null>(null)
  const url = useObjectUrl(picture?.file)

  useEffect(
    () => () => {
      abort.current?.abort()
      current.current?.bitmap.close()
      current.current = null
    },
    [],
  )

  const take = async (file: File) => {
    setError(null)
    try {
      const next = { file, ...(await decodeImage(file)) }
      current.current?.bitmap.close()
      current.current = next
      setPicture(next)
    } catch (err) {
      setError(errorText(err, err instanceof Error ? err.message : 'The picture could not be opened.'))
    }
  }

  const grid = useMemo(() => {
    if (!picture) return null
    try {
      const [r, c] = layout === 'grid' ? [rows, columns] : layout.split('x').map(Number)
      const cut = layout === 'size' ? sizeTiles(picture.width, picture.height, tile.width, tile.height) : gridTiles(picture.width, picture.height, { rows: r, columns: c, square, gap })
      if (cut.tiles.length > MAX_TILES) throw new UserError(`This gives more than ${MAX_TILES} tiles. Use larger tiles.`)
      return { ...cut, error: null }
    } catch (err) {
      return { area: null, tiles: [], error: errorText(err, 'This grid does not fit.') }
    }
  }, [picture, layout, rows, columns, tile, square, gap])

  const numberOf = (index: number): number => (reverse && grid ? grid.tiles.length - index : index + 1)

  const cut = async (p: Picture, t: Tile, index: number): Promise<{ blob: Blob; name: string }> => {
    const out: OutputFormat = format === 'same' ? formatFromFile(p.file) : format
    const canvas = createCanvas(t.width, t.height)
    const ctx = get2d(canvas)
    if (out === 'jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, t.width, t.height)
    }
    ctx.drawImage(p.bitmap, t.x, t.y, t.width, t.height, 0, 0, t.width, t.height)
    const blob = await encodeCanvas(canvas, out, 0.94)
    canvas.width = 0
    const digits = String(grid?.tiles.length ?? 1).length
    return { blob, name: outputName(p.file, `-${String(numberOf(index)).padStart(digits, '0')}-row${t.row + 1}-col${t.column + 1}`, out) }
  }

  const single = async (index: number) => {
    if (!picture || !grid) return
    try {
      const { blob, name } = await cut(picture, grid.tiles[index], index)
      downloadBlob(blob, name)
    } catch (err) {
      setError(errorText(err, 'This tile could not be saved.'))
    }
  }

  const all = async () => {
    if (!picture || !grid) return
    const controller = new AbortController()
    abort.current = controller
    setProgress(0)
    setError(null)
    try {
      const inputs: ZipInput[] = []
      for (const [i, t] of grid.tiles.entries()) {
        if (controller.signal.aborted) throw new CancelledError()
        const { blob, name } = await cut(picture, t, i)
        inputs.push({ path: name, file: blob, modified: Date.now() })
        setProgress(((i + 1) / grid.tiles.length) * 95)
        if (i % 4 === 3) await nextFrame()
      }
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', level: 0, inputs }, { signal: controller.signal })
      if (out.type === 'blob') downloadBlob(out.blob, `${stripExtension(picture.file.name)}-tiles.zip`)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The tiles could not be saved.'))
    }
    setProgress(null)
  }

  const busy = progress !== null
  const count = grid?.tiles.length ?? 0
  const first = grid?.tiles[0]
  return (
    <div className="space-y-4">
      <FileDropzone accept={IMAGE_ACCEPT} onFiles={(f) => f[0] && void take(f[0])} title="Drop a picture here" hint="It is cut into equal tiles." disabled={busy} />
      {picture ? <SourceRow name={picture.file.name} facts={`${picture.width} × ${picture.height}, ${formatBytes(picture.file.size)}`} /> : null}
      <div className={picture ? 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]' : undefined}>
        {picture && url && grid ? (
          <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
            <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg bg-muted">
              <img src={url} alt="" className="block max-h-[65vh] max-w-full" />
              {grid.area ? (
                <>
                  <svg viewBox={`0 0 ${picture.width} ${picture.height}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
                    <path d={`M0 0H${picture.width}V${picture.height}H0Z ${grid.tiles.map((t) => `M${t.x} ${t.y}v${t.height}h${t.width}v${-t.height}Z`).join('')}`} fillRule="evenodd" className="fill-background" opacity="0.8" />
                    {[{ c: 'stroke-background', w: 3 }, { c: 'stroke-foreground', w: 1 }].map((line) => (
                      <path key={line.c} d={grid.tiles.map((t) => `M${t.x} ${t.y}h${t.width}v${t.height}h${-t.width}Z`).join('')} fill="none" className={line.c} strokeWidth={line.w} vectorEffect="non-scaling-stroke" />
                    ))}
                  </svg>
                  {count <= 100
                    ? grid.tiles.map((t, i) => (
                        <button
                          key={`${t.row}-${t.column}`}
                          type="button"
                          onClick={() => void single(i)}
                          aria-label={`Download tile ${numberOf(i)}`}
                          className="absolute grid cursor-pointer place-items-center outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset [&:hover>span]:scale-125"
                          style={{ left: `${(t.x / picture.width) * 100}%`, top: `${(t.y / picture.height) * 100}%`, width: `${(t.width / picture.width) * 100}%`, height: `${(t.height / picture.height) * 100}%` }}
                        >
                          <span className="num grid min-w-7 place-items-center rounded-sm bg-foreground px-1.5 py-0.5 text-sm font-[700] text-background transition-[scale] duration-150 ease-(--ease-out) motion-reduce:transition-none">{numberOf(i)}</span>
                        </button>
                      ))
                    : null}
                </>
              ) : null}
            </div>
            {grid.error ? (
              <ErrorNote title="This grid does not fit" message={grid.error} />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <p className="num me-auto text-sm text-muted-foreground" role="status">
                  {countOf(count, 'tile', 'tiles')}
                  {first ? `, ${first.width} × ${first.height} each` : ''}
                </p>
                <Button type="button" onClick={() => void all()} disabled={busy}>
                  <FileArchive className="size-4" aria-hidden="true" />
                  Download all as ZIP
                </Button>
              </div>
            )}
            <p className="text-[0.8125rem] text-muted-foreground">Press a tile to save only that one.</p>
          </div>
        ) : null}
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
          <SelectField label="Cut into" value={layout} onChange={setLayout} options={LAYOUTS} disabled={busy} />
          {layout === 'grid' ? (
            <div className="grid grid-cols-2 gap-4">
              <NumberField label="Rows" value={rows} onChange={(v) => setRows(Math.round(v))} min={1} max={50} disabled={busy} />
              <NumberField label="Columns" value={columns} onChange={(v) => setColumns(Math.round(v))} min={1} max={50} disabled={busy} />
            </div>
          ) : null}
          {layout === 'size' ? (
            <div className="grid grid-cols-2 gap-4">
              <NumberField label="Width" value={tile.width} onChange={(v) => setTile((o) => ({ ...o, width: Math.round(v) }))} min={8} max={16000} suffix="px" disabled={busy} />
              <NumberField label="Height" value={tile.height} onChange={(v) => setTile((o) => ({ ...o, height: Math.round(v) }))} min={8} max={16000} suffix="px" disabled={busy} />
            </div>
          ) : (
            <SwitchField label="Square tiles" checked={square} onChange={setSquare} hint="Cuts a little off the edges so that every tile is square." disabled={busy} />
          )}
          <SwitchField label="Number from the last tile" checked={reverse} onChange={setReverse} hint="For a profile grid that shows the newest post first. Post number 1 first." disabled={busy} />
          <MoreOptions>
            {layout !== 'size' ? <NumberField label="Leave out between the tiles" value={gap} onChange={(v) => setGap(Math.round(v))} min={0} max={2000} suffix="px" hint="For wall panels or the frames of a sprite sheet." disabled={busy} /> : null}
            <SelectField label="Save as" value={format} onChange={setFormat} options={FORMATS} disabled={busy} />
          </MoreOptions>
        </div>
      </div>
      {busy ? <ProgressPanel label="Cutting the picture…" value={progress} /> : null}
      {error ? <ErrorNote title="The picture was not cut" message={error} /> : null}
    </div>
  )
}
