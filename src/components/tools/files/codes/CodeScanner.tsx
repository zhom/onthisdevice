/** Reads QR codes and barcodes from pictures, a pasted screenshot or the camera. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera as CameraIcon, RotateCcw } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { useCaptureSupport } from '@/components/tools/media/_gif-audio-capture'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { countOf } from '@/lib/i18n/count'
import { errorText, isCancel, jobWorker, type JobWorker } from '@/lib/files/jobs'
import { readContent } from '@/lib/files/codes/content'
import type { FoundCode, ScanRequest, ScanResult } from '@/lib/files/codes/types'
import { CameraView } from './CameraView'
import { Outlines } from './Outlines'
import { ResultCard } from './ResultCard'
import { useCamera } from './useCamera'

const spawn = () => new Worker(new URL('../../../../lib/files/codes/worker.ts', import.meta.url), { type: 'module', name: 'codes' })

interface Picture extends ScanResult {
  id: number
  file: File
  error: string | null
}

const csvCell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

function toCsv(rows: { source: string; code: FoundCode }[]): Blob {
  const lines = rows.map(({ source, code }) => [source, code.formatLabel, readContent(code.text, code.format, code.binary).kindLabel, code.text].map(csvCell).join(','))
  return new Blob([['Source,Format,Type,Text', ...lines, ''].join('\r\n')], { type: 'text/csv' })
}

function PictureResult({ picture }: { picture: Picture }) {
  const url = useObjectUrl(picture.file)
  const { codes } = picture
  return (
    <section className="space-y-4" aria-label={picture.file.name}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-card p-4 sm:p-5">
          {url && !picture.error ? (
            <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg bg-muted">
              <img src={url} alt="" className="block max-h-96 max-w-full" />
              <Outlines codes={codes} width={picture.width} height={picture.height} numbered={codes.length > 1} />
            </div>
          ) : null}
          <p className="mt-3 truncate text-[0.8125rem] text-muted-foreground" translate="no">
            {picture.file.name}
          </p>
        </div>
        <div className="space-y-4">
          {picture.error ? <ErrorNote title="The picture did not open" message={picture.error} /> : null}
          {!picture.error && codes.length === 0 ? (
            <ErrorNote title="No code found" message="Crop the picture to the code, or take a sharper one with the whole code and its white edge in view. Glare and strong angles also hide codes." />
          ) : null}
          {codes.map((code, i) => (
            <ResultCard key={`${i}-${code.text}`} code={code} number={codes.length > 1 ? i + 1 : undefined} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default function CodeScanner({ variant }: { variant: 'qr' | 'barcode' }) {
  const camera = useCamera()
  const canUseCamera = useCaptureSupport()
  const [pictures, setPictures] = useState<Picture[]>([])
  const [scanned, setScanned] = useState<FoundCode[]>([])
  const [keepGoing, setKeepGoing] = useState(false)
  const [left, setLeft] = useState(0)
  const readerRef = useRef<JobWorker<ScanRequest, ScanResult> | null>(null)
  const nextId = useRef(0)

  const reader = useCallback(() => (readerRef.current ??= jobWorker<ScanRequest, ScanResult>(spawn)), [])
  useEffect(
    () => () => {
      readerRef.current?.dispose()
      readerRef.current = null
    },
    [],
  )

  const addFiles = async (files: File[]) => {
    camera.stop()
    setLeft((n) => n + files.length)
    for (const file of files) {
      try {
        const result = await reader().run({ type: 'file', file })
        setPictures((list) => [{ ...result, id: ++nextId.current, file, error: null }, ...list])
      } catch (err) {
        if (isCancel(err)) return
        const error = errorText(err, 'The picture could not be read. Try a screenshot of it.')
        setPictures((list) => [{ codes: [], width: 0, height: 0, id: ++nextId.current, file, error }, ...list])
      }
      setLeft((n) => n - 1)
    }
  }

  const onCameraCodes = (codes: FoundCode[]) => {
    setScanned((list) => {
      const fresh = codes.filter((c) => !list.some((o) => o.text === c.text && o.format === c.format))
      return fresh.length > 0 ? [...fresh, ...list] : list
    })
    if (!keepGoing) camera.stop()
  }

  const rows = [...scanned.map((code) => ({ source: 'Camera', code })), ...pictures.flatMap((p) => p.codes.map((code) => ({ source: p.file.name, code })))]
  const empty = pictures.length === 0 && scanned.length === 0
  const qr = variant === 'qr'

  return (
    <div className="space-y-4">
      {camera.stream ? (
        <CameraView camera={camera} reader={reader()} keepGoing={keepGoing} onKeepGoing={setKeepGoing} onCodes={onCameraCodes} />
      ) : (
        <>
          <FileDropzone accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,image/*" multiple onFiles={(f) => void addFiles(f)} title={qr ? 'Drop a picture of a QR code' : 'Drop a picture of a barcode'} hint="A photo or a screenshot works." />
          {canUseCamera ? (
            <Button type="button" variant={empty ? 'secondary' : 'outline'} size="lg" className="w-full sm:w-auto" onClick={() => void camera.start()} disabled={camera.starting}>
              <CameraIcon className="size-4" aria-hidden="true" />
              {camera.starting ? 'Starting the camera…' : scanned.length > 0 ? 'Scan another code' : 'Scan with the camera'}
            </Button>
          ) : null}
        </>
      )}

      {camera.error ? <ErrorNote title="The camera did not start" message={camera.error} onRetry={() => void camera.start()} /> : null}
      {left > 0 ? <ProgressPanel label="Looking for codes…" /> : null}

      {rows.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="me-auto text-[0.9375rem] font-[620]" role="status">
            {countOf(rows.length, 'code', 'codes')} found
          </p>
          <CopyButton value={rows.map((r) => r.code.text).join('\n')} label="Copy all" />
          <DownloadButton blob={toCsv(rows)} filename="codes.csv" label="Download CSV" size="sm" variant="outline" />
        </div>
      ) : null}

      {scanned.map((code) => (
        <ResultCard key={`${code.format}-${code.text}`} code={code} />
      ))}
      {pictures.map((p) => (
        <PictureResult key={p.id} picture={p} />
      ))}

      {empty ? null : (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setPictures([])
            setScanned([])
          }}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Clear the results
        </Button>
      )}
    </div>
  )
}
