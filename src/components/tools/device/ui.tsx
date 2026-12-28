import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export function Toggle({ label, hint, checked, onChange, className }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; className?: string }) {
  const id = useId()
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <Label htmlFor={id} className="cursor-pointer text-sm">
          {label}
        </Label>
        {hint ? <p className="mt-1 text-[0.8125rem] text-pretty text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export interface PickOption<T extends string> {
  value: T
  label: string
}

export function Pick<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: readonly PickOption<T>[]; onChange: (v: T) => void; className?: string }) {
  const id = useId()
  return (
    <div className={cn('grid min-w-0 content-start gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** A slider with its value beside the label. */
export function Dial({ label, value, min, max, step = 1, onChange, show, className }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show?: string; className?: string }) {
  return (
    <div className={cn('min-w-0 space-y-2.5', className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="num text-muted-foreground">{show ?? value}</span>
      </div>
      <Slider aria-label={label} value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)} />
    </div>
  )
}

/** A whole or decimal number field that keeps what is typed and reports only valid values. */
export function NumberField({ label, value, min, max, step = 1, onChange, unit, className }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string; className?: string }) {
  const id = useId()
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          key={value}
          id={id}
          type="number"
          inputMode={step % 1 ? 'decimal' : 'numeric'}
          min={min}
          max={max}
          step={step}
          defaultValue={value}
          className="num"
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          onBlur={(e) => {
            const n = Number(e.target.value)
            const next = e.target.value.trim() === '' || !Number.isFinite(n) ? value : Math.min(max, Math.max(min, n))
            e.target.value = String(next)
            if (next !== value) onChange(next)
          }}
        />
        {unit ? <span className="shrink-0 text-sm text-muted-foreground">{unit}</span> : null}
      </div>
    </div>
  )
}

/** Readouts in a row: grey label, ink value. */
export function Readouts({ items, className }: { items: { label: string; value: ReactNode; hint?: string }[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]', className)}>
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="text-[0.875rem] text-muted-foreground">{it.label}</dt>
          <dd className="num mt-0.5 text-[1.375rem] leading-snug font-[680] break-words text-foreground" translate="no">
            {it.value}
          </dd>
          {it.hint ? <dd className="mt-0.5 text-[0.8125rem] text-pretty text-muted-foreground">{it.hint}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

/** A disclosure for options that most visitors do not need. */
export function More({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="group" open={open}>
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-md py-1 text-sm font-[600] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 9 9" className="size-2.5 fill-current transition-transform duration-200 ease-(--ease-out) group-open:rotate-90 rtl:-scale-x-100" aria-hidden="true">
          <path d="M2 0h2v1h1v1h1v1h1v3H6v1H5v1H4v1H2z" />
        </svg>
        {label}
      </summary>
      <div className="mt-4 space-y-5">{children}</div>
    </details>
  )
}

/** True when a key press belongs to a field, a button or an open menu, so a shortcut must not take it. */
export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target
  if (!(t instanceof HTMLElement)) return false
  return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest('[role="slider"],[role="listbox"],[role="dialog"],[role="menu"]') !== null
}

/** Page shortcuts by `event.key` in lower case. A focused button keeps Space and Enter. */
export function useHotkeys(map: Record<string, () => void>): void {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTyping(e)) return
      const onControl = e.target instanceof HTMLElement && e.target.closest('button,a,summary,[role="button"],[role="switch"],[role="radio"]') !== null
      if (onControl && (e.key === ' ' || e.key === 'Enter' || e.key.startsWith('Arrow'))) return
      const run = ref.current[e.key.toLowerCase()]
      if (!run) return
      e.preventDefault()
      run()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** A key cap in running text. */
export function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-sm bg-background px-1.5 py-0.5 font-sans text-[0.8125em] font-[600] text-foreground" translate="no">
      {children}
    </kbd>
  )
}

/** One spoken line for screen readers, for facts that a canvas shows. */
export function Say({ children }: { children: ReactNode }) {
  return (
    <p className="sr-only" role="status" aria-live="polite">
      {children}
    </p>
  )
}
