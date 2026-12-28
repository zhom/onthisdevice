/** Lists, previews and extracts ZIP, TAR, TAR.GZ and GZ files. */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Download, Eye, EyeOff, FileArchive, FolderDown, Info, X } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useClientValue } from '@/components/tools/media/_gif-audio-capture'
import { countOf } from '@/lib/i18n/count'
import { isMacExtra } from '@/lib/files/archive/names'
import type { ArchiveEntry, ArchiveInfo, ArchiveNotice } from '@/lib/files/archive/types'
import type { ZipInput } from '@/lib/files/archive/zip-write'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { downloadBlob, formatBytes, stripExtension } from '@/lib/utils'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import { SourceRow, SwitchField } from '../shared/fields'
import { canSaveToFolder, pickFolder, writeInto } from '../shared/save-folder'
import { EntryPreview } from './EntryPreview'
import { spawnArchive, useArchive } from './useArchive'

const ACCEPT = '.zip,.tar,.gz,.tgz,.jar,.apk,.ipa,.epub,.cbz,.docx,.xlsx,.pptx,.odt,.xpi,.whl,.nupkg,application/zip,application/gzip,application/x-tar'
const PAGE = 200

const NOTICES: Record<ArchiveNotice, string> = {
  renamed: 'Some names in this archive try to leave the target folder or have characters that a disk cannot store. The page changed those names, so every file stays inside the folder you choose.',
  encrypted: 'Some files are locked with a password. The page cannot open those.',
  large: 'This archive grows a lot when it is unpacked. Check the size below before you extract all of it.',
  truncated: 'The end of this archive is missing. The files below are complete, and later ones are lost.',
}
const BLOCKED: Record<NonNullable<ArchiveEntry['blocked']>, string> = { encrypted: 'Locked with a password', method: 'Compression method not supported', link: 'Link to another file' }

interface Work {
  label: string
  done: number
}

function EntryRow({ entry, extract, busy, onError }: { entry: ArchiveEntry; extract: (id: number) => Promise<Blob>; busy: boolean; onError: (message: string) => void }) {
  const [blob, setBlob] = useState<Blob | null>(null)
  const slash = entry.path.lastIndexOf('/')
  const name = entry.path.slice(slash + 1)

  const take = async (then: (blob: Blob) => void) => {
    try {
      then(await extract(entry.id))
    } catch (err) {
      if (!isCancel(err)) onError(`${entry.path}: ${errorText(err, 'The file could not be extracted.')}`)
    }
  }

  return (
    <li className="py-1 ps-4 pe-2 [contain-intrinsic-size:auto_3.25rem] [content-visibility:auto] sm:ps-5 sm:pe-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1" translate="no">
          <p className="truncate text-[0.9375rem]" title={entry.path} translate="no">
            <span className="text-muted-foreground">{entry.path.slice(0, slash + 1)}</span>
            {name}
          </p>
        </div>
        <span className="num shrink-0 text-[0.8125rem] text-muted-foreground">{entry.blocked ? BLOCKED[entry.blocked] : formatBytes(entry.size)}</span>
        <Button type="button" variant="ghost" size="icon" disabled={busy || entry.blocked !== null} aria-expanded={blob !== null} aria-label={blob ? `Close the preview of ${entry.path}` : `Preview ${entry.path}`} onClick={() => (blob ? setBlob(null) : void take(setBlob))}>
          {blob ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </Button>
        <Button type="button" variant="ghost" size="icon" disabled={busy || entry.blocked !== null} aria-label={`Download ${entry.path}`} onClick={() => void take((b) => downloadBlob(b, name))}>
          <Download className="size-4" aria-hidden="true" />
        </Button>
      </div>
      {blob ? (
        <div className="pt-1 pb-3 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0">
          <EntryPreview path={entry.path} blob={blob} />
        </div>
      ) : null}
    </li>
  )
}

function Contents({ file, info, extract, onClose }: { file: File; info: ArchiveInfo; extract: ReturnType<typeof useArchive>['extract']; onClose: () => void }) {
  const filterId = useId()
  const folders = useClientValue(canSaveToFolder, false)
  const [query, setQuery] = useState('')
  const [extras, setExtras] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const [work, setWork] = useState<Work | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const stop = useRef<AbortController | null>(null)
  useEffect(() => () => stop.current?.abort(), [])

  const hidden = useMemo(() => info.entries.filter((e) => isMacExtra(e.path)).length, [info])
  const listed = useMemo(() => {
    const q = query.trim().toLowerCase()
    return info.entries.filter((e) => !e.isDir && (extras || !isMacExtra(e.path)) && (q === '' || e.path.toLowerCase().includes(q)))
  }, [info, query, extras])
  const ready = listed.filter((e) => e.blocked === null)
  const size = ready.reduce((n, e) => n + e.size, 0)
  const filtered = query.trim() !== ''

  /** Takes the listed files out one by one and hands each to `use`. */
  const each = async (label: string, use: (entry: ArchiveEntry, blob: Blob) => Promise<void>) => {
    const abort = new AbortController()
    stop.current = abort
    setError(null)
    setMessage(null)
    const failed: string[] = []
    let done = 0
    let count = 0
    setWork({ label, done: 0 })
    for (const entry of ready) {
      if (abort.signal.aborted) break
      try {
        const blob = await extract(entry.id, (f) => setWork({ label, done: ((done + entry.size * f) / Math.max(1, size)) * 100 }))
        if (abort.signal.aborted) break
        await use(entry, blob)
        count++
      } catch (err) {
        if (isCancel(err)) break
        failed.push(`${entry.path}: ${errorText(err, err instanceof DOMException ? 'The browser could not write this file.' : 'The file could not be extracted.')}`)
      }
      done += entry.size
    }
    if (failed.length > 0) setError(`${countOf(failed.length, 'file', 'files')} not extracted. ${failed.slice(0, 3).join(' ')}`)
    setWork(null)
    return { count, stopped: abort.signal.aborted }
  }

  const toFolder = async () => {
    let root: FileSystemDirectoryHandle | null
    try {
      root = await pickFolder()
    } catch {
      setError('The browser did not open that folder. Choose another one, for example a new folder in Documents.')
      return
    }
    if (!root) return
    const target = root
    const { count } = await each('Extracting…', (entry, blob) => writeInto(target, entry.path, blob))
    if (count > 0) setMessage(`${countOf(count, 'file', 'files')} saved in the folder you chose.`)
  }

  const oneByOne = async () => {
    const { count } = await each('Extracting…', async (entry, blob) => {
      downloadBlob(blob, entry.path.split('/').pop() ?? 'file')
      await new Promise((r) => setTimeout(r, 250))
    })
    if (count > 0) setMessage(`${countOf(count, 'download', 'downloads')} started. The browser may ask if the page can download several files.`)
  }

  const toZip = async () => {
    const inputs: ZipInput[] = []
    const { stopped } = await each('Unpacking…', async (entry, blob) => {
      inputs.push({ path: entry.path, file: blob, modified: entry.modified || Date.now() })
    })
    if (stopped || inputs.length === 0) return
    const abort = new AbortController()
    stop.current = abort
    setWork({ label: 'Making the ZIP…', done: 0 })
    try {
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', inputs, level: 6 }, { signal: abort.signal, onProgress: (f) => setWork({ label: 'Making the ZIP…', done: f * 100 }) })
      if (out.type === 'blob') downloadBlob(out.blob, `${stripExtension(file.name).replace(/\.tar$/i, '')}.zip`)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The ZIP could not be made.'))
    }
    setWork(null)
  }

  const busy = work !== null
  return (
    <div className="space-y-4">
      <SourceRow
        name={file.name}
        facts={
          <>
            {countOf(info.entries.filter((e) => !e.isDir).length, 'file', 'files')}, {formatBytes(file.size)} packed, {formatBytes(info.totalSize)} unpacked
          </>
        }
        action={
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X className="size-4" aria-hidden="true" />
            Close
          </Button>
        }
      />

      {info.notices.map((n) => (
        <p key={n} className="flex items-start gap-2 text-sm text-pretty" data-notice={n}>
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {NOTICES[n]}
        </p>
      ))}

      <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {folders ? (
            <Button type="button" onClick={() => void toFolder()} disabled={busy || ready.length === 0}>
              <FolderDown className="size-4" aria-hidden="true" />
              {filtered ? 'Extract the listed files to a folder' : 'Extract all to a folder'}
            </Button>
          ) : null}
          {ready.length <= 50 || !folders ? (
            <Button type="button" variant={folders ? 'outline' : 'default'} onClick={() => void oneByOne()} disabled={busy || ready.length === 0}>
              <Download className="size-4" aria-hidden="true" />
              {filtered ? 'Download the listed files' : 'Download all files'}
            </Button>
          ) : null}
          {info.format !== 'zip' ? (
            <Button type="button" variant="outline" onClick={() => void toZip()} disabled={busy || ready.length === 0}>
              <FileArchive className="size-4" aria-hidden="true" />
              Convert to ZIP
            </Button>
          ) : null}
        </div>

        {listed.length > 8 || filtered ? (
          <div className="space-y-1.5">
            <Label htmlFor={filterId}>Find a file</Label>
            <Input
              id={filterId}
              type="search"
              value={query}
              placeholder="invoice or .pdf"
              onChange={(e) => {
                setQuery(e.currentTarget.value)
                setLimit(PAGE)
              }}
            />
            <p className="num text-[0.8125rem] text-muted-foreground" role="status">
              {countOf(listed.length, 'file', 'files')} listed, {formatBytes(size)}
            </p>
          </div>
        ) : null}
        {hidden > 0 ? <SwitchField label="Show macOS helper files" checked={extras} onChange={setExtras} hint={`${countOf(hidden, 'file', 'files')} with icons and tags. Other systems do not need them.`} /> : null}
      </div>

      {work ? (
        <div className="space-y-2">
          <ProgressPanel label={work.label} value={work.done} />
          <Button type="button" variant="ghost" size="sm" onClick={() => stop.current?.abort()}>
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title="Not everything was extracted" message={error} /> : null}
      {message ? (
        <p role="status" className="text-[0.9375rem] font-[600]">
          {message}
        </p>
      ) : null}

      {listed.length > 0 ? (
        <ul className="rounded-xl bg-card py-2" aria-label="Files in the archive">
          {listed.slice(0, limit).map((e) => (
            <EntryRow key={e.id} entry={e} extract={extract} busy={busy} onError={setError} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{filtered ? 'No file has this text in its name.' : 'This archive has no files.'}</p>
      )}
      {listed.length > limit ? (
        <Button type="button" variant="outline" onClick={() => setLimit((n) => n + PAGE * 5)}>
          Show more files
        </Button>
      ) : null}
    </div>
  )
}

export default function Unzip() {
  const { state, open, close, extract } = useArchive()
  return (
    <div className="space-y-4">
      <FileDropzone accept={ACCEPT} onFiles={(files) => files[0] && void open(files[0])} title="Drop an archive here" hint="ZIP, TAR, TAR.GZ and GZ. Word, EPUB, JAR and APK files are ZIP files too." />
      {state.type === 'opening' ? <ProgressPanel label="Reading the archive…" value={state.progress > 0 ? state.progress * 100 : undefined} /> : null}
      {state.type === 'failed' ? <ErrorNote title="The archive did not open" message={state.message} /> : null}
      {state.type === 'open' ? <Contents key={`${state.file.name}-${state.file.lastModified}-${state.file.size}`} file={state.file} info={state.info} extract={extract} onClose={close} /> : null}
    </div>
  )
}
