/**
 * The parts of a browser that the site's code uses, for Node: a canvas, images and frames.
 * `fetch` reads the program's own files and refuses every address, so no tool can send anything.
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createCanvas, DOMMatrix, ImageData, loadImage, Path2D, type Canvas } from '@napi-rs/canvas'

const MIME: Record<string, string> = { wasm: 'application/wasm', mjs: 'text/javascript', js: 'text/javascript' }

async function readOwnFile(input: string | URL | Request): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.protocol !== 'file:') throw new Error(`onthisdevice makes no network requests, and something asked for ${url.origin}.`)
  const type = MIME[url.pathname.split('.').pop() ?? ''] ?? 'application/octet-stream'
  return new Response(await readFile(fileURLToPath(url)), { headers: { 'Content-Type': type } })
}

type Bitmap = Canvas & { close(): void }

/** A canvas can be drawn like a bitmap, and `close` gives its memory back. */
function asBitmap(canvas: Canvas): Bitmap {
  return Object.assign(canvas, {
    close() {
      canvas.width = 0
      canvas.height = 0
    },
  })
}

async function toBitmap(source: Blob | ImageData | Canvas): Promise<Bitmap> {
  if (source instanceof Blob) {
    const image = await loadImage(Buffer.from(await source.arrayBuffer()))
    const canvas = createCanvas(image.width, image.height)
    canvas.getContext('2d').drawImage(image, 0, 0)
    return asBitmap(canvas)
  }
  const canvas = createCanvas(source.width, source.height)
  if (source instanceof ImageData) canvas.getContext('2d').putImageData(source, 0, 0)
  else canvas.getContext('2d').drawImage(source, 0, 0)
  return asBitmap(canvas)
}

/** `createImageBitmap`, also with a part of the source and a new size. */
async function createBitmap(source: Blob | ImageData | Canvas, ...rest: unknown[]): Promise<Bitmap> {
  const whole = await toBitmap(source)
  const area = rest.filter((v) => typeof v === 'number')
  const options = rest.find((v) => typeof v === 'object' && v !== null) as ImageBitmapOptions | undefined
  const [x, y, w, h] = area.length === 4 ? area : [0, 0, whole.width, whole.height]
  const width = options?.resizeWidth ?? w
  const height = options?.resizeHeight ?? h
  if (area.length < 4 && width === w && height === h) return whole
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(whole, x, y, w, h, 0, 0, width, height)
  whole.close()
  return asBitmap(canvas)
}

class OffscreenCanvas {
  constructor(width: number, height: number) {
    return createCanvas(width, height)
  }
}

const document = {
  /** A page of the site has its translations in an element. Without one, the texts are English. */
  getElementById: () => null,
  createElement(tag: string) {
    if (tag === 'canvas') return createCanvas(300, 150)
    throw new Error(`There is no page here, so <${tag}> cannot be made.`)
  },
}

export function installBrowser(): void {
  Object.assign(globalThis, {
    DOMMatrix,
    ImageData,
    OffscreenCanvas,
    Path2D,
    createImageBitmap: createBitmap,
    document,
    fetch: readOwnFile,
    requestAnimationFrame: (done: (time: number) => void) => setImmediate(() => done(performance.now())),
  })
}
