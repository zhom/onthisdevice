import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { TimeChange } from '@/lib/files/subtitles/edit'
import { formatTime, parseTime, type Cue } from '@/lib/files/subtitles/format'
import { MoreOptions, NumberField, SelectField } from '../shared/fields'

const KINDS = [
  { value: 'shift', label: 'Move all lines by the same time' },
  { value: 'points', label: 'Match the first and the last line' },
  { value: 'rate', label: 'Change the frame rate' },
] as const
type Kind = (typeof KINDS)[number]['value']
const RATES = ['23.976', '24', '25', '29.97', '30', '50', '59.94', '60'].map((value) => ({ value, label: `${value} fps` }))
const STEPS = [-1, -0.1, 0.1, 1]

export interface TimeState {
  kind: Kind
  seconds: number
  first: string
  last: string
  rateFrom: string
  rateTo: string
  onlyFrom: string
}

export const START: TimeState = { kind: 'shift', seconds: 0, first: '', last: '', rateFrom: '23.976', rateTo: '25', onlyFrom: '' }

/** The change for one file, or null while a field is empty or wrong. */
export function changeFor(s: TimeState, cues: readonly Cue[]): TimeChange | null {
  if (s.kind === 'shift') return { type: 'shift', ms: Math.round(s.seconds * 1000) }
  if (s.kind === 'rate') return { type: 'rate', from: Number(s.rateFrom), to: Number(s.rateTo) }
  const a = cues[0]?.start
  const b = cues[cues.length - 1]?.start
  const first = s.first === '' ? a : parseTime(s.first)
  const last = s.last === '' ? b : parseTime(s.last)
  if (first === null || last === null || first === undefined || last === undefined || last <= first || a === b) return null
  return { type: 'points', from: [a, b], to: [first, last] }
}

function TimeInput({ label, value, onChange, placeholder, hint }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; hint?: string }) {
  const id = useId()
  const [touched, setTouched] = useState(false)
  const bad = touched && value !== '' && parseTime(value) === null
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.currentTarget.value)} onBlur={() => setTouched(true)} placeholder={placeholder} inputMode="decimal" className="font-mono" aria-invalid={bad} />
      <p className="text-[0.8125rem] text-muted-foreground">{bad ? 'Write the time as 1:02:03.5 or 62.5.' : hint}</p>
    </div>
  )
}

export function TimeSettings({ value: s, onChange, cues }: { value: TimeState; onChange: (value: TimeState) => void; cues: readonly Cue[] }) {
  const set = (patch: Partial<TimeState>) => onChange({ ...s, ...patch })
  const first = cues[0]
  const last = cues[cues.length - 1]
  return (
    <div className="space-y-5">
      <SelectField label="What to change" value={s.kind} onChange={(kind) => set({ kind })} options={KINDS} className="max-w-md" />
      {s.kind === 'shift' ? (
        <div className="space-y-3">
          <NumberField label="Move by" value={s.seconds} onChange={(seconds) => set({ seconds })} step="any" suffix="seconds" hint="A positive number shows the text later. Use -1.5 if the text comes too late." className="max-w-md" />
          <div className="flex flex-wrap gap-2">
            {STEPS.map((step) => (
              <Button key={step} type="button" variant="outline" size="sm" className="num" onClick={() => set({ seconds: Number((s.seconds + step).toFixed(3)) })}>
                {step > 0 ? '+' : '−'}
                {Math.abs(step)} s
              </Button>
            ))}
          </div>
        </div>
      ) : null}
      {s.kind === 'points' && first && last ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <TimeInput label="Right time of the first line" value={s.first} onChange={(v) => set({ first: v })} placeholder={formatTime(first.start, 'vtt')} hint={first.text.replace(/\n/g, ' ').slice(0, 80)} />
          <TimeInput label="Right time of the last line" value={s.last} onChange={(v) => set({ last: v })} placeholder={formatTime(last.start, 'vtt')} hint={last.text.replace(/\n/g, ' ').slice(0, 80)} />
        </div>
      ) : null}
      {s.kind === 'rate' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="The subtitles were made for" value={s.rateFrom} onChange={(rateFrom) => set({ rateFrom })} options={RATES} />
          <SelectField label="Your video runs at" value={s.rateTo} onChange={(rateTo) => set({ rateTo })} options={RATES} />
        </div>
      ) : null}
      {s.kind === 'shift' ? (
        <MoreOptions>
          <div className="max-w-md">
            <TimeInput label="Change only lines after" value={s.onlyFrom} onChange={(v) => set({ onlyFrom: v })} placeholder="0:00:00" hint="For a video with an added or a missing scene." />
          </div>
        </MoreOptions>
      ) : null}
    </div>
  )
}
