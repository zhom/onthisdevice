import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { LineChart } from '@/components/viz'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn, formatNumber } from '@/lib/utils'
import { SegmentedField } from '../generators/GenUi'
import { randomBelow } from '../generators/randomlib'
import type { SourceId } from './typing'
import { cleanText, countCorrect, makeText, score } from './typing'
import { Kbd, Readouts, Say } from './ui'

const TIMES = ['15', '30', '60', '120'] as const
type Time = (typeof TIMES)[number]
const SOURCES: { value: SourceId; label: string }[] = [
  { value: 'passages', label: 'Short stories' },
  { value: 'words', label: 'Common words' },
  { value: 'own', label: 'My own text' },
]
const LINE = 36

/** One word of the text. Only the words near the caret render again on a key press. */
const Word = memo(function Word({ text, typed, from }: { text: string; typed: string; from: number }) {
  return (
    <span className="inline-block whitespace-pre">
      {[...text].map((c, i) => {
        const t = typed[i]
        const state = t === undefined ? 'todo' : t === c ? 'ok' : 'bad'
        return (
          <span
            key={i}
            data-i={from + i}
            className={cn(
              state === 'todo' && 'text-muted-foreground',
              state === 'ok' && 'text-foreground',
              state === 'bad' && 'bg-foreground text-background',
            )}
          >
            {c}
          </span>
        )
      })}
    </span>
  )
})

export default function TypingSpeedTest() {
  const [time, setTime] = useState<Time>('60')
  const [source, setSource] = useState<SourceId>('passages')
  const [own, setOwn] = useState('')
  const [text, setText] = useState('')
  const [typed, setTyped] = useState('')
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready')
  const [left, setLeft] = useState(60)
  const [keys, setKeys] = useState({ typed: 0, wrong: 0 })
  const [misses, setMisses] = useState<Record<string, number>>({})
  const [curve, setCurve] = useState<number[]>([])
  const [focused, setFocused] = useState(false)
  const [spent, setSpent] = useState(0)
  const field = useRef<HTMLTextAreaElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const lines = useRef<HTMLDivElement>(null)
  const caret = useRef<HTMLSpanElement>(null)
  const start = useRef(0)
  const typedRef = useRef('')
  const seconds = Number(time)

  const restart = useCallback(
    (focus = true) => {
      setText(makeText(source, seconds, randomBelow, own))
      setTyped('')
      typedRef.current = ''
      setKeys({ typed: 0, wrong: 0 })
      setMisses({})
      setCurve([])
      setLeft(seconds)
      setPhase('ready')
      if (focus) field.current?.focus({ preventScroll: true })
    },
    [source, seconds, own],
  )

  useEffect(() => restart(false), [restart])

  const finish = useCallback((ms: number) => {
    setSpent(ms)
    setPhase('done')
  }, [])

  useEffect(() => {
    if (phase !== 'running') return
    const id = window.setInterval(() => {
      const ms = performance.now() - start.current
      if (ms >= seconds * 1000) return finish(seconds * 1000)
      setLeft(Math.ceil(seconds - ms / 1000))
      const s = Math.floor(ms / 1000)
      setCurve((c) => (s >= 2 && s > c.length + 1 ? [...c, score(countCorrect(text, typedRef.current), 0, 0, ms).wpm] : c))
    }, 100)
    return () => window.clearInterval(id)
  }, [phase, seconds, text, finish])

  const onInput = (value: string) => {
    if (phase === 'done' || !text) return
    const next = value.replace(/\n/g, ' ').slice(0, text.length)
    if (phase === 'ready' && next) {
      start.current = performance.now()
      setPhase('running')
    }
    const before = typedRef.current
    if (next.length > before.length) {
      let wrong = 0
      const add: string[] = []
      for (let i = before.length; i < next.length; i++)
        if (next[i] !== text[i]) {
          wrong++
          add.push(text[i])
        }
      setKeys((k) => ({ typed: k.typed + next.length - before.length, wrong: k.wrong + wrong }))
      if (add.length) setMisses((m) => add.reduce((acc, c) => ({ ...acc, [c]: (acc[c] ?? 0) + 1 }), m))
    }
    typedRef.current = next
    setTyped(next)
    if (next.length >= text.length) finish(performance.now() - start.current)
  }

  const words = useMemo(() => {
    const out: { text: string; from: number }[] = []
    let from = 0
    for (const w of text.split(/(?<= )/)) {
      out.push({ text: w, from })
      from += w.length
    }
    return out
  }, [text])

  // The caret slides to the next character, and the text moves up one line at a time.
  useLayoutEffect(() => {
    const place = () => {
      const host = lines.current
      const el = host?.querySelector<HTMLElement>(`[data-i="${Math.min(typed.length, text.length - 1)}"]`)
      if (!host || !el || !caret.current) return
      const h = host.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const end = typed.length >= text.length
      const x = (end ? r.right : r.left) - h.left
      const y = r.top - h.top
      const line = Math.round(y / LINE)
      caret.current.style.transform = `translate(${x}px, ${line * LINE}px)`
      host.style.transform = `translateY(${-Math.max(0, line - 1) * LINE}px)`
    }
    place()
    const ro = new ResizeObserver(place)
    if (box.current) ro.observe(box.current)
    document.fonts?.ready.then(place).catch(() => {})
    return () => ro.disconnect()
  }, [typed, text])

  const correct = useMemo(() => countCorrect(text, typed), [text, typed])
  const ms = phase === 'done' ? spent : phase === 'running' ? performance.now() - start.current : 0
  const s = score(correct, keys.typed, keys.wrong, Math.max(ms, phase === 'running' ? 1000 : ms))
  const worst = Object.entries(misses)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  const locked = phase === 'running'

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className={cn('grid gap-4 transition-opacity duration-300 sm:grid-cols-2', locked && 'opacity-40')}>
          <SegmentedField label="Text" value={source} options={SOURCES} onChange={setSource} />
          <SegmentedField label="Time" value={time} options={TIMES.map((t) => ({ value: t, label: `${t} s` }))} onChange={setTime} />
        </div>
        {source === 'own' ? (
          <div className="space-y-1.5">
            <Label htmlFor="own-text">Your text</Label>
            <Textarea id="own-text" value={own} rows={3} maxLength={20000} placeholder="Paste the text that you want to type" onChange={(e) => setOwn(e.target.value)} />
          </div>
        ) : null}

        <div ref={box} data-area className="relative cursor-text overflow-hidden rounded-lg bg-background px-4 py-4 sm:px-5" onPointerDown={(e) => (e.preventDefault(), field.current?.focus({ preventScroll: true }))}>
          <div className="relative overflow-hidden" style={{ height: LINE * 4 }}>
            <div ref={lines} dir="ltr" translate="no" aria-hidden="true" className="relative text-[1.25rem] font-[480] transition-transform duration-200 ease-(--ease-out) select-none" style={{ lineHeight: `${LINE}px` }}>
              {words.map((w) => (
                <Word key={w.from} text={w.text} from={w.from} typed={typed.slice(w.from, w.from + w.text.length)} />
              ))}
              <span
                ref={caret}
                className={cn('absolute top-[5px] left-0 w-[2px] bg-foreground transition-transform duration-75 ease-(--ease-out)', focused && phase !== 'done' ? 'opacity-100' : 'opacity-0')}
                style={{ height: LINE - 10 }}
              />
            </div>
          </div>
          <textarea
            ref={field}
            value={typed}
            onChange={(e) => onInput(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') (e.preventDefault(), restart())
              // The caret stays at the end, as in the text above.
              if (/^(Arrow|Home|End|Page)/.test(e.key)) e.preventDefault()
            }}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            disabled={!text}
            aria-label="Type the text here"
            aria-describedby="typing-text"
            className="absolute inset-x-0 bottom-0 h-px w-full resize-none overflow-hidden bg-transparent text-transparent caret-transparent opacity-0 outline-none"
          />
          <p id="typing-text" className="sr-only" translate="no">
            {text}
          </p>
          {!focused && phase !== 'done' ? (
            <div className="absolute inset-0 grid place-items-center bg-background/80">
              <span className="rounded-md bg-foreground px-4 py-2 text-sm font-[600] text-background">
                {text ? (phase === 'running' ? 'Press here to go on' : 'Press here and type') : 'Paste your text above first'}
              </span>
            </div>
          ) : null}
        </div>

        <Readouts
          items={[
            { label: 'Words per minute', value: formatNumber(s.wpm, 0) },
            { label: 'Accuracy', value: `${formatNumber(s.accuracy * 100, 1)}%` },
            { label: 'With errors', value: formatNumber(s.raw, 0), hint: 'Every key press, right or wrong' },
            { label: 'Time left', value: phase === 'done' ? '0 s' : `${left} s` },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant={phase === 'done' ? 'default' : 'outline'} size="sm" onClick={() => restart()}>
            <RotateCcw aria-hidden="true" />
            New text
          </Button>
          <p className="text-sm text-muted-foreground">
            <Kbd>Esc</Kbd> also starts a new text. The clock starts on the first key.
          </p>
        </div>
        <Say>{phase === 'done' ? `${formatNumber(s.wpm, 0)} words per minute, ${formatNumber(s.accuracy * 100, 0)}% accuracy` : ''}</Say>
      </ToolPanel>

      {phase === 'done' ? (
        <ToolPanel title="Your result">
          <p className="text-[2.5rem] leading-tight font-[740]">
            <span className="num" translate="no">
              {formatNumber(s.wpm, 0)}
            </span>{' '}
            words per minute
          </p>
          {curve.length > 2 ? (
            <LineChart
              x={curve.map((_, i) => i + 2)}
              series={[{ id: 'wpm', label: 'Words per minute', values: curve }]}
              xLabel="Second"
              formatY={(v) => formatNumber(v, 0)}
              formatValue={(v) => formatNumber(v, 0)}
              height={180}
              summary="Average speed up to each second of the test."
            />
          ) : null}
          {worst.length ? (
            <p className="text-sm text-muted-foreground">
              Most missed keys:{' '}
              <span translate="no" className="text-foreground">
                {worst.map(([c, n]) => `${c === ' ' ? 'Space' : c} (${n})`).join(', ')}
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">You made no mistakes.</p>
          )}
        </ToolPanel>
      ) : null}
      {source === 'own' && own && cleanText(own) !== own.trim() ? <p className="text-sm text-muted-foreground">Line breaks became spaces, and curly quotes became straight ones, so you can type every character.</p> : null}
    </div>
  )
}
