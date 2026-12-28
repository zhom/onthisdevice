/** Applies one setting to one or many pictures: live preview of the chosen one, ZIP of all. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FileArchive, RotateCcw } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { IMAGE_ACCEPT } from '@/components/tools/image-edit/image-utils'
import { Button } from '@/components/ui/button'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { uniqueNames } from '@/lib/files/archive/names'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import { CancelledError, errorText, isCancel, runJob } from '@/lib/files/jobs'
import type { ZipInput } from '@/lib/files/archive/zip-write'
import { countOf } from '@/lib/i18n/count'
import { cn, downloadBlob, formatBytes } from '@/lib/utils'
import { spawnArchive } from '../archive/useArchive'

export interface Edited {
  blob: Blob
  name: string
  width: number
  height: number
}

/** A soft pixel pattern that shows through transparent parts. */
const CHECKER = { backgroundImage: 'conic-gradient(var(--muted) 25%, var(--background) 0 50%, var(--muted) 0 75%, var(--background) 0)', backgroundSize: '16px 16px' }

function Thumb({ file, active, onClick }: { file: File; active: boolean; onClick: () => void }) {
  const url = useObjectUrl(file)
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-label={file.name} className={cn('size-16 cursor-pointer overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring', active && 'ring-2 ring-foreground')}>
      {url ? <img src={url} alt="" loading="lazy" className="size-full object-cover" /> : null}
    </button>
  )
}

export function LiveEdit({ title, hint, zipName, settings, edit, pixelated = false }: { title: string; hint: string; zipName: string; settings: ReactNode; /** Changes when a setting changes, so keep it stable with useCallback. */ edit: (file: File, signal: AbortSignal) => Promise<Edited>; pixelated?: boolean }) {
  const [files, setFiles] = useState<File[]>([])
  const [at, setAt] = useState(0)
  const [result, setResult] = useState<Edited | null>(null)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [zipping, setZipping] = useState<number | null>(null)
  const zipAbort = useRef<AbortController | null>(null)
  const url = useObjectUrl(result?.blob)
  const file = files[at]
  useEffect(() => () => zipAbort.current?.abort(), [])

  useEffect(() => {
    if (!file) {
      setResult(null)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setWorking(true)
      edit(file, controller.signal)
        .then((next) => {
          if (controller.signal.aborted) return
          setResult(next)
          setError(null)
        })
        .catch((err: unknown) => {
          if (isCancel(err) || controller.signal.aborted) return
          setResult(null)
          setError(errorText(err, err instanceof Error ? err.message : 'This picture could not be changed.'))
        })
        .finally(() => !controller.signal.aborted && setWorking(false))
    }, 80)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [file, edit])

  const zip = async () => {
    const controller = new AbortController()
    zipAbort.current = controller
    setZipping(0)
    try {
      const done: ZipInput[] = []
      for (const [i, f] of files.entries()) {
        const out = await edit(f, controller.signal)
        if (controller.signal.aborted) throw new CancelledError()
        done.push({ path: out.name, file: out.blob, modified: Date.now() })
        setZipping(((i + 1) / files.length) * 90)
      }
      const names = uniqueNames(done.map((d) => d.path))
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', level: 0, inputs: done.map((d, i) => ({ ...d, path: names[i] })) }, { signal: controller.signal })
      if (out.type === 'blob') downloadBlob(out.blob, zipName)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, err instanceof Error ? err.message : 'The ZIP could not be made.'))
    }
    setZipping(null)
  }

  return (
    <div className="space-y-4">
      <FileDropzone
        accept={IMAGE_ACCEPT}
        multiple
        onFiles={(more) => {
          setAt(files.length)
          setFiles((list) => [...list, ...more])
        }}
        title={title}
        hint={hint}
      />
      <div className={cn('grid items-start gap-4', file && 'lg:grid-cols-[minmax(0,1fr)_20rem]')}>
        {file ? (
          <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
            <div className="grid min-h-48 place-items-center overflow-hidden rounded-lg" style={CHECKER} aria-busy={working}>
              {url ? <img src={url} alt="Preview" className="block max-h-[65vh] max-w-full" style={pixelated ? { imageRendering: 'pixelated' } : undefined} /> : null}
            </div>
            {result ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="num me-auto text-sm text-muted-foreground" role="status">
                  {result.width} × {result.height}, {formatBytes(result.blob.size)}
                </p>
                {files.length > 1 ? (
                  <Button type="button" onClick={() => void zip()} disabled={zipping !== null}>
                    <FileArchive className="size-4" aria-hidden="true" />
                    Download {countOf(files.length, 'picture', 'pictures')} as ZIP
                  </Button>
                ) : null}
                <DownloadButton blob={result.blob} filename={result.name} variant={files.length > 1 ? 'outline' : 'default'} />
              </div>
            ) : null}
            {files.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {files.map((f, i) => (
                  <Thumb key={`${i}-${f.name}`} file={f} active={i === at} onClick={() => setAt(i)} />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">{settings}</div>
      </div>
      {zipping !== null ? <ProgressPanel label="Preparing the pictures…" value={zipping} /> : null}
      {error ? <ErrorNote title="The picture was not changed" message={error} /> : null}
      {file ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            zipAbort.current?.abort()
            setFiles([])
            setAt(0)
            setError(null)
          }}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Start again
        </Button>
      ) : null}
    </div>
  )
}
