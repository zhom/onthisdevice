import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Moon, Plus, Sun, X } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { formatOffset, getZonedParts, localTimeZone } from '../datetime/tz'
import type { Frame } from '../device/stage'
import { PITCH, Stage } from '../device/stage'
import { Toggle } from '../device/ui'
import type { City } from './cities'
import { CITIES, CITY_BY_ID, findCities, sunAltitude } from './cities'
import { DAY, MINUTE } from './time'

const KEY = 'otd:world-clock'
const DEFAULTS = ['new-york', 'london', 'dubai', 'tokyo']

/** 24 hours as pixels: night is dark, day is light, twilight between them, in both themes. The line is the shown time. */
function Band({ city, from, at, onPick }: { city: City; from: number; at: number; onPick: (ms: number) => void }) {
  const drag = useRef(false)
  const draw = useCallback(
    ({ ctx, w, pal }: Frame) => {
      const cols = Math.min(96, Math.max(24, Math.floor((w + 3) / PITCH)))
      const step = w / cols
      const size = step * 0.74
      for (let c = 0; c < cols; c++) {
        const alt = sunAltitude(from + ((c + 0.5) / cols) * DAY, city.lat, city.lon)
        const level = alt > 0 ? 0 : alt < -12 ? 1 : 0.35 + (-alt / 12) * 0.5
        for (let r = 0; r < 2; r++) {
          ctx.fillStyle = pal.dark ? pal.ink : pal.paper
          ctx.fillRect(c * step, r * step, size, size)
          ctx.fillStyle = pal.dark ? pal.paper : pal.ink
          const s = size * level
          ctx.fillRect(c * step + (size - s) / 2, r * step + (size - s) / 2, s, s)
        }
      }
      const x = ((at - from) / DAY) * w
      ctx.fillStyle = pal.fill
      ctx.fillRect(x - 3.5, 0, 7, step * 2)
      ctx.fillStyle = pal.ink
      ctx.fillRect(x - 1.5, 0, 3, step * 2)
    },
    [city, from, at],
  )
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    onPick(from + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * DAY)
  }
  return (
    <Stage
      draw={draw}
      dir="ltr"
      className="h-6 cursor-ew-resize touch-pan-y"
      onPointerDown={(e) => {
        drag.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        pick(e)
      }}
      onPointerMove={(e) => drag.current && pick(e)}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
    />
  )
}

export default function WorldClock() {
  const [ids, setIds] = useState<string[]>(DEFAULTS)
  const [h24, setH24] = useState(true)
  const [now, setNow] = useState(0)
  /** A chosen moment, or null for the running clock. */
  const [picked, setPicked] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listId = useId()

  useEffect(() => {
    setH24(!/[ap]\.?\s?m/i.test(new Date(0).toLocaleTimeString([], { hour: 'numeric' })))
    try {
      const old = JSON.parse(localStorage.getItem(KEY) ?? 'null') as unknown
      if (Array.isArray(old)) setIds(old.filter((x): x is string => typeof x === 'string' && CITY_BY_ID.has(x)))
      else {
        const here = CITIES.find((c) => c.zone === localTimeZone())
        if (here) setIds((d) => [here.id, ...d.filter((x) => x !== here.id)])
      }
    } catch {
      /* storage is off */
    }
    const tick = () => setNow(Date.now())
    tick()
    // Tick on the second, so all clocks change together.
    let timer = 0
    const loop = () => {
      timer = window.setTimeout(
        () => {
          tick()
          loop()
        },
        1000 - (Date.now() % 1000) + 5,
      )
    }
    loop()
    return () => window.clearTimeout(timer)
  }, [])

  const save = (next: string[]) => {
    setIds(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* storage is off */
    }
  }

  const at = picked ?? now
  const cities = useMemo(() => ids.map((id) => CITY_BY_ID.get(id)).filter((c): c is City => c !== undefined), [ids])
  // The band runs from midnight to midnight in the first city, for every city.
  const home = cities[0]
  const homeDay = useMemo(() => {
    if (!home || !now) return 0
    const p = getZonedParts(new Date(at), home.zone)
    return Math.floor(at / 1000) * 1000 - (p.hour * 3600 + p.minute * 60 + p.second) * 1000
  }, [home, at, now])

  const matches = useMemo(() => findCities(query).filter((c) => !ids.includes(c.id)), [query, ids])
  const add = (c: City) => {
    save([...ids, c.id])
    setQuery('')
    setActive(0)
  }

  const time = (c: City, seconds = false) =>
    new Date(at).toLocaleTimeString(h24 ? 'en-GB' : 'en-US', { timeZone: c.zone, hour: h24 ? '2-digit' : 'numeric', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}), hour12: !h24 })
  const date = (c: City) => new Date(at).toLocaleDateString(undefined, { timeZone: c.zone, weekday: 'short', month: 'short', day: 'numeric' })
  const pick = (ms: number) => setPicked(Math.round(ms / (15 * MINUTE)) * 15 * MINUTE)

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-wrap items-end gap-4">
          <div className="relative min-w-0 flex-1 basis-60 space-y-1.5">
            <Label htmlFor="city">Add a city</Label>
            <Input
              id="city"
              value={query}
              placeholder="City or country"
              autoComplete="off"
              role="combobox"
              aria-expanded={matches.length > 0}
              aria-controls={listId}
              aria-activedescendant={matches[active] ? `${listId}-${matches[active].id}` : undefined}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  setActive((a) => (matches.length ? (a + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length : 0))
                } else if (e.key === 'Enter' && matches[active]) {
                  e.preventDefault()
                  add(matches[active])
                } else if (e.key === 'Escape') setQuery('')
              }}
            />
            {matches.length ? (
              <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg bg-popover p-1 shadow-pop">
                {matches.map((c, i) => (
                  <li
                    key={c.id}
                    id={`${listId}-${c.id}`}
                    role="option"
                    aria-selected={i === active}
                    className={cn('flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm', i === active && 'bg-muted dark:bg-background')}
                    onPointerMove={() => setActive(i)}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      add(c)
                    }}
                  >
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {c.name} <span className="text-muted-foreground">{c.country}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : query.trim() ? (
              <p className="text-sm text-muted-foreground">No city found. Try a larger city in the same time zone.</p>
            ) : null}
          </div>
          <Toggle label="24-hour clock" checked={h24} onChange={setH24} className="h-10 items-center" />
        </div>
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-pretty text-muted-foreground" role="status">
            {picked === null ? 'Drag along a band to compare another time of the day.' : 'You see a chosen time. All cities show the same moment.'}
          </p>
          {picked !== null ? (
            <Button type="button" size="sm" onClick={() => setPicked(null)}>
              Back to now
            </Button>
          ) : null}
        </div>
      </ToolPanel>

      {now ? (
        <ToolPanel
          footer={
            cities.length ? <CopyButton value={cities.map((c) => `${c.name}: ${time(c)}, ${date(c)}`).join('\n')} label="Copy times" /> : null
          }
        >
          {cities.length === 0 ? <p className="text-sm text-muted-foreground">Add a city to see its time.</p> : null}
          <ul className="space-y-7">
            {cities.map((c, i) => {
              const day = sunAltitude(at, c.lat, c.lon) > -0.83
              return (
                <li key={c.id} className="space-y-2" data-city={c.id}>
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[1.0625rem] font-[680]">
                        <span className="truncate" translate="no">
                          {c.name}
                        </span>
                        {day ? <Sun className="size-4 shrink-0" aria-label="Day" /> : <Moon className="size-4 shrink-0" aria-label="Night" />}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        <span translate="no" className="inline-flex flex-wrap gap-x-2">
                          <span className="whitespace-nowrap">{date(c)}</span>
                          <span className="whitespace-nowrap">{formatOffset(new Date(at), c.zone)}</span>
                        </span>
                      </p>
                    </div>
                    <p className="num text-[1.75rem] leading-none font-[720] whitespace-nowrap sm:text-[2.25rem]" translate="no">
                      {time(c, picked === null).replace(/\s?([AP]M)$/, '')}
                      {h24 ? null : <span className="ms-1 text-base">{/AM$/.test(time(c)) ? 'AM' : 'PM'}</span>}
                    </p>
                    <Button type="button" variant="ghost" size="icon" className="-me-2 hover:bg-background" aria-label={`Remove ${c.name}`} onClick={() => save(ids.filter((x) => x !== c.id))}>
                      <X aria-hidden="true" />
                    </Button>
                  </div>
                  <Band city={c} from={homeDay} at={at} onPick={pick} />
                  {i === 0 ? (
                    <div className="num flex justify-between text-[0.75rem] text-muted-foreground" dir="ltr" aria-hidden="true">
                      <span>0:00</span>
                      <span>6:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>24:00</span>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
          {cities.length ? <p className="text-[0.8125rem] text-pretty text-muted-foreground">Black squares are night, white squares are day, and a black square inside a white one is twilight. Every band covers the same 24 hours: the day of the first city.</p> : null}
          {picked !== null && cities.length ? (
            <label className="block text-sm">
              <span className="sr-only">Time of the day in the first city</span>
              <input type="range" className="w-full" min={0} max={95} value={Math.round((at - homeDay) / (15 * MINUTE))} onChange={(e) => pick(homeDay + Number(e.target.value) * 15 * MINUTE)} aria-valuetext={time(cities[0])} />
            </label>
          ) : null}
        </ToolPanel>
      ) : null}
    </div>
  )
}
