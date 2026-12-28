import { useCallback, useEffect, useRef, useState } from 'react'
import { errorText, isCancel, jobWorker, type JobWorker, type Report } from '@/lib/files/jobs'
import type { ArchiveInfo } from '@/lib/files/archive/types'
import type { ArchiveRequest, ArchiveResponse } from '@/lib/files/archive/worker'

export const spawnArchive = () => new Worker(new URL('../../../../lib/files/archive/worker.ts', import.meta.url), { type: 'module', name: 'archive' })

export type ArchiveState =
  | { type: 'empty' }
  | { type: 'opening'; file: File; progress: number }
  | { type: 'open'; file: File; info: ArchiveInfo }
  | { type: 'failed'; file: File; message: string }

/** One open archive in one worker. A new file ends the old worker. */
export function useArchive() {
  const [state, setState] = useState<ArchiveState>({ type: 'empty' })
  const worker = useRef<JobWorker<ArchiveRequest, ArchiveResponse> | null>(null)

  const close = useCallback(() => {
    worker.current?.dispose()
    worker.current = null
    setState({ type: 'empty' })
  }, [])

  const open = useCallback(async (file: File) => {
    worker.current?.dispose()
    const mine = jobWorker<ArchiveRequest, ArchiveResponse>(spawnArchive)
    worker.current = mine
    setState({ type: 'opening', file, progress: 0 })
    try {
      const out = await mine.run({ type: 'open', file, name: file.name }, { onProgress: (progress) => worker.current === mine && setState({ type: 'opening', file, progress }) })
      if (worker.current === mine && out.type === 'info') setState({ type: 'open', file, info: out.info })
    } catch (err) {
      if (worker.current !== mine || isCancel(err)) return
      setState({ type: 'failed', file, message: errorText(err, 'The page could not read this archive.') })
    }
  }, [])

  const extract = useCallback(async (id: number, onProgress?: Report): Promise<Blob> => {
    if (!worker.current) throw new Error('No archive is open')
    const out = await worker.current.run({ type: 'extract', id }, { onProgress })
    if (out.type !== 'blob') throw new Error('Unexpected answer')
    return out.blob
  }, [])

  useEffect(
    () => () => {
      worker.current?.dispose()
      worker.current = null
    },
    [],
  )

  return { state, open, close, extract }
}
