import { useCallback, useEffect, useRef, useState } from 'react'
import type { CsvInfo, CsvOptions } from '@/lib/files/csv/table'
import type { CsvRequest, CsvResponse } from '@/lib/files/csv/worker'
import { errorText, isCancel, jobWorker, type JobWorker, type Report } from '@/lib/files/jobs'

export const spawnCsv = () => new Worker(new URL('../../../../lib/files/csv/worker.ts', import.meta.url), { type: 'module', name: 'csv' })

export type CsvState =
  | { type: 'empty' }
  | { type: 'opening'; file: File; progress: number }
  | { type: 'open'; file: File; info: CsvInfo; header: boolean }
  | { type: 'failed'; file: File; message: string }

/** One CSV file open in one worker. */
export function useCsv() {
  const [state, setState] = useState<CsvState>({ type: 'empty' })
  const [options, setOptions] = useState<CsvOptions>({})
  const worker = useRef<JobWorker<CsvRequest, CsvResponse> | null>(null)

  const open = useCallback(async (file: File, next: CsvOptions = {}) => {
    worker.current?.dispose()
    const mine = jobWorker<CsvRequest, CsvResponse>(spawnCsv)
    worker.current = mine
    setOptions(next)
    setState({ type: 'opening', file, progress: 0 })
    try {
      const out = await mine.run({ type: 'open', file, options: next }, { onProgress: (progress) => worker.current === mine && setState({ type: 'opening', file, progress }) })
      if (worker.current === mine && out.type === 'info') setState({ type: 'open', file, info: out.info, header: out.info.hasHeader })
    } catch (err) {
      if (worker.current !== mine || isCancel(err)) return
      setState({ type: 'failed', file, message: errorText(err, 'This file could not be read as a CSV.') })
    }
  }, [])

  const ask = useCallback((request: CsvRequest, onProgress?: Report): Promise<CsvResponse> => {
    if (!worker.current) return Promise.reject(new Error('No file is open'))
    return worker.current.run(request, { onProgress })
  }, [])

  const setHeader = useCallback((header: boolean) => setState((s) => (s.type === 'open' ? { ...s, header } : s)), [])

  useEffect(
    () => () => {
      worker.current?.dispose()
      worker.current = null
    },
    [],
  )
  return { state, options, open, ask, setHeader }
}
