import { useMemo, useState } from 'react'
import { AppWindow, Download, ExternalLink, Eye, EyeOff, TriangleAlert } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { Button } from '@/components/ui/button'
import { downloadBlob } from '@/lib/utils'
import { readContent, type CodeAction, type CodeField } from '@/lib/files/codes/content'
import type { FoundCode } from '@/lib/files/codes/types'

function ActionButton({ action }: { action: CodeAction }) {
  if (action.type === 'file') {
    return (
      <Button type="button" onClick={() => downloadBlob(new Blob([action.body], { type: action.mime }), action.filename)}>
        <Download className="size-4" aria-hidden="true" />
        {action.label}
      </Button>
    )
  }
  const Icon = action.type === 'open' ? ExternalLink : AppWindow
  return (
    <Button asChild>
      <a href={action.href} {...(action.type === 'open' ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}>
        <Icon className="size-4" aria-hidden="true" />
        {action.label}
      </a>
    </Button>
  )
}

function FieldRow({ field, copy }: { field: CodeField; copy: boolean }) {
  const [shown, setShown] = useState(!field.secret)
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <dt className="text-[0.8125rem] text-muted-foreground">{field.label}</dt>
        <dd className="text-[0.9375rem] break-words whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]" translate="no">
          {shown ? field.value : '•'.repeat(10)}
        </dd>
      </div>
      <div className="flex shrink-0">
        {field.secret ? (
          <Button type="button" variant="ghost" size="icon" aria-label={shown ? `Hide: ${field.label}` : `Show: ${field.label}`} onClick={() => setShown((s) => !s)}>
            {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </Button>
        ) : null}
        {copy ? <CopyButton value={field.value} label={`Copy: ${field.label}`} variant="ghost" size="icon" /> : null}
      </div>
    </div>
  )
}

export function ResultCard({ code, number }: { code: FoundCode; number?: number }) {
  const content = useMemo(() => readContent(code.text, code.format, code.binary), [code])
  const parsed = content.fields.length !== 1 || content.fields[0].value !== code.text
  return (
    <section className="rounded-xl bg-card p-4 motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 sm:p-5" data-code-kind={content.kind}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="t-h3">
          {number ? <span className="num">{number}. </span> : null}
          {content.kindLabel}
        </h3>
        <p className="text-[0.8125rem] text-muted-foreground">{code.formatLabel}</p>
      </div>
      <dl className="mt-3 space-y-2.5">
        {content.fields.map((f) => (
          <FieldRow key={f.id} field={f} copy={parsed} />
        ))}
      </dl>
      {content.warnings.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {content.warnings.map((w) => (
            <li key={w} className="flex items-start gap-2 text-sm text-foreground">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="text-pretty">{w}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {content.action ? <ActionButton action={content.action} /> : null}
        <CopyButton value={code.text} label={parsed ? 'Copy the full code text' : 'Copy'} size="default" />
      </div>
    </section>
  )
}
