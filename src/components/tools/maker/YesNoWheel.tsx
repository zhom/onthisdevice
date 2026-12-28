import { useMemo, useRef, useState } from 'react'
import { RotateCcw, RotateCw } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { ClockFace } from '../clock/kit'
import { Kbd, Say, Toggle, useHotkeys } from '../device/ui'
import { SegmentedField } from '../generators/GenUi'
import type { WheelHandle } from './Wheel'
import { Wheel } from './Wheel'

type Kind = 'two' | 'three'
const ANSWERS = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No' },
  { id: 'maybe', label: 'Maybe' },
] as const

export default function YesNoWheel() {
  const [question, setQuestion] = useState('')
  const [kind, setKind] = useState<Kind>('two')
  const [sound, setSound] = useState(true)
  const [spinning, setSpinning] = useState(false)
  const [answer, setAnswer] = useState<number | null>(null)
  const [counts, setCounts] = useState([0, 0, 0])
  const wheel = useRef<WheelHandle | null>(null)
  const kinds = kind === 'two' ? 2 : 3
  // Every answer has the same number of slices, so every answer has the same chance.
  const slices = useMemo(() => Array.from({ length: kind === 'two' ? 8 : 6 }, (_, i) => ANSWERS[i % kinds].label), [kind, kinds])
  const spin = () => wheel.current?.spin()
  useHotkeys({ ' ': spin })
  const total = counts.reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="space-y-1.5">
          <Label htmlFor="yn-question">Your question (optional)</Label>
          <Input
            id="yn-question"
            value={question}
            maxLength={140}
            autoComplete="off"
            placeholder="Should I order pizza tonight?"
            onChange={(e) => {
              setQuestion(e.target.value)
              setAnswer(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') spin()
            }}
          />
        </div>
        <ClockFace>
          {(big) => (
            <div className={cn('space-y-4', big && 'mx-auto w-full max-w-5xl')}>
              {big && question ? (
                <p className="pe-12 text-center text-3xl font-[680]" translate="no">
                  {question}
                </p>
              ) : null}
              <Wheel
                names={slices}
                sound={sound}
                handle={wheel}
                className={big ? 'h-[66vh]' : 'h-[min(84vw,28rem)]'}
                onStart={() => {
                  setSpinning(true)
                  setAnswer(null)
                }}
                onStop={(i) => {
                  setSpinning(false)
                  setAnswer(i % kinds)
                  setCounts((c) => c.map((v, k) => (k === i % kinds ? v + 1 : v)))
                }}
              />
              <div className="flex min-h-20 items-center justify-between gap-4">
                <p className="text-[4rem] leading-none font-[780]" role="status" data-answer={answer === null ? '' : ANSWERS[answer].id}>
                  {answer !== null ? <span className="reveal inline-block">{ANSWERS[answer].label}</span> : <span className="text-[1rem] font-[500] text-muted-foreground">{spinning ? 'The wheel turns' : 'Think of a question and spin'}</span>}
                </p>
                <Button type="button" size="lg" onClick={spin} disabled={spinning}>
                  <RotateCw aria-hidden="true" />
                  Spin
                </Button>
              </div>
            </div>
          )}
        </ClockFace>
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          You can also press <Kbd>Space</Kbd> or the wheel.
        </p>
        <Say>{answer !== null ? ANSWERS[answer].label : ''}</Say>
      </ToolPanel>

      <ToolPanel>
        <div className="grid gap-5 sm:grid-cols-2">
          <SegmentedField
            label="Answers"
            value={kind}
            options={[
              { value: 'two', label: 'Yes or no' },
              { value: 'three', label: 'Yes, no or maybe' },
            ]}
            onChange={(k) => {
              setKind(k)
              setAnswer(null)
              setCounts([0, 0, 0])
            }}
          />
          <Toggle label="Sound" checked={sound} onChange={setSound} className="items-center sm:pt-5" />
        </div>
        {total ? (
          <div className="space-y-2">
            {ANSWERS.slice(0, kinds).map((a, i) => (
              <div key={a.id} className="grid grid-cols-[4rem_1fr_2.5rem] items-center gap-3 text-sm">
                <span>{a.label}</span>
                <span className="block h-2.5 bg-background">
                  <span className="block h-full origin-left bg-foreground transition-transform duration-300 ease-(--ease-out) rtl:origin-right" style={{ transform: `scaleX(${counts[i] / total})` }} />
                </span>
                <span className="num text-end">{counts[i]}</span>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setCounts([0, 0, 0])}>
              <RotateCcw aria-hidden="true" />
              Reset the count
            </Button>
          </div>
        ) : null}
      </ToolPanel>
    </div>
  )
}
