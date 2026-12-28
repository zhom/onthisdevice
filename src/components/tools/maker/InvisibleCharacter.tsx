import { useMemo, useState } from 'react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { countOf } from '@/lib/i18n/count'
import { cn } from '@/lib/utils'
import { Dial } from '../device/ui'
import { BLANKS, findHidden, uPlus } from './invisible'

const MAX_SHOWN = 4000

export default function InvisibleCharacter() {
  const [id, setId] = useState(BLANKS[0].id)
  const [count, setCount] = useState(1)
  const [text, setText] = useState('')
  const b = BLANKS.find((x) => x.id === id) ?? BLANKS[0]
  const value = String.fromCodePoint(b.code).repeat(count)
  const r = useMemo(() => findHidden(text), [text])
  const total = r.found.reduce((a, f) => a + f.count, 0)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[1.75rem] leading-tight font-[740]">{b.name}</p>
            <p className="mt-1 text-[0.9375rem] text-pretty text-muted-foreground">
              <code className="font-mono text-foreground">{uPlus(b.code)}</code> {b.use}
            </p>
          </div>
          <CopyButton key={b.id} value={value} label={count === 1 ? 'Copy character' : `Copy ${count} characters`} variant="default" size="lg" className="shrink-0" />
        </div>
        <div className="flex h-20 items-center justify-center rounded-lg bg-background" dir="ltr">
          <span className="text-[1.5rem] text-muted-foreground" aria-hidden="true">
            [
          </span>
          <span className="max-w-[80%] overflow-hidden bg-foreground text-[1.5rem] leading-[1.3] whitespace-pre transition-[width]" data-sample translate="no">
            {value}
          </span>
          <span className="text-[1.5rem] text-muted-foreground" aria-hidden="true">
            ]
          </span>
        </div>
        <p className="text-sm text-muted-foreground">The bar between the brackets shows the width of what you copy.</p>
        <Dial label="How many" value={count} min={1} max={100} onChange={setCount} />
        <div role="radiogroup" aria-label="Character" className="grid gap-1.5 sm:grid-cols-2">
          {BLANKS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === id}
              onClick={() => setId(x.id)}
              className={cn('flex cursor-pointer items-baseline justify-between gap-3 rounded-md px-3 py-2.5 text-start text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring', x.id === id ? 'bg-foreground text-background' : 'bg-background hover:text-foreground')}
            >
              <span className="font-[600]">{x.name}</span>
              <span className={cn('shrink-0', x.id === id ? '' : 'text-muted-foreground')}>{x.wide ? 'visible gap' : 'no width'}</span>
            </button>
          ))}
        </div>
      </ToolPanel>

      <ToolPanel title="Find hidden characters in a text" footer={total ? <CopyButton value={r.clean} label="Copy the text without them" /> : null}>
        <div className="space-y-1.5">
          <Label htmlFor="inv-text">Paste a text, or test a copied character here</Label>
          <Textarea id="inv-text" rows={3} className="max-h-72" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        {text ? (
          <div className="space-y-4">
            <p className="text-[1.0625rem] font-[660]" role="status" data-count={total}>
              {total ? countOf(total, 'hidden character', 'hidden characters') : 'No hidden characters'}
            </p>
            {total ? (
              <>
                <p className="max-h-60 overflow-auto rounded-lg bg-background p-3 text-sm leading-7 break-words whitespace-pre-wrap" translate="no">
                  {r.pieces.slice(0, MAX_SHOWN).map((p, i) =>
                    'text' in p ? (
                      <span key={i}>{p.text}</span>
                    ) : (
                      <span key={i} className="mx-0.5 rounded-[3px] bg-foreground px-1 py-0.5 font-mono text-[0.75em] text-background">
                        {uPlus(p.code)}
                      </span>
                    ),
                  )}
                </p>
                <ul className="space-y-1 text-sm">
                  {r.found.map((f) => (
                    <li key={f.code} className="flex gap-3">
                      <code className="w-16 shrink-0 font-mono">{uPlus(f.code)}</code>
                      <span className="flex-1">{f.name}</span>
                      <span className="num">{f.count}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}
      </ToolPanel>
    </div>
  )
}
