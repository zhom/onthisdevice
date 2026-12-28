import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Maximize, Minimize, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ChimeId } from '../device/audio'
import { CHIMES, newAudioContext, playChime } from '../device/audio'
import type { Frame } from '../device/stage'
import { Stage, approach, useFullscreen } from '../device/stage'
import { Dial, Pick } from '../device/ui'
import { GLYPH_H, clockColumns } from './pixelfont'

/* ── time ───────────────────────────────────────────────────── */

/** Calls `onTick` about every `ms` while active, also in a background tab, and when the tab comes back. */
export function useTicker(active: boolean, onTick: () => void, ms = 200): void {
  const ref = useRef(onTick)
  ref.current = onTick
  useEffect(() => {
    if (!active) return
    const run = () => ref.current()
    let worker: Worker | null = null
    let timer = 0
    try {
      worker = new Worker(new URL('./ticker.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = run
      worker.onerror = () => {
        worker?.terminate()
        worker = null
        if (!timer) timer = window.setInterval(run, ms)
      }
      worker.postMessage(ms)
    } catch {
      timer = window.setInterval(run, ms)
    }
    document.addEventListener('visibilitychange', run)
    window.addEventListener('pageshow', run)
    run()
    return () => {
      worker?.terminate()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', run)
      window.removeEventListener('pageshow', run)
    }
  }, [active, ms])
}

/** Shows `text` as the tab title, and the page title again when `text` is null. */
export function useTabTitle(text: string | null): void {
  const before = useRef<string | null>(null)
  useEffect(() => {
    if (text === null) {
      if (before.current !== null) document.title = before.current
      before.current = null
      return
    }
    before.current ??= document.title
    document.title = text
  }, [text])
  useEffect(
    () => () => {
      if (before.current !== null) document.title = before.current
    },
    [],
  )
}

/** Keeps the screen on while active. False when the browser cannot do it. */
export function useWakeLock(active: boolean): boolean {
  const [ok, setOk] = useState(true)
  useEffect(() => setOk('wakeLock' in navigator), [])
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let gone = false
    const get = () => {
      if (document.hidden || (lock && !lock.released)) return
      navigator.wakeLock.request('screen').then(
        (l) => {
          if (gone) void l.release()
          else lock = l
        },
        () => {},
      )
    }
    get()
    // The browser drops the lock whenever the tab is hidden.
    document.addEventListener('visibilitychange', get)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', get)
      void lock?.release()
    }
  }, [active])
  return ok
}

/* ── sound at a time ────────────────────────────────────────── */

export interface Cue {
  /** One id per event. A cue with the same id and time is scheduled once. */
  id: string
  /** Date.now() time. */
  at: number
  chime: ChimeId | 'tick' | 'go'
  /** Repeats until the cue leaves the list. */
  loop?: boolean
}

interface CueNode {
  gain: GainNode
  src: AudioBufferSourceNode | null
  /** Date.now() minus the audio clock when the sound was scheduled. */
  offset: number
}

/** Cues this far ahead go to the audio clock, so they sound on time in a throttled tab. */
export const CUE_AHEAD = 75_000

/**
 * Sounds at exact times. `sync` takes every cue that is due soon; the audio thread plays them without
 * help from the page. Cues that leave the list are cancelled.
 */
export function useCues() {
  const [chime, setChime] = useState<ChimeId>('bell')
  const [volume, setVolume] = useState(70)
  const ctx = useRef<AudioContext | null>(null)
  const out = useRef<GainNode | null>(null)
  const nodes = useRef(new Map<string, CueNode>())
  const buffers = useRef(new Map<string, Promise<AudioBuffer>>())
  const level = useRef(volume)

  /** Call it in a click handler: browsers start sound only after one. */
  const unlock = useCallback(() => {
    try {
      if (!ctx.current) {
        ctx.current = newAudioContext()
        out.current = ctx.current.createGain()
        out.current.gain.value = (level.current / 100) ** 2
        out.current.connect(ctx.current.destination)
      }
      void ctx.current.resume()
    } catch {
      /* no Web Audio: the page still shows the end */
    }
  }, [])

  const buffer = useCallback((id: Cue['chime'], loop: boolean): Promise<AudioBuffer> => {
    const key = `${id}${loop ? '+' : ''}`
    let b = buffers.current.get(key)
    if (!b) {
      const rate = ctx.current!.sampleRate
      const off = new OfflineAudioContext(1, Math.ceil(rate * (loop ? 2.2 : 2)), rate)
      if (id === 'tick' || id === 'go') {
        const osc = off.createOscillator()
        const g = off.createGain()
        const len = id === 'go' ? 0.5 : 0.12
        osc.frequency.value = id === 'go' ? 1175 : 587
        g.gain.setValueAtTime(0, 0)
        g.gain.linearRampToValueAtTime(0.8, 0.005)
        g.gain.setValueAtTime(0.8, len - 0.04)
        g.gain.linearRampToValueAtTime(0, len)
        osc.connect(g).connect(off.destination)
        osc.start(0)
        osc.stop(len)
      } else playChime(off, off.destination, id, 0)
      b = off.startRendering()
      buffers.current.set(key, b)
    }
    return b
  }, [])

  const drop = (n: CueNode) => {
    const c = ctx.current
    if (!c) return
    n.gain.gain.setTargetAtTime(0, c.currentTime, 0.015)
    try {
      n.src?.stop(c.currentTime + 0.1)
    } catch {
      /* it never started */
    }
  }

  const sync = useCallback(
    (cues: Cue[]) => {
      const c = ctx.current
      if (!c || !out.current) return
      // The audio clock stands still until the context runs. The next tick comes back here.
      if (c.state !== 'running') {
        void c.resume().catch(() => {})
        return
      }
      const now = Date.now()
      // A new context starts slowly, and a sleep stops the audio clock but not the wall clock. A sound
      // that would come at the wrong moment is scheduled again.
      const offset = now - c.currentTime * 1000
      for (const [key, n] of nodes.current) {
        if (!n.src || Number(key.split('@')[1]) <= now || Math.abs(offset - n.offset) < 60) continue
        drop(n)
        nodes.current.delete(key)
      }
      const want = new Set<string>()
      for (const cue of cues) {
        if (cue.at > now + CUE_AHEAD) continue
        const key = `${cue.id}@${cue.at}@${cue.chime}`
        want.add(key)
        if (nodes.current.has(key)) continue
        // A short sound that is over a second late says nothing any more. An alarm still rings.
        if (!cue.loop && now - cue.at > 1000) continue
        const gain = c.createGain()
        gain.connect(out.current)
        const node: CueNode = { gain, src: null, offset: 0 }
        nodes.current.set(key, node)
        void buffer(cue.chime, cue.loop ?? false).then((b) => {
          if (nodes.current.get(key) !== node || c.state === 'closed') return
          const src = c.createBufferSource()
          src.buffer = b
          src.loop = cue.loop ?? false
          src.connect(gain)
          src.start(Math.max(c.currentTime, c.currentTime + (cue.at - Date.now()) / 1000))
          node.src = src
          node.offset = Date.now() - c.currentTime * 1000
        })
      }
      for (const [key, n] of nodes.current)
        if (!want.has(key)) {
          nodes.current.delete(key)
          // Let a short sound that already plays run out.
          const at = Number(key.split('@')[1])
          if (n.src?.loop || at > now) drop(n)
        }
    },
    [buffer],
  )

  const preview = useCallback(
    (id: ChimeId) => {
      unlock()
      if (ctx.current && out.current) playChime(ctx.current, out.current, id, ctx.current.currentTime + 0.03)
    },
    [unlock],
  )

  useEffect(() => {
    level.current = volume
    if (out.current && ctx.current) out.current.gain.setTargetAtTime((volume / 100) ** 2, ctx.current.currentTime, 0.02)
  }, [volume])

  useEffect(
    () => () => {
      nodes.current.clear()
      void ctx.current?.close()
      ctx.current = null
    },
    [],
  )

  return { chime, setChime, volume, setVolume, unlock, sync, preview }
}

export type Cues = ReturnType<typeof useCues>

export function SoundPicker({ cues, className }: { cues: Cues; className?: string }) {
  return (
    <div className={cn('grid gap-5 sm:grid-cols-2', className)}>
      <div className="flex items-end gap-2">
        <Pick
          label="Sound"
          value={cues.chime}
          options={CHIMES}
          onChange={(c) => {
            cues.setChime(c)
            cues.preview(c)
          }}
          className="flex-1"
        />
        <Button type="button" variant="outline" size="icon" aria-label="Play the sound" onClick={() => cues.preview(cues.chime)}>
          <Volume2 aria-hidden="true" />
        </Button>
      </div>
      <Dial label="Volume" value={cues.volume} min={0} max={100} show={`${cues.volume}%`} onChange={cues.setVolume} />
    </div>
  )
}

/* ── pixel digits ───────────────────────────────────────────── */

/**
 * A clock in square pixels. `read` returns the text for this frame; a digit that changes turns over
 * pixel by pixel. While `running` is false nothing is drawn again.
 */
export function PixelClock({ read, running, className, height = 132, spoken }: { read: () => string; running: boolean; className?: string; height?: number | string; spoken?: string }) {
  const levels = useRef<Float32Array>(new Float32Array(0))
  const readRef = useRef(read)
  readRef.current = read
  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      const cols = clockColumns(readRef.current())
      const n = cols.length * GLYPH_H
      // Digits count from the end, so "9:59" to "10:00" keeps the seconds in place.
      if (levels.current.length !== n) {
        const old = levels.current
        const next = new Float32Array(n)
        for (let i = 1; i <= Math.min(n, old.length); i++) next[n - i] = old[old.length - i]
        levels.current = next
      }
      const pitch = Math.min(w / (cols.length - 0.2), h / (GLYPH_H - 0.2))
      const size = pitch * 0.8
      const ox = (w - cols.length * pitch + pitch * 0.2) / 2
      const oy = (h - GLYPH_H * pitch + pitch * 0.2) / 2
      let moving = false
      cols.forEach((col, c) => {
        for (let r = 0; r < GLYPH_H; r++) {
          const i = c * GLYPH_H + r
          const to = col.on[r] ? 1 : 0
          const v = reduced ? to : approach(levels.current[i], to, dt, 38)
          levels.current[i] = v
          if (v !== to) moving = true
          const x = ox + c * pitch
          const y = oy + r * pitch
          if (col.digit) {
            ctx.fillStyle = pal.paper
            ctx.fillRect(x, y, size, size)
          }
          if (v > 0.01) {
            ctx.fillStyle = pal.ink
            const s = size * v
            ctx.fillRect(x + (size - s) / 2, y + (size - s) / 2, s, s)
          }
        }
      })
      return moving || running
    },
    [running],
  )
  return (
    <div className={className} translate="no">
      <Stage draw={draw} style={{ height }} dir="ltr" />
      {spoken !== undefined ? (
        <span className="sr-only" role="timer" aria-live="off">
          {spoken}
        </span>
      ) : null}
    </div>
  )
}

/** The working area of a clock, with a button that makes it fill the screen. */
export function ClockFace({ children, className }: { children: (big: boolean) => ReactNode; className?: string }) {
  const { ref, open, enter, exit } = useFullscreen<HTMLDivElement>()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, exit])
  return (
    <div ref={ref} className={cn(open ? 'fixed inset-0 z-[100] flex flex-col justify-center overflow-y-auto bg-card p-6 sm:p-12' : 'relative', className)}>
      <Button type="button" variant="ghost" size="icon" onClick={open ? exit : enter} aria-label={open ? 'Leave full screen' : 'Full screen'} className={cn('absolute z-10', open ? 'end-4 top-4' : '-end-2 -top-2 hover:bg-background')}>
        {open ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
      </Button>
      {children(open)}
    </div>
  )
}
