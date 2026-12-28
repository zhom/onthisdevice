/** The loudness of a recording as pixel columns. Parts that will be cut are short grey ticks. */
import { useEffect, useRef } from 'react'
import { STEP, type Span } from '@/lib/files/audio/silence'

const COLUMN = 4
const GAP = 1
const HEIGHT = 120
/** The quietest level that the picture shows. */
const LOW_DB = -70

export function Waveform({ levels, spans, thresholdDb }: { levels: readonly number[]; spans: readonly Span[]; thresholdDb: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const draw = () => {
      const width = canvas.clientWidth
      if (width === 0) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = HEIGHT * dpr
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)
      const style = getComputedStyle(canvas)
      const ink = style.getPropertyValue('--foreground')
      const grey = style.getPropertyValue('--input')
      const columns = Math.floor(width / COLUMN)
      const tall = (db: number) => Math.max(0, (db - LOW_DB) / -LOW_DB) * HEIGHT
      let s = 0
      for (let x = 0; x < columns; x++) {
        const a = Math.floor((x / columns) * levels.length)
        const b = Math.max(a + 1, Math.floor(((x + 1) / columns) * levels.length))
        let peak = -200
        for (let i = a; i < b; i++) peak = Math.max(peak, levels[i])
        const middle = ((a + b) / 2) * STEP
        while (s < spans.length && spans[s].end < middle) s++
        const kept = s < spans.length && spans[s].start <= middle
        const h = kept ? Math.max(COLUMN, tall(peak)) : COLUMN - GAP
        ctx.fillStyle = kept ? ink : grey
        ctx.fillRect(x * COLUMN, (HEIGHT - h) / 2, COLUMN - GAP, h)
      }
      const t = tall(thresholdDb) / 2
      ctx.fillStyle = grey
      ctx.fillRect(0, HEIGHT / 2 - t, width, 1)
      ctx.fillRect(0, HEIGHT / 2 + t, width, 1)
    }
    draw()
    const resize = new ResizeObserver(draw)
    resize.observe(canvas)
    const theme = new MutationObserver(draw)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
    return () => {
      resize.disconnect()
      theme.disconnect()
    }
  }, [levels, spans, thresholdDb])

  return <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="Loudness over time. Cut parts are thin grey marks." />
}
