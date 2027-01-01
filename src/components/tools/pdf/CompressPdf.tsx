import { useCallback, useRef, useState } from 'react'
import { Shrink, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { ResultStat } from '@/components/shared/ResultStat'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { formatBytes, formatNumber, stripExtension } from '@/lib/utils'
import { CANCELLED, PRESETS as SIZES, compressPdf, type CompressWish } from './compress'
import {
  humanPdfError,
  loadPdfLib,
  outputName,
  pdfBlob,
  percentSaved,
  readFileBytes,
} from './pdf-shared'
import { countOf } from '@/lib/i18n/count'

type Preset = 'strong' | 'recommended' | 'light' | 'custom'
type Mode = CompressWish['mode']

const PRESETS: Record<Exclude<Preset, 'custom'>, { dpi: number; quality: number; label: string; blurb: string }> = {
  strong: {
    ...SIZES.strong,
    label: 'Strong: smallest file',
    blurb: 'For reading on screen. Small print can go soft.',
  },
  recommended: {
    ...SIZES.recommended,
    label: 'Recommended: balanced',
    blurb: 'For email and the web.',
  },
  light: {
    ...SIZES.light,
    label: 'Light: best quality',
    blurb: 'Close to print quality, with a smaller saving.',
  },
}

interface CompressResult {
  blob: Blob
  filename: string
  before: number
  after: number
  pages: number
  mode: Mode
  /** Every attempt came out larger, so this is the untouched original. */
  kept: boolean
}

export default function CompressPdf() {
  const [file, setFile] = useState<File | null>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [mode, setMode] = useState<Mode>('raster')
  const [preset, setPreset] = useState<Preset>('recommended')
  const [dpi, setDpi] = useState(110)
  const [quality, setQuality] = useState(62)
  const [grayscale, setGrayscale] = useState(false)
  const [stripMeta, setStripMeta] = useState(true)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('Working…')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CompressResult | null>(null)
  const cancelled = useRef(false)

  const effectiveDpi = preset === 'custom' ? dpi : PRESETS[preset].dpi
  const effectiveQuality = preset === 'custom' ? quality / 100 : PRESETS[preset].quality

  const onFiles = useCallback(async (files: File[]) => {
    const next = files[0]
    if (!next) return
    setError(null)
    setResult(null)
    setFile(next)
    setBytes(null)
    setPageCount(0)
    try {
      const data = await readFileBytes(next)
      const { PDFDocument } = await loadPdfLib()
      const doc = await PDFDocument.load(data, { updateMetadata: false })
      setBytes(data)
      setPageCount(doc.getPageCount())
    } catch (err) {
      setError(humanPdfError(err, next.name))
      setFile(null)
    }
  }, [])

  const run = async () => {
    if (!bytes || !file) return
    cancelled.current = false
    setBusy(true)
    setError(null)
    setResult(null)
    setProgress(0)
    setProgressLabel(mode === 'raster' ? 'Rendering pages…' : 'Making the PDF…')
    try {
      const done = await compressPdf(
        bytes,
        { mode, dpi: effectiveDpi, quality: effectiveQuality, grayscale, stripMeta },
        {
          cancelled: () => cancelled.current,
          onPage: (page, total) => {
            if (mode === 'raster') setProgressLabel(`Compressing page ${page} of ${total}…`)
            setProgress(Math.round((page / total) * 95))
          },
          onSecondTry: () => setProgressLabel('Trying the lossless clean-up…'),
        },
      )
      const blob = pdfBlob(done.bytes)
      setResult({
        blob,
        filename: done.kept ? file.name : outputName(file.name, '-compressed'),
        before: file.size,
        after: blob.size,
        pages: pageCount,
        mode: done.mode,
        kept: done.kept,
      })
      setProgress(100)
    } catch (err) {
      if (err instanceof Error && err.message === CANCELLED) {
        setError('Canceled. Your file was not changed.')
      } else {
        setError(humanPdfError(err, file.name))
      }
    } finally {
      setBusy(false)
    }
  }

  const saved = result ? percentSaved(result.before, result.after) : 0

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        maxSizeMb={500}
        onFiles={(files) => void onFiles(files)}
        title={file ? 'Choose a different PDF' : 'Drop a PDF here'}
      />

      {error && <ErrorNote message={error} />}

      {file && pageCount > 0 && (
        <ToolPanel
          title="Compression settings"
          description={`${file.name} · ${countOf(pageCount, 'page', 'pages')} · ${formatBytes(file.size)}`}
          footer={
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => void run()} disabled={busy}>
                <Shrink className="me-2 size-4" aria-hidden="true" />
                Compress PDF
              </Button>
              {busy && (
                <Button variant="ghost" onClick={() => (cancelled.current = true)}>
                  Cancel
                </Button>
              )}
            </div>
          }
        >
          <RadioGroup
            value={mode}
            onValueChange={(v) => {
              setMode(v as Mode)
              setResult(null)
            }}
            className="gap-3"
          >
            <div className="rounded-lg bg-muted p-3">
              <div className="flex items-center gap-2">
                <RadioGroupItem value="raster" id="cmp-raster" />
                <Label htmlFor="cmp-raster" className="font-medium">
                  Quality presets: large savings
                </Label>
              </div>
              <p className="mt-1 ps-6 text-xs text-muted-foreground">
                Each page becomes a JPEG image. Best for scans and files with many images. You cannot select the
                text afterward.
              </p>

              {mode === 'raster' && (
                <div className="mt-3 space-y-3 ps-6">
                  <RadioGroup
                    value={preset}
                    onValueChange={(v) => {
                      setPreset(v as Preset)
                      setResult(null)
                    }}
                    className="gap-2"
                  >
                    {(Object.keys(PRESETS) as Array<keyof typeof PRESETS>).map((key) => (
                      <div key={key} className="flex items-start gap-2">
                        <RadioGroupItem value={key} id={`preset-${key}`} className="mt-1" />
                        <Label htmlFor={`preset-${key}`} className="font-normal">
                          <span className="font-medium">{PRESETS[key].label}</span>
                          <span className="block text-xs text-muted-foreground">
                            {PRESETS[key].dpi} DPI · JPEG quality {Math.round(PRESETS[key].quality * 100)} ·{' '}
                            {PRESETS[key].blurb}
                          </span>
                        </Label>
                      </div>
                    ))}
                    <div className="flex items-start gap-2">
                      <RadioGroupItem value="custom" id="preset-custom" className="mt-1" />
                      <Label htmlFor="preset-custom" className="font-normal">
                        <span className="font-medium">Custom</span>
                        <span className="block text-xs text-muted-foreground">
                          Choose the resolution and JPEG quality yourself.
                        </span>
                      </Label>
                    </div>
                  </RadioGroup>

                  {preset === 'custom' && (
                    <div className="grid gap-4 rounded-lg bg-muted p-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="dpi-slider">Resolution: {dpi} DPI</Label>
                        <Slider
                          id="dpi-slider"
                          min={36}
                          max={300}
                          step={6}
                          value={[dpi]}
                          onValueChange={([v]) => {
                            setDpi(v)
                            setResult(null)
                          }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="quality-slider">JPEG quality: {quality}</Label>
                        <Slider
                          id="quality-slider"
                          min={20}
                          max={95}
                          step={1}
                          value={[quality]}
                          onValueChange={([v]) => {
                            setQuality(v)
                            setResult(null)
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="grayscale"
                      checked={grayscale}
                      onCheckedChange={(v) => {
                        setGrayscale(v === true)
                        setResult(null)
                      }}
                    />
                    <Label htmlFor="grayscale" className="font-normal">
                      Convert pages to grayscale (saves more on color scans)
                    </Label>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-lg bg-muted p-3">
              <div className="flex items-center gap-2">
                <RadioGroupItem value="lossless" id="cmp-lossless" />
                <Label htmlFor="cmp-lossless" className="font-medium">
                  Lossless clean-up: keeps text selectable
                </Label>
              </div>
              <p className="mt-1 ps-6 text-xs text-muted-foreground">
                Cleans up the file structure. The pages stay the same, and the file is usually 2–20% smaller.
              </p>
              {mode === 'lossless' && (
                <div className="mt-3 flex items-center gap-2 ps-6">
                  <Checkbox
                    id="strip-meta"
                    checked={stripMeta}
                    onCheckedChange={(v) => {
                      setStripMeta(v === true)
                      setResult(null)
                    }}
                  />
                  <Label htmlFor="strip-meta" className="font-normal">
                    Remove title, author and other metadata
                  </Label>
                </div>
              )}
            </div>
          </RadioGroup>
        </ToolPanel>
      )}

      {busy && <ProgressPanel label={progressLabel} value={progress} />}

      {result && !busy && (
        <ToolPanel
          title="Compression finished"
          description={
            result.kept
              ? 'The original is the smallest version.'
              : result.mode === 'raster'
                ? `Pages were saved at ${effectiveDpi} DPI.`
                : 'The file structure was cleaned up. The pages are unchanged.'
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <ResultStat label="Before" value={formatBytes(result.before)} />
            <ResultStat label="After" value={formatBytes(result.after)} emphasis />
            <ResultStat
              label={saved >= 0 ? 'Saved' : 'Increase'}
              value={`${formatNumber(Math.abs(saved), 1)}%`}
              hint={`${formatBytes(Math.abs(result.before - result.after))} ${saved >= 0 ? 'smaller' : 'larger'}`}
            />
          </div>

          {result.kept ? (
            <p role="status" className="flex items-start gap-2 mt-4 rounded-lg bg-muted p-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                Compressing made this file larger, so you get the original back.
              </span>
            </p>
          ) : saved <= 0.5 ? (
            <p role="status" className="flex items-start gap-2 mt-4 rounded-lg bg-muted p-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                This file had little to remove.{' '}
                {result.mode === 'lossless' ? 'If it has mostly scanned pages, try a quality preset.' : 'Only a lower DPI or grayscale can make it smaller.'}
              </span>
            </p>
          ) : result.mode !== mode ? (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              The images were larger than the original pages, so the pages are unchanged and only the structure
              was cleaned up. You can still select the text.
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <DownloadButton
              blob={result.blob}
              filename={result.filename}
              label={result.kept ? 'Download original PDF' : 'Download compressed PDF'}
            />
            <span className="text-xs text-muted-foreground">
              Saved as {stripExtension(result.filename)}.pdf
            </span>
          </div>
        </ToolPanel>
      )}
    </div>
  )
}
