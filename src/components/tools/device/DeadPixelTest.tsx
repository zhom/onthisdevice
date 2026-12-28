import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Maximize } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useFullscreen } from './stage'
import { Kbd } from './ui'

/** Test colors are data: a dead subpixel shows only on the primary that it belongs to. */
const SCREENS = [
  { id: 'black', label: 'Black', css: '#000000', dark: true, hint: 'Shows stuck pixels and light that leaks from the edges.' },
  { id: 'white', label: 'White', css: '#ffffff', dark: false, hint: 'Shows dead pixels, dust and yellow areas.' },
  { id: 'red', label: 'Red', css: '#ff0000', dark: true, hint: 'A black dot is a dead red subpixel.' },
  { id: 'green', label: 'Green', css: '#00ff00', dark: false, hint: 'A black dot is a dead green subpixel.' },
  { id: 'blue', label: 'Blue', css: '#0000ff', dark: true, hint: 'A black dot is a dead blue subpixel.' },
  { id: 'cyan', label: 'Cyan', css: '#00ffff', dark: false, hint: 'Red is off: a red dot is a stuck red subpixel.' },
  { id: 'magenta', label: 'Magenta', css: '#ff00ff', dark: false, hint: 'Green is off: a green dot is a stuck green subpixel.' },
  { id: 'yellow', label: 'Yellow', css: '#ffff00', dark: false, hint: 'Blue is off: a blue dot is a stuck blue subpixel.' },
  { id: 'gray', label: 'Gray', css: '#808080', dark: true, hint: 'Shows stains, bands and burn-in.' },
  { id: 'dark-gray', label: 'Dark gray', css: '#1a1a1a', dark: true, hint: 'Shows uneven backlight and dirty OLED areas.' },
] as const

const HINT_MS = 2600

export default function DeadPixelTest() {
  const [index, setIndex] = useState(0)
  const [hint, setHint] = useState(true)
  const { ref, open, enter, exit } = useFullscreen<HTMLDivElement>()
  const timer = useRef(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const screen = SCREENS[index]

  const showHint = useCallback(() => {
    setHint(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHint(false), HINT_MS)
  }, [])

  const step = useCallback(
    (by: number) => {
      setIndex((i) => (i + by + SCREENS.length) % SCREENS.length)
      showHint()
    },
    [showHint],
  )

  const begin = (i: number) => {
    setIndex(i)
    enter()
    showHint()
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      const k = e.key
      if (k === 'Escape') exit()
      else if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'Enter') step(1)
      else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'Backspace') step(-1)
      else if (/^[0-9]$/.test(k)) {
        setIndex(k === '0' ? 9 : Number(k) - 1)
        showHint()
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [open, exit, step, showHint, ref])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onUp = (e: PointerEvent) => {
    const s = start.current
    start.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dy) > 80 && Math.abs(dy) > Math.abs(dx) * 1.5) exit()
    else if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1)
    else step(1)
  }

  return (
    <div className="space-y-4">
      <ToolPanel
        title="Pick a color to fill the screen"
        footer={
          <Button type="button" onClick={() => begin(0)}>
            <Maximize aria-hidden="true" />
            Start with black
          </Button>
        }
      >
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {SCREENS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => begin(i)}
              className="group min-w-0 cursor-pointer rounded-md text-start outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <span className="block aspect-[4/3] w-full rounded-md inset-ring-1 inset-ring-input transition-[scale] duration-200 ease-(--ease-out) group-hover:scale-[1.04] group-active:scale-[0.97]" style={{ background: s.css }} />
              <span className="mt-1.5 block truncate text-[0.8125rem] text-muted-foreground group-hover:text-foreground">{s.label}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Next color: <Kbd>→</Kbd>, <Kbd>Space</Kbd>, a click or a swipe to the left. Back: <Kbd>←</Kbd> or a swipe to the right. Leave: <Kbd>Esc</Kbd> or a swipe down.
        </p>
      </ToolPanel>

      <div
        ref={ref}
        role="dialog"
        aria-label="Dead pixel test"
        aria-hidden={!open}
        tabIndex={-1}
        data-screen={screen.id}
        className={cn('fixed inset-0 z-[100] touch-none outline-none select-none', open ? 'block' : 'hidden', !hint && 'cursor-none')}
        style={{ background: screen.css, color: screen.dark ? '#ffffff' : '#000000' }}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={onUp}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) showHint()
        }}
      >
        <div className={cn('absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-opacity', hint ? 'opacity-100 duration-150' : 'opacity-0 duration-500')}>
          <div role="status">
            <p className="text-lg font-[680]">{screen.label}</p>
            <p className="max-w-sm text-sm">{screen.hint}</p>
          </div>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            className="cursor-pointer rounded-md px-3 py-2 text-sm font-[600] inset-ring-1 inset-ring-current"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={exit}
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  )
}
