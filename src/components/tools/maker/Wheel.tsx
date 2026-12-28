import { useCallback, useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { glide, newAudioContext } from '../device/audio'
import type { Frame, Palette, StageHandle } from '../device/stage'
import { Stage } from '../device/stage'
import { randomBelow, randomFloat } from '../generators/randomlib'
import { sliceAt, spinEase, stopAt } from './wheel-math'

export interface WheelHandle {
  spin: () => void
  spinning: () => boolean
}

const SPIN_MS = 5200
const TAU = Math.PI * 2

/** The wheel without its turn, painted once per list, size and theme. */
function paintWheel(names: readonly string[], r: number, dpr: number, pal: Palette): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  const size = Math.ceil(r * 2 * dpr)
  cv.width = size
  cv.height = size
  const c = cv.getContext('2d')!
  c.scale(dpr, dpr)
  c.translate(r, r)
  const n = names.length
  const step = TAU / n
  for (let i = 0; i < n; i++) {
    // Neighbors never share a paint, also across the end of the list.
    const paint = n > 1 && n % 2 === 1 && i === n - 1 ? 2 : i % 2
    const a = i * step - Math.PI / 2
    c.beginPath()
    if (n > 1) c.moveTo(0, 0)
    c.arc(0, 0, r - 1, a, a + step)
    c.closePath()
    c.fillStyle = paint === 0 ? pal.ink : paint === 1 ? pal.paper : pal.grey
    c.fill()
    const text = names[i]
    const inner = r * 0.2
    const room = r * 0.88 - inner
    // The letters may be as tall as the slice is wide at two thirds of the radius.
    const tall = n < 3 ? r * 0.16 : Math.min(r * 0.13, 2 * r * 0.6 * Math.sin(step / 2) * 0.72)
    if (tall < 5) continue
    c.save()
    c.rotate(a + step / 2)
    c.fillStyle = paint === 1 ? pal.ink : pal.paper
    c.textAlign = 'right'
    c.textBaseline = 'middle'
    let px = Math.min(30, tall)
    c.font = `650 ${px}px ${pal.font}`
    let w = c.measureText(text).width
    if (w > room) {
      px = Math.max(Math.min(px, 9), (px * room) / w)
      c.font = `650 ${px}px ${pal.font}`
      w = c.measureText(text).width
    }
    let shown = text
    if (w > room) {
      const chars = [...text]
      while (chars.length > 1 && c.measureText(`${chars.join('')}…`).width > room) chars.pop()
      shown = `${chars.join('')}…`
    }
    c.fillText(shown, r * 0.88, 0)
    c.restore()
  }
  return cv
}

export function Wheel({ names, onStart, onStop, sound, handle, className }: { names: readonly string[]; onStart?: () => void; onStop: (index: number) => void; sound: boolean; handle: RefObject<WheelHandle | null>; className?: string }) {
  const turn = useRef(0)
  const spin = useRef<{ from: number; to: number; start: number; winner: number } | null>(null)
  const flap = useRef(0)
  const last = useRef(0)
  /** The slice that won, for the highlight, and how far the highlight has come. */
  const won = useRef<{ index: number; level: number } | null>(null)
  const cache = useRef<{ key: string; cv: HTMLCanvasElement } | null>(null)
  const stage = useRef<StageHandle | null>(null)
  const audio = useRef<{ ctx: AudioContext; out: GainNode; at: number } | null>(null)
  const props = useRef({ names, onStop, sound })
  props.current = { names, onStop, sound }

  const tick = useCallback((loud: number) => {
    const a = audio.current
    if (!a || !props.current.sound) return
    const t = a.ctx.currentTime
    if (t - a.at < 0.028) return
    a.at = t
    const osc = a.ctx.createOscillator()
    const g = a.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1700, t)
    osc.frequency.exponentialRampToValueAtTime(500, t + 0.02)
    g.gain.setValueAtTime(loud, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035)
    osc.connect(g).connect(a.out)
    osc.start(t)
    osc.stop(t + 0.04)
  }, [])

  const go = useCallback(() => {
    const list = props.current.names
    if (spin.current || list.length < 1) return
    if (props.current.sound) {
      try {
        if (!audio.current) {
          const ctx = newAudioContext()
          const out = ctx.createGain()
          out.gain.value = 0
          out.connect(ctx.destination)
          audio.current = { ctx, out, at: 0 }
        }
        void audio.current.ctx.resume()
        glide(audio.current.out.gain, 0.22, audio.current.ctx, 0.01)
      } catch {
        /* the wheel also turns without sound */
      }
    }
    // The winner comes from the random generator for keys. The turn is made to fit it.
    const winner = randomBelow(list.length)
    won.current = null
    spin.current = { from: turn.current, to: stopAt(turn.current, winner, list.length, 5 + randomBelow(3), randomFloat()), start: 0, winner }
    onStart?.()
    stage.current?.wake()
  }, [onStart])

  useEffect(() => {
    handle.current = { spin: go, spinning: () => spin.current !== null }
    return () => {
      handle.current = null
    }
  }, [handle, go])
  useEffect(
    () => () => {
      void audio.current?.ctx.close()
      audio.current = null
    },
    [],
  )
  // A changed list has no winner to show.
  const key = names.join('\n')
  useEffect(() => {
    won.current = null
    stage.current?.wake()
  }, [key])

  // The wheel must also stop in a tab that went to the back while it turned.
  useEffect(() => {
    const finish = () => {
      const s = spin.current
      if (document.hidden && s) {
        turn.current = s.to % 1
        spin.current = null
        won.current = { index: s.winner, level: 1 }
        props.current.onStop(s.winner)
      }
    }
    document.addEventListener('visibilitychange', finish)
    return () => document.removeEventListener('visibilitychange', finish)
  }, [])

  const draw = useCallback(
    ({ ctx, w, h, now, dt, pal, reduced }: Frame) => {
      const n = names.length
      const r = Math.min(w, h - 22) / 2 - 2
      const cx = w / 2
      const cy = h - r - 3
      const s = spin.current
      let moving = false
      if (s) {
        s.start ||= now
        const t = reduced ? 1 : (now - s.start) / SPIN_MS
        const before = turn.current
        turn.current = s.from + (s.to - s.from) * spinEase(t)
        moving = true
        const slice = sliceAt(turn.current, n)
        if (slice !== last.current) {
          const speed = (turn.current - before) / Math.max(1, dt)
          flap.current = Math.min(1, 0.35 + speed * 260)
          tick(0.35 + Math.min(0.65, speed * 220))
          last.current = slice
        }
        if (t >= 1) {
          turn.current = s.to % 1
          spin.current = null
          won.current = { index: s.winner, level: reduced ? 1 : 0 }
          props.current.onStop(s.winner)
        }
      }
      // The pointer bends when an edge passes and springs back.
      flap.current = flap.current < 0.01 ? 0 : flap.current * Math.exp(-dt / 55)
      if (flap.current > 0) moving = true

      if (n > 0) {
        const dpr = Math.min(3, window.devicePixelRatio || 1)
        const id = `${r.toFixed(1)}|${dpr}|${pal.ink}|${key}|${pal.font}`
        if (cache.current?.key !== id) cache.current = { key: id, cv: paintWheel(names, r, dpr, pal) }
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(turn.current * TAU)
        ctx.drawImage(cache.current.cv, -r, -r, r * 2, r * 2)
        const m = won.current
        if (m && n > 1) {
          if (m.level < 1) {
            m.level = Math.min(1, m.level + dt / 420)
            moving = true
          }
          // Everything except the winner steps back into the panel.
          const a = (m.index / n) * TAU - Math.PI / 2
          ctx.globalAlpha = 0.82 * (1 - (1 - m.level) ** 3)
          ctx.fillStyle = pal.fill
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, r, a + TAU / n, a + TAU)
          ctx.closePath()
          ctx.fill()
          ctx.globalAlpha = 1
        }
        ctx.restore()
      } else {
        ctx.fillStyle = pal.paper
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = pal.fill
      ctx.beginPath()
      ctx.arc(cx, cy, r * 0.11, 0, TAU)
      ctx.fill()
      ctx.fillStyle = pal.ink
      ctx.fillRect(cx - 5, cy - 5, 10, 10)

      // The pointer, on a hinge above the rim.
      ctx.save()
      ctx.translate(cx, cy - r - 12)
      ctx.rotate(-flap.current * 0.5)
      ctx.beginPath()
      ctx.moveTo(-12, -7)
      ctx.lineTo(12, -7)
      ctx.lineTo(0, 27)
      ctx.closePath()
      ctx.fillStyle = pal.ink
      ctx.lineWidth = 5
      ctx.strokeStyle = pal.fill
      ctx.lineJoin = 'round'
      ctx.stroke()
      ctx.fill()
      ctx.restore()
      return moving
    },
    [names, key, tick],
  )

  return (
    <button type="button" className={`block w-full cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring ${className ?? ''}`} onClick={go} aria-label="Spin the wheel" data-wheel>
      <Stage draw={draw} handle={stage} className="size-full" />
    </button>
  )
}
