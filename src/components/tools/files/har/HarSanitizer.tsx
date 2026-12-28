import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RULES, type RuleId } from '@/lib/files/har/sanitize'
import type { HarRequest, HarResponse } from '@/lib/files/har/worker'
import { errorText, isCancel, runJob } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { formatBytes, stripExtension } from '@/lib/utils'
import { MoreOptions, SourceRow, SwitchField } from '../shared/fields'

const spawn = () => new Worker(new URL('../../../../lib/files/har/worker.ts', import.meta.url), { type: 'module', name: 'har' })

const ruleLabel = (id: RuleId): string => RULES.find((r) => r.id === id)?.label ?? id

export default function HarSanitizer() {
  const wordsId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [rules, setRules] = useState<RuleId[]>(() => RULES.filter((r) => r.on).map((r) => r.id))
  const [words, setWords] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<HarResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  // The file is cleaned as soon as it is there, and again after each change.
  useEffect(() => {
    if (!file) return
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setResult(null)
    setError(null)
    setBusy(true)
    const timer = setTimeout(
      () => {
        runJob<HarRequest, HarResponse>(spawn, { file, rules, words: words.split('\n') }, { signal: controller.signal })
          .then((out) => !controller.signal.aborted && setResult(out))
          .catch((err: unknown) => {
            if (!isCancel(err) && !controller.signal.aborted) setError(errorText(err, 'The file could not be read. Export it from the browser again.'))
          })
          .finally(() => !controller.signal.aborted && setBusy(false))
      },
      words === '' ? 0 : 400,
    )
    return () => clearTimeout(timer)
  }, [file, rules, words])

  const groups = useMemo(() => RULES.flatMap((r) => {
    const items = (result?.removals ?? []).filter((x) => x.rule === r.id)
    return items.length > 0 ? [{ id: r.id, items, total: items.reduce((n, i) => n + i.count, 0) }] : []
  }), [result])
  const total = groups.reduce((n, g) => n + g.total, 0)
  const keepsBodies = !rules.includes('request-body') || !rules.includes('response-body')

  return (
    <div className="space-y-4">
      <FileDropzone accept=".har,.json,application/json" onFiles={(f) => setFile(f[0] ?? null)} title="Drop a HAR file here" hint="Secrets are taken out before you send it to support." />
      {file ? <SourceRow name={file.name} facts={[formatBytes(file.size), ...(result ? [countOf(result.requests, 'request', 'requests'), countOf(result.hosts.length, 'site', 'sites')] : [])].join(', ')} /> : null}
      <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
        <h2 className="t-h3">Remove</h2>
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {RULES.map((r) => (
            <SwitchField key={r.id} label={r.label} hint={r.hint} checked={rules.includes(r.id)} onChange={(on) => setRules((list) => (on ? [...list, r.id] : list.filter((x) => x !== r.id)))} />
          ))}
        </div>
        <MoreOptions label="Your own words">
          <div className="space-y-1.5">
            <Label htmlFor={wordsId}>Words to remove, one on each line</Label>
            <Textarea id={wordsId} rows={3} value={words} onChange={(e) => setWords(e.currentTarget.value)} placeholder={'Acme GmbH\ncustomer-4711'} />
            <p className="text-[0.8125rem] text-muted-foreground">Upper and lower case must match.</p>
          </div>
        </MoreOptions>
      </div>
      {busy ? <ProgressPanel label="Looking for secrets…" /> : null}
      {error ? <ErrorNote title="The file was not cleaned" message={error} /> : null}
      {result && file ? (
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5" data-result={total}>
          <div className="flex flex-wrap items-center gap-3">
            <p className="me-auto flex items-center gap-2 text-[1.0625rem] font-[680]" role="status">
              <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
              {total === 0 ? 'Nothing to remove was found.' : `${countOf(total, 'value', 'values')} removed`}
            </p>
            <DownloadButton blob={result.blob} filename={`${stripExtension(file.name)}-clean.har`} label="Download the clean HAR" />
          </div>
          {keepsBodies ? <p className="text-sm text-pretty">Sent or received content is still in the file. It can hold names, addresses and other private data that no rule finds.</p> : null}
          {groups.map((g) => (
            <section key={g.id} className="space-y-2">
              <h3 className="text-[0.9375rem] font-[650]">{ruleLabel(g.id)}</h3>
              <ul className="space-y-1.5">
                {g.items.slice(0, 40).map((i) => (
                  <li key={i.name} className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="min-w-0 [overflow-wrap:anywhere]" translate="no">
                      <span className="font-mono text-[0.8125rem]">{i.name}</span>
                      {i.hosts.length > 0 ? <span className="block text-[0.8125rem] text-muted-foreground">{i.hosts.slice(0, 4).join(', ')}{i.hosts.length > 4 ? ` +${i.hosts.length - 4}` : ''}</span> : null}
                    </span>
                    <span className="num shrink-0">{i.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  )
}
