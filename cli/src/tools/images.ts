/** Image tools: conversion between formats, size, crop and rotation. */
import { describeImageError, runImageJob, type ImageOptions } from '@/components/tools/convert/image/engine'
import { encodeToTarget } from '@/components/tools/image-edit/encode-to-target'
import { metadataToJson, readMetadata } from '@/components/tools/image-edit/exif-utils'
import { createCanvas, decodeImage, encodeCanvas, encodeImageData, get2d, resizeCanvas, type OutputFormat } from '@/components/tools/image-edit/image-utils'
import { sniffBytes } from '@/components/tools/image-convert/_engine'
import type { OutFormat } from '@/lib/convert/image/formats'
import { formatBytes } from '@/lib/utils'
import { loadImage } from '@napi-rs/canvas'
import { InputError, extensionOf, parseSize, plural, stem, tool, type OutputFile } from '../tool'

const INPUTS = ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'tif', 'heic', 'heif', 'ico', 'svg'] as const
const TARGETS = ['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'ico', 'svg', 'pdf'] as const satisfies readonly OutFormat[]
const MAX_SIDE = 16_384

const DEFAULTS: Omit<ImageOptions, 'target'> = {
  quality: 85,
  lossless: false,
  background: null,
  gifColors: 256,
  icoSizes: [16, 32, 48, 256],
  traceColors: 16,
  traceDetail: 'medium',
  keepAnimation: true,
  passThroughJpeg: false,
  pdfPage: 'image',
}

/** An SVG has no pixels, so it is drawn at its own size or at the wanted width. */
async function drawSvg(file: File, width?: number): Promise<HTMLCanvasElement> {
  const image = await loadImage(Buffer.from(await file.arrayBuffer())).catch(() => {
    throw new InputError(`${file.name} is not an SVG that can be drawn.`)
  })
  const scale = width ? width / image.width : 1
  const canvas = createCanvas(Math.min(MAX_SIDE, image.width * scale), Math.min(MAX_SIDE, image.height * scale))
  image.width = canvas.width
  image.height = canvas.height
  get2d(canvas).drawImage(image as unknown as CanvasImageSource, 0, 0, canvas.width, canvas.height)
  return canvas
}

async function convert(file: File, options: ImageOptions, width?: number): Promise<{ files: OutputFile[]; note?: string }> {
  const bytes = await file.arrayBuffer()
  try {
    let source: Parameters<typeof runImageJob>[0] = { kind: 'bytes', bytes, mime: file.type }
    if (sniffBytes(bytes) === 'svg') {
      const canvas = await drawSvg(file, width)
      source = { kind: 'pixels', data: get2d(canvas).getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height }
    }
    const { outputs, note } = await runImageJob(source, options)
    return { files: outputs.map((o) => ({ name: `${stem(file.name)}${o.part ? `-${o.part}` : ''}.${o.ext}`, data: new Blob([o.bytes], { type: o.mime }) })), note }
  } catch (error) {
    if (error instanceof InputError) throw error
    throw new InputError(`${file.name}: ${describeImageError(error)}`)
  }
}

/** HEIC, TIFF and SVG files as PNG, for tools that read common formats only. A TIFF can have several pages. */
export async function toRaster(file: File): Promise<File[]> {
  const { files } = await convert(file, { ...DEFAULTS, target: 'png' })
  return files.map((f) => new File([f.data], f.name, { type: 'image/png' }))
}

const NEEDS_RASTER = /^(heic|heif|tiff?|svg)$/

async function openImage(file: File): Promise<HTMLCanvasElement> {
  const [readable] = NEEDS_RASTER.test(extensionOf(file.name)) ? await toRaster(file) : [file]
  const { bitmap, width, height } = await decodeImage(readable)
  const canvas = createCanvas(width, height)
  get2d(canvas).drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvas
}

/** JPG and WebP keep their format. The other formats become PNG. */
function formatOf(file: File): OutputFormat {
  const extension = extensionOf(file.name)
  return /^(jpe?g|jfif|heic|heif)$/.test(extension) ? 'jpeg' : extension === 'webp' ? 'webp' : 'png'
}
const EXTENSION: Record<OutputFormat, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' }

async function save(canvas: HTMLCanvasElement, file: File, suffix: string, quality: number): Promise<OutputFile> {
  const format = formatOf(file)
  const data = await encodeImageData(get2d(canvas).getImageData(0, 0, canvas.width, canvas.height), format, quality / 100)
  return { name: `${stem(file.name)}-${suffix}.${EXTENSION[format]}`, data }
}

const QUALITY = { type: 'number', default: 90, min: 1, max: 100, about: 'Quality for JPG and WebP.' } as const

/** The size of the result, from a wanted width, height or percentage. */
function newSize(width: number, height: number, o: { width?: number; height?: number; percent?: number; fit: 'inside' | 'stretch' }): { width: number; height: number } {
  if (o.percent !== undefined) return { width: (width * o.percent) / 100, height: (height * o.percent) / 100 }
  if (o.width === undefined && o.height === undefined) throw new InputError('Give --width, --height or --percent.')
  if (o.fit === 'stretch') return { width: o.width ?? width, height: o.height ?? height }
  const scale = Math.min((o.width ?? Infinity) / width, (o.height ?? Infinity) / height)
  return { width: width * scale, height: height * scale }
}

/** "800x600+10+20", "16:9" or "square" to a rectangle in pixels. */
function cropArea(spec: string, width: number, height: number): { x: number; y: number; w: number; h: number } {
  const exact = /^(\d+)x(\d+)(?:\+(\d+)\+(\d+))?$/.exec(spec)
  if (exact) {
    const [w, h] = [Number(exact[1]), Number(exact[2])]
    const [x, y] = exact[3] === undefined ? [Math.floor((width - w) / 2), Math.floor((height - h) / 2)] : [Number(exact[3]), Number(exact[4])]
    if (w < 1 || h < 1 || x < 0 || y < 0 || x + w > width || y + h > height) throw new InputError(`${spec} is not inside the image, which is ${width}x${height}.`)
    return { x, y, w, h }
  }
  const shape = spec === 'square' ? ['', '1', '1'] : /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(spec)
  const ratio = shape ? Number(shape[1]) / Number(shape[2]) : NaN
  if (!Number.isFinite(ratio) || ratio <= 0) throw new InputError(`"${spec}" is not an area. Write it as 800x600, 800x600+10+20, 16:9 or square.`)
  const w = Math.max(1, Math.round(Math.min(width, height * ratio)))
  const h = Math.max(1, Math.round(Math.min(height, width / ratio)))
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), w, h }
}

export const imageTools = [
  tool({
    name: 'image-converter',
    group: 'image',
    about: 'Convert images between JPG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG and PDF. Reads HEIC too.',
    accepts: INPUTS,
    takes: 'each',
    options: {
      to: { type: 'choice', values: TARGETS, required: true, about: 'The new format.' },
      quality: { type: 'number', default: 85, min: 1, max: 100, about: 'Quality for JPG, WebP and AVIF.' },
      lossless: { type: 'flag', about: 'WebP without loss.' },
      background: { type: 'text', example: '#ffffff', about: 'Color behind transparent parts. JPG uses white.' },
      width: { type: 'number', min: 1, max: MAX_SIDE, whole: true, about: 'Width in pixels, for SVG files only.' },
    },
    async run([file], o) {
      if (o.background !== undefined && !/^#[0-9a-f]{6}$/i.test(o.background)) throw new InputError(`"${o.background}" is not a color. Write it as #ffffff.`)
      const { files, note } = await convert(file, { ...DEFAULTS, target: o.to, quality: o.quality, lossless: o.lossless, background: o.background ?? null }, o.width)
      const size = files.reduce((n, f) => n + f.data.size, 0)
      return { files, summary: `Converted ${file.name} to ${o.to.toUpperCase()}: ${formatBytes(file.size)} to ${formatBytes(size)}.`, notes: note ? [note] : [] }
    },
  }),
  tool({
    name: 'compress-image',
    group: 'image',
    about: 'Make images smaller: by quality, or to a size such as 200kb.',
    accepts: INPUTS.filter((e) => e !== 'svg' && e !== 'ico'),
    takes: 'each',
    options: {
      quality: { type: 'number', default: 75, min: 1, max: 100, about: 'Quality for JPG and WebP.' },
      size: { type: 'text', example: '200kb', about: 'Make each image at most this large. Replaces quality.' },
      to: { type: 'choice', values: ['jpg', 'png', 'webp'], about: 'Another format. WebP is the smallest.' },
      'max-width': { type: 'number', min: 1, whole: true, about: 'Make wider images this wide, in pixels.' },
    },
    async run([file], o) {
      const format: OutputFormat = o.to === undefined ? formatOf(file) : o.to === 'jpg' ? 'jpeg' : o.to
      let canvas = await openImage(file)
      if (format === 'jpeg') {
        const flat = createCanvas(canvas.width, canvas.height)
        const ctx = get2d(flat)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, flat.width, flat.height)
        ctx.drawImage(canvas, 0, 0)
        canvas = flat
      }
      const max = o['max-width']
      const resized = max !== undefined && canvas.width > max
      if (resized) canvas = await resizeCanvas(canvas, max, (canvas.height * max) / canvas.width)
      const limit = o.size === undefined ? null : parseSize(o.size)
      const done = limit === null ? null : await encodeToTarget(canvas, format, limit, () => {})
      const data = done?.blob ?? (await encodeImageData(get2d(canvas).getImageData(0, 0, canvas.width, canvas.height), format, o.quality / 100))
      // The same format, the same pixels and not smaller: the original is the better file.
      const kept = data.size >= file.size && !resized && format === formatOf(file) && EXTENSION[format] === extensionOf(file.name).replace('jpeg', 'jpg')
      const notes = []
      if (kept && format === 'png') notes.push('PNG has no quality setting. Use --to webp for a much smaller file.')
      if (done && !done.hitTarget) notes.push(`It cannot be made as small as ${o.size}. This is the smallest result.`)
      if (done && done.canvasWidth !== canvas.width) notes.push(`The image is ${done.canvasWidth}x${done.canvasHeight} pixels now, to fit the size.`)
      return {
        files: [{ name: `${stem(file.name)}-compressed.${EXTENSION[format]}`, data: kept ? file : data }],
        summary: kept ? `${file.name} stays at ${formatBytes(file.size)}: it is as small as this setting can make it.` : `${file.name}: ${formatBytes(file.size)} to ${formatBytes(data.size)}, ${Math.round((1 - data.size / file.size) * 100)}% smaller.`,
        notes,
      }
    },
  }),
  tool({
    name: 'resize-image',
    group: 'image',
    about: 'Change the width and height of images.',
    accepts: INPUTS,
    takes: 'each',
    options: {
      width: { type: 'number', min: 1, max: MAX_SIDE, whole: true, about: 'Width in pixels.' },
      height: { type: 'number', min: 1, max: MAX_SIDE, whole: true, about: 'Height in pixels.' },
      percent: { type: 'number', min: 1, max: 1000, about: 'New size in percent, in place of width and height.' },
      fit: { type: 'choice', values: ['inside', 'stretch'], default: 'inside', about: 'inside keeps the proportions. stretch uses the exact width and height.' },
      quality: QUALITY,
    },
    async run([file], o) {
      const canvas = await openImage(file)
      const size = newSize(canvas.width, canvas.height, o)
      if (Math.max(size.width, size.height) > MAX_SIDE) throw new InputError(`The longest side can be ${MAX_SIDE} pixels.`)
      const out = await resizeCanvas(canvas, size.width, size.height)
      return { files: [await save(out, file, `${out.width}x${out.height}`, o.quality)], summary: `${file.name}: ${canvas.width}x${canvas.height} to ${out.width}x${out.height} pixels.` }
    },
  }),
  tool({
    name: 'crop-image',
    group: 'image',
    about: 'Cut out a part of an image.',
    accepts: INPUTS,
    takes: 'each',
    options: {
      area: { type: 'text', required: true, example: '800x600+10+20', about: 'Width x height + left + top in pixels. Without left and top, the middle. Or a shape: 16:9 or square.' },
      quality: QUALITY,
    },
    async run([file], { area, quality }) {
      const canvas = await openImage(file)
      const { x, y, w, h } = cropArea(area, canvas.width, canvas.height)
      const out = createCanvas(w, h)
      get2d(out).drawImage(canvas, x, y, w, h, 0, 0, w, h)
      return { files: [await save(out, file, 'cropped', quality)], summary: `${file.name}: kept ${w}x${h} of ${canvas.width}x${canvas.height} pixels, from ${x},${y}.` }
    },
  }),
  tool({
    name: 'rotate-image',
    group: 'image',
    about: 'Turn images by any angle.',
    accepts: INPUTS,
    takes: 'each',
    options: {
      angle: { type: 'number', default: 90, min: -360, max: 360, about: 'Degrees clockwise.' },
      quality: QUALITY,
    },
    async run([file], { angle, quality }) {
      const canvas = await openImage(file)
      const turn = (angle * Math.PI) / 180
      const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))]
      const out = createCanvas(canvas.width * cos + canvas.height * sin, canvas.width * sin + canvas.height * cos)
      const ctx = get2d(out)
      if (formatOf(file) === 'jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, out.width, out.height)
      }
      ctx.translate(out.width / 2, out.height / 2)
      ctx.rotate(turn)
      ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2)
      return { files: [await save(out, file, 'rotated', quality)], summary: `Turned ${file.name} by ${angle} degrees. It is ${out.width}x${out.height} pixels now.` }
    },
  }),
  tool({
    name: 'flip-image',
    group: 'image',
    about: 'Mirror images from left to right or from top to bottom.',
    accepts: INPUTS,
    takes: 'each',
    options: { direction: { type: 'choice', values: ['horizontal', 'vertical'], default: 'horizontal', about: 'horizontal swaps left and right.' }, quality: QUALITY },
    async run([file], { direction, quality }) {
      const canvas = await openImage(file)
      const out = createCanvas(canvas.width, canvas.height)
      const ctx = get2d(out)
      if (direction === 'horizontal') ctx.setTransform(-1, 0, 0, 1, out.width, 0)
      else ctx.setTransform(1, 0, 0, -1, 0, out.height)
      ctx.drawImage(canvas, 0, 0)
      return { files: [await save(out, file, 'flipped', quality)], summary: `Mirrored ${file.name}.` }
    },
  }),
  tool({
    name: 'image-metadata-viewer',
    group: 'image',
    about: 'Show the hidden data of a photo as JSON: camera, date, place and more.',
    accepts: ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'avif', 'heic', 'heif', 'tiff', 'tif'],
    takes: 'each',
    options: {},
    async run([file]) {
      // The library reads a Blob with the FileReader of a browser, so it gets the bytes here.
      const { raw, count, gps } = await readMetadata(await file.arrayBuffer())
      return {
        text: { name: `${stem(file.name)}-metadata.json`, value: metadataToJson(raw) },
        summary: count === 0 ? `${file.name} has no metadata.` : `${file.name} has ${plural(count, 'field')}${gps ? `, with the place ${gps.lat.toFixed(5)}, ${gps.lon.toFixed(5)}` : ''}.`,
      }
    },
  }),
]
