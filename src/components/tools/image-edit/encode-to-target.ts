/** Finds the best quality, or for PNG the largest size, that fits into a number of bytes. */
import { nextFrame } from '@/lib/utils'
import { encodeCanvas, isLossy, resizeCanvas, type OutputFormat } from './image-utils'

export interface EncodeOutcome {
  blob: Blob
  canvasWidth: number
  canvasHeight: number
  quality: number
  hitTarget: boolean
}

/** Binary-search the quality parameter (or, for PNG, the scale) to land under `targetBytes`. */
export async function encodeToTarget(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  targetBytes: number,
  onStep: (attempt: number) => void,
): Promise<EncodeOutcome> {
  if (isLossy(format)) {
    let lo = 0.04
    let hi = 1
    let best: Blob | null = null
    let bestQ = lo

    const top = await encodeCanvas(canvas, format, hi)
    onStep(1)
    if (top.size <= targetBytes) {
      return { blob: top, canvasWidth: canvas.width, canvasHeight: canvas.height, quality: 1, hitTarget: true }
    }
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2
      const blob = await encodeCanvas(canvas, format, mid)
      onStep(i + 2)
      await nextFrame()
      if (blob.size <= targetBytes) {
        best = blob
        bestQ = mid
        lo = mid
      } else {
        hi = mid
      }
    }
    if (!best) {
      best = await encodeCanvas(canvas, format, 0.04)
      bestQ = 0.04
    }
    return {
      blob: best,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      quality: bestQ,
      hitTarget: best.size <= targetBytes,
    }
  }

  // PNG is lossless: the only lever is pixel count, so search the scale factor.
  const full = await encodeCanvas(canvas, 'png', 1)
  onStep(1)
  if (full.size <= targetBytes) {
    return { blob: full, canvasWidth: canvas.width, canvasHeight: canvas.height, quality: 1, hitTarget: true }
  }
  let lo = 0.05
  let hi = 1
  let best: EncodeOutcome | null = null
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2
    const scaled = await resizeCanvas(canvas, Math.max(1, canvas.width * mid), Math.max(1, canvas.height * mid))
    const blob = await encodeCanvas(scaled, 'png', 1)
    onStep(i + 2)
    await nextFrame()
    if (blob.size <= targetBytes) {
      best = { blob, canvasWidth: scaled.width, canvasHeight: scaled.height, quality: mid, hitTarget: true }
      lo = mid
    } else {
      hi = mid
    }
  }
  if (best) return best
  const smallest = await resizeCanvas(canvas, Math.max(1, canvas.width * 0.05), Math.max(1, canvas.height * 0.05))
  const blob = await encodeCanvas(smallest, 'png', 1)
  return {
    blob,
    canvasWidth: smallest.width,
    canvasHeight: smallest.height,
    quality: 0.05,
    hitTarget: blob.size <= targetBytes,
  }
}
