import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Eye, EyeOff, Gift, Plus, X } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { countOf } from '@/lib/i18n/count'
import { cn } from '@/lib/utils'
import type { Frame } from '../device/stage'
import { PITCH, Stage, approach } from '../device/stage'
import { Pick, Say } from '../device/ui'
import { randomBelow } from '../generators/randomlib'
import type { Draw, Ticket } from './santa'
import { decodeTicket, drawSanta, encodeTicket } from './santa'

interface Rule {
  id: number
  a: string
  b: string
  /** Neither may draw the other. */
  both: boolean
}
const PREFIX = '#draw='

/** A name under a cover of pixels that opens from the middle. */
function Cover({ open, children }: { open: boolean; children: React.ReactNode }) {
  const level = useRef(0)
  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const to = open ? 1 : 0
      level.current = reduced ? to : approach(level.current, to, dt, 150)
      const cols = Math.ceil(w / PITCH)
      const rows = Math.ceil(h / PITCH)
      const far = Math.hypot(cols / 2, rows / 2)
      ctx.fillStyle = pal.ink
      for (let c = 0; c < cols; c++)
        for (let r = 0; r < rows; r++) {
          const d = Math.hypot(c + 0.5 - cols / 2, r + 0.5 - rows / 2) / far
          const v = 1 - Math.min(1, Math.max(0, level.current * 1.6 - d * 0.6))
          if (v <= 0.01) continue
          // Closed pixels touch each other, so nothing shows between them.
          const s = PITCH * v + (v > 0.98 ? 1 : 0)
          ctx.fillRect(c * PITCH + (PITCH - s) / 2, r * PITCH + (PITCH - s) / 2, s, s)
        }
      return level.current !== to
    },
    [open],
  )
  return (
    <span className="relative block min-h-16 overflow-hidden rounded-md bg-background">
      <span className="grid min-h-16 place-items-center px-4 py-3 text-center">{open ? children : null}</span>
      <Stage draw={draw} className="pointer-events-none absolute inset-0 size-full" style={{ position: 'absolute' }} />
    </span>
  )
}

function TicketView({ ticket, onNew }: { ticket: Ticket; onNew: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <ToolPanel>
      <div className="mx-auto max-w-md space-y-5 py-4 text-center">
        <Gift className="mx-auto size-9" strokeWidth={1.5} aria-hidden="true" />
        <p className="text-[1.25rem] font-[680]">
          Hello <span translate="no">{ticket.giver}</span>, your Secret Santa draw is ready.
        </p>
        <Cover open={open}>
          <span className="text-[1.75rem] leading-tight font-[760] break-words" translate="no" data-taker>
            {ticket.taker}
          </span>
        </Cover>
        <Button type="button" size="lg" onClick={() => setOpen(!open)}>
          {open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {open ? 'Hide the name' : 'Show who gets my gift'}
        </Button>
        {open && ticket.note ? (
          <p className="text-[0.9375rem] whitespace-pre-line text-muted-foreground" translate="no">
            {ticket.note}
          </p>
        ) : null}
        <Say>{open ? `You give a gift to ${ticket.taker}` : ''}</Say>
        <p>
          <button type="button" className="link text-sm" onClick={onNew}>
            Make your own draw
          </button>
        </p>
      </div>
    </ToolPanel>
  )
}

export default function SecretSanta() {
  const [text, setText] = useState('')
  const [rules, setRules] = useState<Rule[]>([])
  const [note, setNote] = useState('')
  const [result, setResult] = useState<{ names: string[]; draw: Draw; codes: string[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [shown, setShown] = useState<number | null>(null)
  const [done, setDone] = useState<ReadonlySet<number>>(new Set())
  const [ticket, setTicket] = useState<Ticket | null | 'broken'>(null)
  const nextId = useRef(1)
  const results = useRef<HTMLDivElement>(null)
  const uid = useId()

  useEffect(() => {
    const read = () => {
      const h = window.location.hash
      setTicket(h.startsWith(PREFIX) ? (decodeTicket(h.slice(PREFIX.length)) ?? 'broken') : null)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const names = useMemo(() => [...new Set(text.split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean))], [text])
  const doubles = text.split(/[\n,;]+/).filter((n) => n.trim()).length - names.length
  const live = rules.filter((r) => names.includes(r.a) && names.includes(r.b) && r.a !== r.b)

  const run = () => {
    const blocked = new Set(live.flatMap((r) => [`${names.indexOf(r.a)}>${names.indexOf(r.b)}`, ...(r.both ? [`${names.indexOf(r.b)}>${names.indexOf(r.a)}`] : [])]))
    const draw = drawSanta(names.length, (g, t) => !blocked.has(`${g}>${t}`), randomBelow)
    setShown(null)
    setDone(new Set())
    if (!draw) {
      setResult(null)
      setError('No draw can follow all of these rules. Remove a rule or add a person.')
      return
    }
    setError(null)
    const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n))
    setResult({ names, draw, codes: draw.to.map((t, g) => encodeTicket({ giver: names[g], taker: names[t], note: note.trim() }, rnd)) })
    window.setTimeout(() => results.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60)
  }

  if (ticket !== null) {
    const leave = () => {
      window.history.replaceState(null, '', window.location.pathname)
      setTicket(null)
    }
    if (ticket === 'broken') {
      return (
        <ToolPanel>
          <p className="text-[1.0625rem] font-[640]">This link is not complete.</p>
          <p className="text-sm text-muted-foreground">Some apps cut long links. Ask the person who made the draw to send it again.</p>
          <Button type="button" variant="outline" onClick={leave}>
            Make your own draw
          </Button>
        </ToolPanel>
      )
    }
    return <TicketView ticket={ticket} onNew={leave} />
  }

  const change = (id: number, c: Partial<Rule>) => {
    setRules(rules.map((r) => (r.id === id ? { ...r, ...c } : r)))
    setResult(null)
  }
  const options = names.map((n) => ({ value: n, label: n }))
  const base = typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}`

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-names`}>Who takes part? One name per line</Label>
          <Textarea
            id={`${uid}-names`}
            rows={7}
            value={text}
            spellCheck={false}
            placeholder={'Ana\nBen\nChloe\nDavid'}
            onChange={(e) => {
              setText(e.target.value)
              setResult(null)
              setError(null)
            }}
          />
          <p className="text-sm text-muted-foreground" role="status">
            {doubles > 0 ? 'A name is there twice and counts once. Add an initial to tell two people apart.' : countOf(names.length, 'person', 'people')}
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium">Who must not draw whom? (optional)</p>
          {rules.map((r) => (
            <div key={r.id} className="grid grid-cols-[1fr_auto] items-end gap-2 sm:grid-cols-[1fr_1.1fr_1fr_auto]" data-rule>
              <Pick label="Person" value={r.a} options={options} onChange={(a) => change(r.id, { a })} className="col-span-2 sm:col-span-1" />
              <Pick
                label="Rule"
                value={r.both ? 'both' : 'one'}
                options={[
                  { value: 'both', label: 'do not draw each other' },
                  { value: 'one', label: 'must not draw' },
                ]}
                onChange={(v) => change(r.id, { both: v === 'both' })}
                className="col-span-2 sm:col-span-1"
              />
              <Pick label="Other person" value={r.b} options={options} onChange={(b) => change(r.id, { b })} />
              <Button type="button" variant="ghost" size="icon" className="hover:bg-background" aria-label="Remove this rule" onClick={() => (setRules(rules.filter((x) => x.id !== r.id)), setResult(null))}>
                <X aria-hidden="true" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={names.length < 3} onClick={() => (setRules([...rules, { id: nextId.current++, a: names[0], b: names[1], both: true }]), setResult(null))}>
            <Plus aria-hidden="true" />
            Add a rule
          </Button>
          {names.length < 3 ? <p className="text-sm text-muted-foreground">Rules need at least 3 people.</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-note`}>Message for everyone (optional)</Label>
          <Input id={`${uid}-note`} value={note} maxLength={200} placeholder="Budget $20, exchange on December 20" onChange={(e) => (setNote(e.target.value), setResult(null))} />
        </div>

        <Button type="button" size="lg" onClick={run} disabled={names.length < 3}>
          <Gift aria-hidden="true" />
          {result ? 'Draw again' : 'Draw the names'}
        </Button>
        {error ? (
          <p className="text-[0.9375rem] font-[600]" role="alert">
            {error}
          </p>
        ) : null}
      </ToolPanel>

      {result ? (
        <div ref={results} className="reveal scroll-mt-20">
          <ToolPanel title="The draw is done" description="Send each person their own link, or pass this device around: each person opens only their own name.">
            <ul className="grid gap-3 sm:grid-cols-2">
              {result.names.map((n, i) => {
                const open = shown === i
                return (
                  <li key={n} className="space-y-3 rounded-lg bg-background p-4" data-person={n}>
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-[660]" translate="no">
                        {n}
                      </span>
                      <span className={cn('shrink-0 text-[0.8125rem] text-muted-foreground', !done.has(i) && 'invisible')}>Opened</span>
                    </p>
                    {open ? (
                      <Cover open>
                        <span className="text-[1.25rem] font-[720] break-words" translate="no">
                          {result.names[result.draw.to[i]]}
                        </span>
                      </Cover>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <CopyButton value={`${base}${PREFIX}${result.codes[i]}`} label="Copy link" />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShown(open ? null : i)
                          if (!open) setDone(new Set(done).add(i))
                        }}
                      >
                        {open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                        {open ? 'Hide' : 'Show'}
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="text-sm text-pretty text-muted-foreground">The name is inside the link in a mixed-up form, not encrypted. Do not open the links of other people. The draw is not saved, so copy all links before you close the page.</p>
          </ToolPanel>
        </div>
      ) : null}
    </div>
  )
}
