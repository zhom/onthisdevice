import { useCallback, useEffect, useRef, useState } from 'react'
import { errorText, isCancel } from '@/lib/files/jobs'

export interface JobContext {
  signal: AbortSignal
  /** 0 to 1. */
  onProgress: (fraction: number) => void
}

export interface Job<T> {
  result: T | null
  /** 0 to 100 while the job runs, else null. */
  progress: number | null
  error: string | null
  /** A new run ends the one before it. `fallback` is the sentence for an error without a message for visitors. */
  run: (work: (context: JobContext) => Promise<T>, fallback: string) => Promise<void>
  reset: () => void
}

/** One job at a time, with progress, an error to show, and an end when the page closes. */
export function useJob<T>(): Job<T> {
  const [result, setResult] = useState<T | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const current = useRef<AbortController | null>(null)
  useEffect(() => () => current.current?.abort(), [])

  const reset = useCallback(() => {
    current.current?.abort()
    current.current = null
    setResult(null)
    setProgress(null)
    setError(null)
  }, [])

  const run = useCallback(async (work: (context: JobContext) => Promise<T>, fallback: string) => {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    setError(null)
    setProgress(0)
    try {
      const value = await work({ signal: controller.signal, onProgress: (f) => !controller.signal.aborted && setProgress(Math.round(f * 100)) })
      if (controller.signal.aborted) return
      setResult(value)
    } catch (err) {
      if (controller.signal.aborted || isCancel(err)) return
      setResult(null)
      setError(errorText(err, fallback))
    }
    setProgress(null)
  }, [])

  return { result, progress, error, run, reset }
}
