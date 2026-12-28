/** Locks files with a password, and opens files that this page locked. The content of the file decides which. */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, Lock, LockOpen, TriangleAlert } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileChips } from '@/components/shared/FileChips'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isLocked, strongPassword } from '@/lib/files/crypt/format'
import type { CryptRequest, CryptResult } from '@/lib/files/crypt/worker'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'

const spawn = () => new Worker(new URL('../../../../lib/files/crypt/worker.ts', import.meta.url), { type: 'module', name: 'crypt' })

type Mode = 'lock' | 'unlock'

/** Below this estimate a password falls to a graphics card in days, even with Argon2id. */
const WEAK_BITS = 45

function PasswordField({ label, value, onChange, shown, onShown, autoComplete, disabled }: { label: string; value: string; onChange: (value: string) => void; shown: boolean; onShown: (shown: boolean) => void; autoComplete: string; disabled: boolean }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-1">
        <Input id={id} type={shown ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.currentTarget.value)} autoComplete={autoComplete} autoCapitalize="off" autoCorrect="off" spellCheck={false} disabled={disabled} className={shown ? 'font-mono' : undefined} />
        <Button type="button" variant="ghost" size="icon" aria-label={shown ? 'Hide the password' : 'Show the password'} onClick={() => onShown(!shown)}>
          {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </Button>
      </div>
    </div>
  )
}

export default function EncryptFile() {
  const [files, setFiles] = useState<File[]>([])
  const [mode, setMode] = useState<Mode>('lock')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [shown, setShown] = useState(false)
  const [weak, setWeak] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [results, setResults] = useState<CryptResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  useEffect(() => {
    if (mode !== 'lock' || password === '') {
      setWeak(false)
      return
    }
    let live = true
    const timer = setTimeout(() => {
      // The word lists are large, so they load when they are needed.
      void import('@/components/tools/security/strength').then(({ analyzePassword }) => live && setWeak(analyzePassword(password).guessBits < WEAK_BITS))
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [mode, password])

  const add = async (more: File[]) => {
    const all = [...files, ...more]
    const locked = await Promise.all(all.map(isLocked))
    setResults([])
    if (locked.some(Boolean) && !locked.every(Boolean)) {
      setError('Some of these files are locked and some are not. Lock and unlock them in two steps.')
      return
    }
    setError(null)
    setMode(locked[0] ? 'unlock' : 'lock')
    setFiles(all)
  }

  const run = async (event: FormEvent) => {
    event.preventDefault()
    const controller = new AbortController()
    abort.current = controller
    setError(null)
    setResults([])
    setProgress(0)
    const total = files.reduce((n, f) => n + f.size, 0) || 1
    let done = 0
    let current = ''
    try {
      for (const file of files) {
        current = file.name
        const result = await runJob<CryptRequest, CryptResult>(spawn, { type: mode, file, password }, { signal: controller.signal, onProgress: (f) => setProgress(((done + f * file.size) / total) * 100) })
        done += file.size
        setResults((list) => [...list, result])
      }
    } catch (err) {
      if (!isCancel(err)) setError(`${files.length > 1 ? `${current}: ` : ''}${errorText(err, 'The file could not be read. It may have moved or changed after you added it.')}`)
    }
    setProgress(null)
  }

  const busy = progress !== null
  const locking = mode === 'lock'
  const mismatch = locking && !shown && repeat !== '' && repeat !== password
  const ready = files.length > 0 && password !== '' && (!locking || shown || repeat === password)

  return (
    <div className="space-y-4">
      <FileDropzone multiple onFiles={(f) => void add(f)} title="Drop files to lock or unlock" hint="A file that this page locked opens with its password. Any other file gets locked." disabled={busy} />
      {files.length > 0 ? (
        <FileChips
          files={files}
          onRemove={
            busy
              ? undefined
              : (i) => {
                  setFiles((list) => list.filter((_, n) => n !== i))
                  setResults([])
                  setError(null)
                }
          }
        />
      ) : null}

      {files.length > 0 ? (
        <form onSubmit={(e) => void run(e)} className="space-y-4 rounded-xl bg-card p-4 sm:p-5" data-mode={mode}>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <PasswordField label="Password" value={password} onChange={setPassword} shown={shown} onShown={setShown} autoComplete={locking ? 'new-password' : 'current-password'} disabled={busy} />
            {locking && !shown ? <PasswordField label="The same password again" value={repeat} onChange={setRepeat} shown={shown} onShown={setShown} autoComplete="new-password" disabled={busy} /> : null}
          </div>
          {mismatch ? (
            <p className="flex items-start gap-2 text-sm" role="status">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              The two passwords are different.
            </p>
          ) : null}
          {weak && locking ? (
            <p className="flex items-start gap-2 text-sm text-pretty" role="status">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              This password is easy to guess. Use five or more random words, or a password that this page makes.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!ready || busy}>
              {locking ? <Lock className="size-4" aria-hidden="true" /> : <LockOpen className="size-4" aria-hidden="true" />}
              {locking ? 'Lock with this password' : 'Unlock'}
            </Button>
            {locking ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setPassword(strongPassword())
                  setShown(true)
                }}
              >
                <KeyRound className="size-4" aria-hidden="true" />
                Make a strong password
              </Button>
            ) : null}
            {locking && shown && password ? <CopyButton value={password} label="Copy the password" size="default" /> : null}
          </div>
          {locking ? <p className="text-sm text-pretty text-muted-foreground">Save the password before you delete the original file. Nobody can open the locked file without it, and this page cannot reset it.</p> : null}
        </form>
      ) : null}

      {busy ? (
        <div className="space-y-2">
          <ProgressPanel label={progress > 0 ? (locking ? 'Locking…' : 'Unlocking…') : 'Making the key from the password…'} value={progress > 0 ? progress : undefined} />
          <Button type="button" variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        </div>
      ) : null}
      {error ? <ErrorNote title={locking ? 'The files are not locked' : 'The file did not open'} message={error} /> : null}

      {results.length > 0 ? (
        <ul className="space-y-2" aria-label="Finished files">
          {results.map((r, i) => (
            <li key={`${i}-${r.name}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-3">
              <span className="min-w-0 truncate text-[0.9375rem] font-[620]" translate="no">
                {r.name}
              </span>
              <DownloadButton blob={r.blob} filename={r.name} label="Download" />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
