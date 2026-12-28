import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes, RefObject } from 'react'
import { cn } from '@/lib/utils'

/** The five values of the current theme, read from the tokens in global.css. */
export interface Palette {
  ink: string
  paper: string
  grey: string
  fill: string
  hairline: string
  font: string
  dark: boolean
}

export interface Frame {
  ctx: CanvasRenderingContext2D
  /** Size in CSS pixels. */
  w: number
  h: number
  /** requestAnimationFrame time in ms. */
  now: number
  /** Milliseconds since the last frame, at most 100. */
  dt: number
  pal: Palette
  /** The visitor asks for reduced motion. */
  reduced: boolean
}

export interface StageHandle {
  /** Draw again: the loop runs until `draw` returns something other than true. */
  wake: () => void
  canvas: HTMLCanvasElement | null
}

export interface StageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Paint one frame. Return true while something still moves. */
  draw: (f: Frame) => boolean | void
  handle?: RefObject<StageHandle | null>
  /** Text for screen readers. Omit when the same facts are in the page as text. */
  label?: string
  canvasClassName?: string
  children?: React.ReactNode
}

function readPalette(el: Element): Palette {
  const s = getComputedStyle(document.documentElement)
  const v = (name: string) => s.getPropertyValue(name).trim()
  return { ink: v('--ink'), paper: v('--paper'), grey: v('--grey'), fill: v('--fill'), hairline: v('--hairline'), font: getComputedStyle(el).fontFamily, dark: document.documentElement.classList.contains('dark') }
}

/**
 * A canvas that paints only when it has to. `draw` runs on every frame while it returns true and
 * then stops; a render of the parent, a resize, a theme switch or `wake()` starts it again. It
 * pauses offscreen and in a hidden tab.
 */
export function Stage({ draw, handle, label, className, canvasClassName, children, ...rest }: StageProps) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)
  drawRef.current = draw
  const wakeRef = useRef(() => {})

  useEffect(() => {
    const box = host.current
    const cv = canvas.current
    const ctx = cv?.getContext('2d')
    if (!box || !cv || !ctx) return
    let raf = 0
    let last = 0
    let visible = true
    let w = 0
    let h = 0
    let pal = readPalette(cv)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')

    const frame = (now: number) => {
      raf = 0
      if (w === 0 || h === 0) return
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      const pw = Math.round(w * dpr)
      const ph = Math.round(h * dpr)
      if (cv.width !== pw || cv.height !== ph) {
        cv.width = pw
        cv.height = ph
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = 1
      const dt = last ? Math.min(100, now - last) : 16
      last = now
      if (drawRef.current({ ctx, w, h, now, dt, pal, reduced: mq.matches })) wake()
      else last = 0
    }
    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
    }
    wakeRef.current = wake
    if (handle) handle.current = { wake, canvas: cv }

    const ro = new ResizeObserver(([entry]) => {
      w = entry.contentRect.width
      h = entry.contentRect.height
      wake()
    })
    ro.observe(box)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
      else stop()
    })
    io.observe(box)
    const theme = new MutationObserver(() => {
      pal = readPalette(cv)
      wake()
    })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    const onVisibility = () => (document.hidden ? stop() : wake())
    document.addEventListener('visibilitychange', onVisibility)
    mq.addEventListener('change', wake)
    document.fonts?.ready.then(wake).catch(() => {})
    return () => {
      stop()
      visible = false
      ro.disconnect()
      io.disconnect()
      theme.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      mq.removeEventListener('change', wake)
      wakeRef.current = () => {}
      if (handle) handle.current = null
    }
  }, [handle])

  // A render of the parent can change what `draw` paints.
  useEffect(() => wakeRef.current())

  return (
    <div ref={host} className={cn('relative w-full overflow-hidden', className)} {...rest}>
      <canvas
        ref={canvas}
        className={cn('absolute inset-0 size-full', canvasClassName)}
        {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      />
      {children}
    </div>
  )
}

/** One pixel of the site's grid: 8 px of ink and a 3 px gap. */
export const PITCH = 11

/** Paint a square pixel that grows from its center; `level` runs from 0 to 1. */
export function pixel(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, level: number): void {
  if (level <= 0.01) return
  const s = size * Math.min(1, level)
  const o = (size - s) / 2
  ctx.fillRect(x + o, y + o, s, s)
}

/** Move `from` toward `to`; the same speed at every frame rate. `ms` is the time constant. */
export function approach(from: number, to: number, dt: number, ms: number): number {
  const next = to + (from - to) * Math.exp(-dt / ms)
  return Math.abs(next - to) < 0.004 ? to : next
}

/**
 * A field of pixels that fills with ink from the start edge, column by column, to a share of 0 to 1.
 * The newest column fills pixel by pixel, so slow progress also moves.
 */
export function PixelField({ value, rows = 3, className, style }: { value: () => number; rows?: number; className?: string; style?: CSSProperties }) {
  const levels = useRef<Float32Array>(new Float32Array(0))
  const read = useRef(value)
  read.current = value
  const draw = useCallback(
    ({ ctx, w, dt, pal, reduced }: Frame) => {
      const cols = Math.max(4, Math.floor((w + 3) / PITCH))
      const size = (w - (cols - 1) * 3) / cols
      const n = cols * rows
      if (levels.current.length !== n) levels.current = new Float32Array(n)
      const share = Math.min(1, Math.max(0, read.current()))
      const lit = Math.round(share * n)
      let moving = share > 0 && share < 1
      for (let i = 0; i < n; i++) {
        const c = Math.floor(i / rows)
        const r = rows - 1 - (i % rows)
        const to = i < lit ? 1 : 0
        const v = reduced ? to : approach(levels.current[i], to, dt, 60)
        levels.current[i] = v
        if (v !== to) moving = true
        const x = c * (size + 3)
        const y = r * (size + 3)
        ctx.fillStyle = pal.hairline
        ctx.globalAlpha = 0.35
        ctx.fillRect(x, y, size, size)
        ctx.globalAlpha = 1
        ctx.fillStyle = pal.ink
        pixel(ctx, x, y, size, v)
      }
      return moving
    },
    [rows],
  )
  return <Stage draw={draw} className={className} style={{ height: rows * PITCH, ...style }} />
}

/** Fullscreen for one element, with a fixed overlay where the browser has no fullscreen (iPhone). */
export function useFullscreen<T extends HTMLElement>(onExit?: () => void) {
  const ref = useRef<T>(null)
  const [open, setOpen] = useState(false)
  const exitRef = useRef(onExit)
  exitRef.current = onExit
  const enter = useCallback(() => {
    setOpen(true)
    ref.current?.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})
  }, [])
  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    setOpen(false)
    exitRef.current?.()
  }, [])
  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement) return
      setOpen((was) => {
        if (was) exitRef.current?.()
        return false
      })
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  useEffect(() => {
    if (!open) return
    const before = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = before
    }
  }, [open])
  return { ref, open, enter, exit }
}
