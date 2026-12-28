/** Converts a list of files with one function, shows each result, and packs all of them in a ZIP. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Info, RotateCcw, X } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { countOf } from '@/lib/i18n/count'
import { uniqueNames } from '@/lib/files/archive/names'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { downloadBlob } from '@/lib/utils'
import { spawnArchive } from '../archive/useArchive'

export interface BatchOutput {
  blob: Blob
  name: string
  /** One line about the result, such as its size in pixels. */
  facts: string
  note?: ReactNode
}

interface Item {
  id: number
  file: File
  state: 'waiting' | 'done' | 'failed'
  output?: BatchOutput
  error?: string
}

/** Two at a time keeps a phone responsive with 50 MB files. */
const AT_ONCE = 2

function Row({ item, onRemove }: { item: Item; onRemove: () => void }) {
  const url = useObjectUrl(item.output?.blob)
  return (
    <li className="flex gap-3 rounded-xl bg-card p-3 sm:gap-4 sm:p-4" data-state={item.state}>
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted sm:size-28">{url ? <img src={url} alt="" loading="lazy" decoding="async" className="size-full object-contain motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0" /> : null}</div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-[620]" title={item.file.name} translate="no">
            {item.output?.name ?? item.file.name}
          </p>
          <Button type="button" variant="ghost" size="icon" className="-mt-2 -me-2 size-9" aria-label={`Remove ${item.file.name}`} onClick={onRemove}>
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
        {item.output ? <p className="num text-[0.8125rem] text-muted-foreground">{item.output.facts}</p> : null}
        {item.state === 'waiting' ? <p className="text-[0.8125rem] text-muted-foreground">Converting…</p> : null}
        {item.error ? <p className="text-sm text-pretty">{item.error}</p> : null}
        {item.output?.note ? (
          <p className="flex items-start gap-2 text-sm text-pretty">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{item.output.note}</span>
          </p>
        ) : null}
        {item.output ? <DownloadButton blob={item.output.blob} filename={item.output.name} size="sm" variant="outline" /> : null}
      </div>
    </li>
  )
}

export interface BatchProps {
  accept: string
  title: string
  hint: string
  zipName: string
  /** Makes one result. It is called again for every file when `settingsKey` changes. */
  convert: (file: File, signal: AbortSignal) => Promise<BatchOutput>
  settings?: ReactNode
  settingsKey?: string
  fallbackError: string
}

export function Batch({ accept, title, hint, zipName, convert, settings, settingsKey = '', fallbackError }: BatchProps) {
  const [items, setItems] = useState<Item[]>([])
  const [zipping, setZipping] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const nextId = useRef(0)
  const running = useRef(new Map<number, AbortController>())
  const zipAbort = useRef<AbortController | null>(null)

  const stopAll = () => {
    for (const c of running.current.values()) c.abort()
    running.current.clear()
  }
  useEffect(
    () => () => {
      stopAll()
      zipAbort.current?.abort()
    },
    [],
  )

  const usedKey = useRef(settingsKey)
  useEffect(() => {
    if (usedKey.current === settingsKey) return
    // A slider sends many values; the last one counts.
    const timer = setTimeout(() => {
      usedKey.current = settingsKey
      stopAll()
      setItems((list) => list.map(({ id, file }) => ({ id, file, state: 'waiting' })))
    }, 300)
    return () => clearTimeout(timer)
  }, [settingsKey])

  useEffect(() => {
    for (const item of items) {
      if (running.current.size >= AT_ONCE) return
      if (item.state !== 'waiting' || running.current.has(item.id)) continue
      const controller = new AbortController()
      running.current.set(item.id, controller)
      const finish = (patch: Partial<Item>) => {
        if (running.current.get(item.id) !== controller) return
        running.current.delete(item.id)
        setItems((list) => list.map((i) => (i.id === item.id ? { ...i, ...patch } : i)))
      }
      convert(item.file, controller.signal).then(
        (output) => finish({ state: 'done', output }),
        (err: unknown) => {
          if (!isCancel(err)) finish({ state: 'failed', error: errorText(err, fallbackError) })
        },
      )
    }
  }, [items, convert, fallbackError])

  const done = items.flatMap((i) => (i.output ? [i.output] : []))
  const left = items.filter((i) => i.state === 'waiting').length

  const zip = async () => {
    const controller = new AbortController()
    zipAbort.current = controller
    setZipping(0)
    setError(null)
    try {
      const names = uniqueNames(done.map((d) => d.name))
      const out = await runJob<ArchiveRequest, ArchiveResponse>(spawnArchive, { type: 'zip', level: 0, inputs: done.map((d, i) => ({ path: names[i], file: d.blob, modified: Date.now() })) }, { signal: controller.signal, onProgress: (f) => setZipping(f * 100) })
      if (out.type === 'blob') downloadBlob(out.blob, zipName)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The ZIP could not be made. Download the files one by one.'))
    }
    setZipping(null)
  }

  return (
    <div className="space-y-4">
      <FileDropzone accept={accept} multiple onFiles={(files) => setItems((list) => [...list, ...files.map((file): Item => ({ id: ++nextId.current, file, state: 'waiting' }))])} title={title} hint={hint} />
      {settings ? <div className="rounded-xl bg-card p-4 sm:p-5">{settings}</div> : null}
      {items.length > 1 && left > 0 ? <ProgressPanel label="Converting…" value={((items.length - left) / items.length) * 100} /> : null}
      {zipping !== null ? <ProgressPanel label="Making the ZIP…" value={zipping} /> : null}
      {error ? <ErrorNote message={error} /> : null}
      {items.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="me-auto text-[0.9375rem] font-[620]" role="status">
            {countOf(done.length, 'file', 'files')} ready
          </p>
          <Button type="button" disabled={done.length === 0 || left > 0 || zipping !== null} onClick={() => void zip()}>
            Download all as ZIP
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              stopAll()
              setItems([])
            }}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Clear
          </Button>
        </div>
      ) : null}
      <ul className="space-y-3" aria-label="Results">
        {items.map((item) => (
          <Row
            key={item.id}
            item={item}
            onRemove={() => {
              running.current.get(item.id)?.abort()
              running.current.delete(item.id)
              setItems((list) => list.filter((i) => i.id !== item.id))
            }}
          />
        ))}
      </ul>
    </div>
  )
}
