/** Form rows for the file tools: label, control and one line of help. */
import { useId, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export interface Option<T extends string = string> {
  value: T
  label: string
}

const Hint = ({ children }: { children?: ReactNode }) => (children ? <p className="text-[0.8125rem] text-pretty text-muted-foreground">{children}</p> : null)

export function SelectField<T extends string>({ label, value, onChange, options, hint, disabled, className }: { label: string; value: T; onChange: (value: T) => void; options: readonly Option<T>[]; hint?: ReactNode; disabled?: boolean; className?: string }) {
  const id = useId()
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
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
      <Hint>{hint}</Hint>
    </div>
  )
}

/** A number box. The text stays as typed; `onChange` gets only numbers inside the limits. */
export function NumberField({ label, value, onChange, min, max, step = 1, hint, disabled, suffix, className }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number | 'any'; hint?: ReactNode; disabled?: boolean; suffix?: string; className?: string }) {
  const id = useId()
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          key={value}
          id={id}
          type="number"
          inputMode="decimal"
          defaultValue={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onBlur={(e) => {
            const n = e.currentTarget.valueAsNumber
            const next = Number.isFinite(n) ? Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n)) : value
            e.currentTarget.value = String(next)
            if (next !== value) onChange(next)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        {suffix ? <span className="shrink-0 text-sm text-muted-foreground">{suffix}</span> : null}
      </div>
      <Hint>{hint}</Hint>
    </div>
  )
}

export function RangeField({ label, value, onChange, min, max, step = 1, format = String, hint, disabled, className }: { label: string; value: number; onChange: (value: number) => void; min: number; max: number; step?: number; format?: (value: number) => string; hint?: ReactNode; disabled?: boolean; className?: string }) {
  const id = useId()
  return (
    <div className={cn('min-w-0 space-y-2.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span className="num text-sm text-muted-foreground">{format(value)}</span>
      </div>
      <Slider id={id} aria-label={label} min={min} max={max} step={step} value={[value]} onValueChange={(v) => onChange(v[0] ?? value)} disabled={disabled} />
      <Hint>{hint}</Hint>
    </div>
  )
}

export function SwitchField({ label, checked, onChange, hint, disabled, className }: { label: string; checked: boolean; onChange: (checked: boolean) => void; hint?: ReactNode; disabled?: boolean; className?: string }) {
  const id = useId()
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <Hint>{hint}</Hint>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  )
}

/** Advanced settings behind a native disclosure. */
export function MoreOptions({ children, label = 'More options' }: { children: ReactNode; label?: string }) {
  return (
    <details className="group">
      <summary className="-mx-2 inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-[600] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="size-4 transition-transform duration-200 ease-(--ease-out) group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
      </summary>
      <div className="mt-3 space-y-4">{children}</div>
    </details>
  )
}

/** One line for the file in work: its name, facts about it, and a way to take another. */
export function SourceRow({ name, facts, action }: { name: string; facts: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-card px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-[0.9375rem] font-[620] text-foreground" title={name} translate="no">
          {name}
        </p>
        <p className="num text-[0.8125rem] text-muted-foreground">{facts}</p>
      </div>
      {action}
    </div>
  )
}
