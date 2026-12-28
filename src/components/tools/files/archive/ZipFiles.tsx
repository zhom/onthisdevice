/** Packs files and whole folders into one ZIP file. */
import { useEffect, useId, useRef, useState, type DragEvent } from 'react'
import { FileArchive, FolderPlus, X } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { countOf } from '@/lib/i18n/count'
import { cleanName, isMacExtra, uniqueNames } from '@/lib/files/archive/names'
import type { ZipLevel } from '@/lib/files/archive/zip-write'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { formatBytes, stripExtension } from '@/lib/utils'
import { filesOf, folderEntries, pathOf, type PathFile } from '../shared/dropped-folders'
import { SelectField } from '../shared/fields'
import { spawnArchive } from './useArchive'

const LEVELS = [
  { value: '6', label: 'Normal' },
  { value: '9', label: 'Smallest file, slower' },
  { value: '1', label: 'Fast' },
  { value: '0', label: 'No compression' },
] as const
const SHOWN = 100

export default function ZipFiles() {
  const nameId = useId()
  const folderRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<PathFile[]>([])
  const [name, setName] = useState('')
  const [level, setLevel] = useState<(typeof LEVELS)[number]['value']>('6')
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const total = items.reduce((n, i) => n + i.file.size, 0)
  const suggested = (() => {
    const first = items[0]?.path ?? ''
    const folder = first.includes('/') ? first.split('/')[0] : ''
    if (folder && items.every((i) => i.path.startsWith(`${folder}/`))) return folder
    return items.length === 1 ? stripExtension(first) : 'files'
  })()

  const add = (more: PathFile[]) => {
    const wanted = more.filter((m) => !isMacExtra(m.path)).map((m) => ({ ...m, path: cleanName(m.path).path }))
    setItems((list) => {
      const all = [...list, ...wanted]
      const names = uniqueNames(all.map((i) => i.path))
      return all.map((i, n) => ({ ...i, path: names[n] }))
    })
    setResult(null)
    setError(null)
  }

  // The drop zone takes files only, so a dropped folder is caught before it gets there.
  const onDropCapture = (event: DragEvent<HTMLDivElement>) => {
    const entries = folderEntries(event.dataTransfer)
    if (!entries) return
    event.preventDefault()
    event.stopPropagation()
    event.target.dispatchEvent(new globalThis.DragEvent('dragleave', { bubbles: true, cancelable: true }))
    filesOf(entries).then(add, () => setError('The browser could not read that folder. Use the folder button.'))
  }

  const make = async () => {
    const controller = new AbortController()
    abort.current = controller
    setProgress(0)
    setError(null)
    setResult(null)
    try {
      const out = await runJob<ArchiveRequest, ArchiveResponse>(
        spawnArchive,
        { type: 'zip', level: Number(level) as ZipLevel, inputs: items.map((i) => ({ path: i.path, file: i.file, modified: i.file.lastModified })) },
        { signal: controller.signal, onProgress: (f) => setProgress(f * 100) },
      )
      if (out.type === 'blob') setResult(out.blob)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'A file could not be read. It may have moved or changed after you added it. Add it again.'))
    }
    setProgress(null)
  }

  const filename = `${cleanName((name.trim() || suggested).replace(/\.zip$/i, '')).path.replace(/\//g, '-')}.zip`
  const busy = progress !== null

  return (
    <div className="space-y-4">
      <div onDropCapture={onDropCapture}>
        <FileDropzone multiple onFiles={(files) => add(files.map(pathOf))} title="Drop files or folders here" hint="Folders keep their structure." disabled={busy} />
      </div>
      <input
        ref={(el) => {
          folderRef.current = el
          el?.setAttribute('webkitdirectory', '')
        }}
        type="file"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          add([...(e.currentTarget.files ?? [])].map(pathOf))
          e.currentTarget.value = ''
        }}
      />
      <Button type="button" variant="outline" onClick={() => folderRef.current?.click()} disabled={busy}>
        <FolderPlus className="size-4" aria-hidden="true" />
        Add a folder
      </Button>

      {items.length > 0 ? (
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>Name of the ZIP file</Label>
              <Input id={nameId} value={name} placeholder={suggested} onChange={(e) => setName(e.currentTarget.value)} />
            </div>
            <SelectField label="Compression" value={level} onChange={setLevel} options={LEVELS} disabled={busy} hint="Photos, videos and other packed files are stored as they are." />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => void make()} disabled={busy}>
              <FileArchive className="size-4" aria-hidden="true" />
              Make the ZIP
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setItems([])
                setResult(null)
              }}
            >
              Remove all
            </Button>
            <p className="num text-sm text-muted-foreground" role="status">
              {countOf(items.length, 'file', 'files')}, {formatBytes(total)}
            </p>
          </div>
        </div>
      ) : null}

      {busy ? (
        <div className="space-y-2">
          <ProgressPanel label="Packing the files…" value={progress} />
          <Button type="button" variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="The ZIP was not made" message={error} /> : null}
      {result ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <DownloadButton blob={result} filename={filename} label="Download the ZIP" />
          <p className="num text-sm text-muted-foreground">
            {formatBytes(total)} in, {formatBytes(result.size)} out
          </p>
        </div>
      ) : null}

      {items.length > 0 ? (
        <ul className="rounded-xl bg-card py-2" aria-label="Files to pack">
          {items.slice(0, SHOWN).map((item) => (
            <li key={item.path} className="flex items-center gap-2 px-4 py-0.5">
              <span className="min-w-0 flex-1 truncate text-[0.9375rem]" title={item.path} translate="no">
                {item.path}
              </span>
              <span className="num shrink-0 text-[0.8125rem] text-muted-foreground">{formatBytes(item.file.size)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={busy}
                aria-label={`Remove ${item.path}`}
                onClick={() => {
                  setItems((list) => list.filter((i) => i !== item))
                  setResult(null)
                }}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
          {items.length > SHOWN ? <li className="px-4 py-2 text-sm text-muted-foreground">{countOf(items.length - SHOWN, 'more file is', 'more files are')} in the list.</li> : null}
        </ul>
      ) : null}
    </div>
  )
}
