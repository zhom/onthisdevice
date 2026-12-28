/** Decodes codes off the main thread with the WebAssembly reader served from this site. */
import { prepareZXingModule, readBarcodes, type ReadResult, type ReaderOptions } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { UserError, serveJobs } from '../jobs'
import { formatLabel } from './formats'
import type { FoundCode, ScanRequest, ScanResult } from './types'

// Without this the package asks a public CDN for its wasm file.
prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } })

/** The longest side the reader gets. Codes in a larger photo stay readable at this size. */
const MAX_SIDE = 4096

const THOROUGH: ReaderOptions = { tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 64, textMode: 'Plain' }
const QUICK: ReaderOptions = { ...THOROUGH, tryHarder: false, maxNumberOfSymbols: 8 }

/** Draws the picture on white, scaled, with a white margin for codes that touch the edge. */
function pixels(source: ImageBitmap, scale: number, margin: number): ImageData {
  const w = Math.max(1, Math.round(source.width * scale))
  const h = Math.max(1, Math.round(source.height * scale))
  const canvas = new OffscreenCanvas(w + margin * 2, h + margin * 2)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new UserError('This browser did not give the page a canvas to read the picture.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = scale < 1
  ctx.drawImage(source, margin, margin, w, h)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

const found = (r: ReadResult, scale: number, margin: number): FoundCode => ({
  text: r.text,
  format: r.format,
  formatLabel: formatLabel(r.format),
  binary: r.contentType === 'Binary',
  ecLevel: String(r.ecLevel ?? ''),
  corners: [r.position.topLeft, r.position.topRight, r.position.bottomRight, r.position.bottomLeft].map((p) => ({ x: (p.x - margin) / scale, y: (p.y - margin) / scale })),
})

async function scan(bitmap: ImageBitmap, quick: boolean): Promise<ScanResult> {
  const { width, height } = bitmap
  const side = Math.max(width, height)
  const base = Math.min(1, MAX_SIDE / side)
  const attempts: [scale: number, margin: number][] = quick ? [[base, 0]] : [[base, 0], [base, 40]]
  // A small screenshot can have modules of one or two pixels.
  if (!quick && side < 1500) attempts.push([3, 40])
  for (const [scale, margin] of attempts) {
    const results = await readBarcodes(pixels(bitmap, scale, margin), quick ? QUICK : THOROUGH)
    const codes = results.filter((r) => r.isValid && r.text !== '').map((r) => found(r, scale, margin))
    if (codes.length > 0) return { codes, width, height }
  }
  return { codes: [], width, height }
}

serveJobs<ScanRequest, ScanResult>(async (request) => {
  let bitmap: ImageBitmap
  if (request.type === 'frame') bitmap = request.bitmap
  else {
    try {
      bitmap = await createImageBitmap(request.file, { imageOrientation: 'from-image' })
    } catch {
      throw new UserError('This browser cannot open that picture. Use a JPG, PNG or WebP file, or a screenshot.')
    }
  }
  try {
    return await scan(bitmap, request.type === 'frame')
  } finally {
    bitmap.close()
  }
})
