/**
 * Runs a job in a module worker with progress, cancel and typed errors.
 *
 *   worker file:  serveJobs<Request, Result>(async (request, report) => result)
 *   page:         const out = await runJob<Request, Result>(() => new Worker(...), request, { onProgress, signal })
 *
 * runJob starts one worker for one job and ends it afterwards, which also frees its memory.
 * jobWorker keeps the worker for many jobs (a camera scan) until dispose().
 */

/** An error whose message is written for the visitor. */
export class UserError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UserError'
  }
}

export class CancelledError extends Error {
  constructor() {
    super('Cancelled')
    this.name = 'CancelledError'
  }
}

/** A result with buffers that move to the page without a copy. */
export class Moved<T> {
  value: T
  buffers: Transferable[]
  constructor(value: T, buffers: Transferable[]) {
    this.value = value
    this.buffers = buffers
  }
}

export type Report = (fraction: number, note?: string) => void

interface JobRequest<Req> {
  id: number
  request: Req
}

type JobMessage<Res> =
  | { id: number; type: 'progress'; fraction: number; note?: string }
  | { id: number; type: 'done'; result: Res }
  | { id: number; type: 'error'; message: string; user: boolean }

interface WorkerScope {
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void
  postMessage(message: unknown, transfer?: Transferable[]): void
}

export function serveJobs<Req, Res>(run: (request: Req, report: Report) => Promise<Res | Moved<Res>>): void {
  const scope = self as unknown as WorkerScope
  scope.addEventListener('message', (event: MessageEvent<JobRequest<Req>>) => {
    const { id, request } = event.data
    let last = 0
    const report: Report = (fraction, note) => {
      const now = Date.now()
      if (now - last < 60 && fraction < 1) return
      last = now
      scope.postMessage({ id, type: 'progress', fraction, note })
    }
    run(request, report).then(
      (out) => {
        if (out instanceof Moved) scope.postMessage({ id, type: 'done', result: out.value }, out.buffers)
        else scope.postMessage({ id, type: 'done', result: out })
      },
      (err: unknown) => scope.postMessage({ id, type: 'error', message: err instanceof Error ? err.message : String(err), user: err instanceof UserError }),
    )
  })
}

export interface JobOptions {
  onProgress?: Report
  signal?: AbortSignal
  transfer?: Transferable[]
}

export interface JobWorker<Req, Res> {
  run(request: Req, options?: JobOptions): Promise<Res>
  dispose(): void
}

export function jobWorker<Req, Res>(spawn: () => Worker): JobWorker<Req, Res> {
  let worker: Worker | null = null
  let nextId = 0
  const pending = new Map<number, { resolve: (value: Res) => void; reject: (error: Error) => void; onProgress?: Report }>()

  const end = (error: Error) => {
    worker?.terminate()
    worker = null
    const waiting = [...pending.values()]
    pending.clear()
    for (const p of waiting) p.reject(error)
  }

  const start = () => {
    const w = spawn()
    w.addEventListener('message', (event: MessageEvent<JobMessage<Res>>) => {
      const m = event.data
      const p = pending.get(m.id)
      if (!p) return
      if (m.type === 'progress') {
        p.onProgress?.(m.fraction, m.note)
        return
      }
      pending.delete(m.id)
      if (m.type === 'done') p.resolve(m.result)
      else p.reject(m.user ? new UserError(m.message) : new Error(m.message))
    })
    w.addEventListener('error', (event) => {
      event.preventDefault()
      end(new Error(event.message || 'The background worker stopped.'))
    })
    return w
  }

  return {
    run(request, options = {}) {
      if (options.signal?.aborted) return Promise.reject(new CancelledError())
      worker ??= start()
      const id = ++nextId
      const w = worker
      return new Promise<Res>((resolve, reject) => {
        const abort = () => end(new CancelledError())
        const settle = () => options.signal?.removeEventListener('abort', abort)
        pending.set(id, {
          resolve: (value) => {
            settle()
            resolve(value)
          },
          reject: (error) => {
            settle()
            reject(error)
          },
          onProgress: options.onProgress,
        })
        options.signal?.addEventListener('abort', abort)
        w.postMessage({ id, request } satisfies JobRequest<Req>, options.transfer ?? [])
      })
    },
    dispose() {
      end(new CancelledError())
    },
  }
}

export async function runJob<Req, Res>(spawn: () => Worker, request: Req, options?: JobOptions): Promise<Res> {
  const worker = jobWorker<Req, Res>(spawn)
  try {
    return await worker.run(request, options)
  } finally {
    worker.dispose()
  }
}

/** The sentence to show for a failed job. `fallback` covers errors nobody wrote a message for. */
export function errorText(err: unknown, fallback: string): string {
  if (err instanceof UserError) return err.message
  const message = err instanceof Error ? err.message : ''
  if (err instanceof RangeError || /allocat|out of memory|array buffer|invalid array length/i.test(message)) {
    return 'The browser ran out of memory. Close other tabs, or use a smaller file.'
  }
  return fallback
}

export const isCancel = (err: unknown): boolean => err instanceof CancelledError || (err instanceof Error && err.name === 'AbortError')
