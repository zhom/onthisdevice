import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCw, Shuffle, Undo2, X } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { countOf } from '@/lib/i18n/count'
import { cn } from '@/lib/utils'
import { ClockFace } from '../clock/kit'
import { Kbd, Say, Toggle, useHotkeys } from '../device/ui'
import { shuffle } from '../generators/randomlib'
import type { WheelHandle } from './Wheel'
import { Wheel } from './Wheel'
import { MAX_NAMES, parseNames } from './wheel-math'

const SAMPLE = ['Ava', 'Noah', 'Mia', 'Liam', 'Zoe', 'Omar', 'Ella', 'Yuki']
const KEY = 'otd:wheel'

export default function WheelSpinner() {
  const [text, setText] = useState(SAMPLE.join('\n'))
  const [remove, setRemove] = useState(false)
  const [sound, setSound] = useState(true)
  const [keep, setKeep] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<string | null>(null)
  const [history, setHistory] = useState<string[]>([])
  const [undo, setUndo] = useState<string | null>(null)
  const wheel = useRef<WheelHandle | null>(null)
  const names = useMemo(() => parseNames(text), [text])
  /** The winner that leaves the list before the next spin. */
  const leaving = useRef<number | null>(null)

  useEffect(() => {
    try {
      const old = localStorage.getItem(KEY)
      if (old !== null) {
        setText(old)
        setKeep(true)
      }
    } catch {
      /* storage is off */
    }
  }, [])
  useEffect(() => {
    try {
      if (keep) localStorage.setItem(KEY, text)
      else localStorage.removeItem(KEY)
    } catch {
      /* storage is off */
    }
  }, [keep, text])

  const without = (i: number) => names.filter((_, k) => k !== i).join('\n')
  const takeOut = (i: number) => {
    setUndo(text)
    setText(without(i))
    leaving.current = null
  }
  const spin = () => {
    if (wheel.current?.spinning()) return
    if (leaving.current !== null && remove && names.length > 1) {
      takeOut(leaving.current)
      // Let the wheel paint the shorter list first.
      requestAnimationFrame(() => requestAnimationFrame(() => wheel.current?.spin()))
    } else wheel.current?.spin()
  }
  useHotkeys({ ' ': spin })

  const edit = (value: string) => {
    leaving.current = null
    setWinner(null)
    setText(value)
  }
  const over = text.split(/\r?\n/).filter((l) => l.trim()).length - MAX_NAMES

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <ToolPanel>
        <ClockFace>
          {(big) => (
            <div className={cn('space-y-4', big && 'mx-auto w-full max-w-5xl')}>
              <Wheel
                names={names}
                sound={sound}
                handle={wheel}
                className={big ? 'h-[72vh]' : 'h-[min(88vw,30rem)]'}
                onStart={() => {
                  setSpinning(true)
                  setWinner(null)
                }}
                onStop={(i) => {
                  setSpinning(false)
                  setWinner(names[i])
                  setHistory((h) => [names[i], ...h].slice(0, 200))
                  leaving.current = i
                }}
              />
              <div className="flex min-h-14 flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 flex-1 text-[1.75rem] leading-tight font-[760] break-words" role="status" data-winner={winner ?? ''}>
                  {winner !== null ? (
                    <span className="reveal inline-block" translate="no">
                      {winner}
                    </span>
                  ) : (
                    <span className="text-[1rem] font-[500] text-muted-foreground">{spinning ? 'The wheel turns' : names.length ? countOf(names.length, 'name on the wheel', 'names on the wheel') : 'Write some names first'}</span>
                  )}
                </p>
                {winner !== null && !remove && names.length > 1 ? (
                  <Button type="button" variant="outline" onClick={() => leaving.current !== null && (takeOut(leaving.current), setWinner(null))}>
                    <X aria-hidden="true" />
                    Remove this name
                  </Button>
                ) : null}
                <Button type="button" size="lg" onClick={spin} disabled={spinning || names.length === 0}>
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
        <Say>{winner !== null ? `The wheel stopped at ${winner}` : ''}</Say>
      </ToolPanel>

      <div className="space-y-4">
        <ToolPanel title="Names">
          <div className="space-y-1.5">
            <Label htmlFor="wheel-names">One name per line</Label>
            <Textarea id="wheel-names" value={text} rows={9} disabled={spinning} spellCheck={false} className="max-h-80 min-h-52" onChange={(e) => edit(e.target.value)} />
            {over > 0 ? <p className="text-sm text-muted-foreground">The wheel holds {MAX_NAMES} names. The rest is not on it.</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={spinning || names.length < 2} onClick={() => edit(shuffle(names).join('\n'))}>
              <Shuffle aria-hidden="true" />
              Shuffle
            </Button>
            {undo !== null ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={spinning}
                onClick={() => {
                  edit(undo)
                  setUndo(null)
                }}
              >
                <Undo2 aria-hidden="true" />
                Undo remove
              </Button>
            ) : null}
          </div>
          <Toggle label="Remove each winner" hint="The name leaves the wheel at the next spin." checked={remove} onChange={setRemove} />
          <Toggle label="Sound" checked={sound} onChange={setSound} />
          <Toggle label="Remember the names" hint="In this browser only." checked={keep} onChange={setKeep} />
        </ToolPanel>
        {history.length ? (
          <ToolPanel
            title="Results"
            footer={
              <>
                <CopyButton value={[...history].reverse().join('\n')} label="Copy" />
                <Button type="button" variant="ghost" size="sm" className="hover:bg-background" onClick={() => setHistory([])}>
                  Clear
                </Button>
              </>
            }
          >
            <ol className="max-h-64 space-y-1 overflow-auto text-sm" translate="no">
              {history.map((h, i) => (
                <li key={history.length - i} className="flex gap-3">
                  <span className="num w-7 shrink-0 text-end text-muted-foreground">{history.length - i}</span>
                  <span className="min-w-0 break-words">{h}</span>
                </li>
              ))}
            </ol>
          </ToolPanel>
        ) : null}
      </div>
    </div>
  )
}
