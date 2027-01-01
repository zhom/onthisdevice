/** Lays out a prepared document in a hidden frame and draws the parts that a PDF cannot describe. */
import { CSS_FAMILY } from '../paint/text'
import { familyOf } from './collect'
import type { Prepared } from './prepare'

export interface Frame {
  doc: Document
  view: Window
  /** Width of the layout. Wider than asked for when the page does not fit. */
  width: number
  elements: Map<Element, HTMLCanvasElement>
  backgrounds: Map<Element, HTMLCanvasElement>
  /** The name under which this page has the icon font of a CSS font list. */
  iconFont: (family: string) => string
  close: () => void
}

const MAX_PIXELS = 8_000_000
/** Drawn pixels for one CSS pixel: 288 dpi. */
const SHARP = 3

const loaded = async (img: HTMLImageElement): Promise<boolean> => {
  try {
    await img.decode()
    return img.naturalWidth > 0
  } catch {
    return img.complete && img.naturalWidth > 0
  }
}

function sheet(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; scale: number } | null {
  const scale = Math.min(SHARP, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)), 12_000 / Math.max(w, h, 1))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.scale(canvas.width / w, canvas.height / h)
  return { canvas, ctx, scale }
}

/** Some browsers lock a canvas after an SVG with HTML in it was drawn. */
const readable = (canvas: HTMLCanvasElement): boolean => {
  try {
    canvas.getContext('2d')?.getImageData(0, 0, 1, 1)
    return true
  } catch {
    return false
  }
}

async function svgImage(markup: string): Promise<HTMLImageElement | null> {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  return (await loaded(img)) ? img : null
}

const SVG_STYLES = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'color', 'opacity', 'display', 'visibility', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'stop-color', 'stop-opacity']

async function drawSvg(svg: Element, view: Window): Promise<HTMLCanvasElement | null> {
  const box = svg.getBoundingClientRect()
  if (box.width < 1 || box.height < 1) return null
  const copy = svg.cloneNode(true) as Element
  const from = [svg, ...svg.querySelectorAll('*')]
  const to = [copy, ...copy.querySelectorAll('*')]
  from.forEach((el, i) => {
    const css = view.getComputedStyle(el)
    to[i].setAttribute('style', SVG_STYLES.map((name) => `${name}:${css.getPropertyValue(name)}`).join(';'))
  })
  // A symbol that the drawing uses can be elsewhere in the page.
  for (const use of copy.querySelectorAll('use')) {
    const id = (use.getAttribute('href') ?? use.getAttribute('xlink:href') ?? '').replace(/^#/, '')
    const symbol = id ? svg.ownerDocument.getElementById(id) : null
    if (symbol && !svg.contains(symbol) && !copy.querySelector(`#${CSS.escape(id)}`)) copy.prepend(symbol.cloneNode(true))
  }
  copy.setAttribute('width', String(box.width))
  copy.setAttribute('height', String(box.height))
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const img = await svgImage(new XMLSerializer().serializeToString(copy))
  const page = img && sheet(box.width, box.height)
  if (!img || !page) return null
  page.ctx.drawImage(img, 0, 0, box.width, box.height)
  return readable(page.canvas) ? page.canvas : null
}

/** Cuts "a(1, 2), b" at the commas outside brackets. */
function layersOf(value: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++
    else if (value[i] === ')') depth--
    else if (value[i] === ',' && depth === 0) {
      out.push(value.slice(start, i).trim())
      start = i + 1
    }
  }
  out.push(value.slice(start).trim())
  return out
}

async function drawBackground(el: Element, css: CSSStyleDeclaration, box: DOMRect): Promise<HTMLCanvasElement | null> {
  const page = sheet(box.width, box.height)
  if (!page) return null
  const { ctx, canvas } = page
  const layers = layersOf(css.backgroundImage)
  const pick = (value: string, i: number): string => {
    const list = layersOf(value)
    return list[i % list.length]
  }
  let drawn = false
  for (let i = layers.length - 1; i >= 0; i--) {
    const url = /^url\("(blob:[^"]+)"\)$/.exec(layers[i])?.[1]
    if (!url) {
      if (!/gradient\(/.test(layers[i])) continue
      const style = `width:${box.width}px;height:${box.height}px;background:${layers[i]} ${pick(css.backgroundPosition, i)} / ${pick(css.backgroundSize, i)} ${pick(css.backgroundRepeat, i)}`.replace(/"/g, "'")
      const img = await svgImage(`<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="${style}"></div></foreignObject></svg>`)
      if (img) {
        ctx.drawImage(img, 0, 0, box.width, box.height)
        drawn = true
      }
      continue
    }
    const img = new Image()
    img.src = url
    if (!(await loaded(img))) continue
    const size = pick(css.backgroundSize, i)
    let w = img.naturalWidth
    let h = img.naturalHeight
    if (size === 'cover' || size === 'contain') {
      const s = size === 'cover' ? Math.max(box.width / w, box.height / h) : Math.min(box.width / w, box.height / h)
      w *= s
      h *= s
    } else {
      const [sx, sy = 'auto'] = size.split(' ')
      const length = (value: string, all: number) => (value === 'auto' ? null : value.endsWith('%') ? (parseFloat(value) / 100) * all : parseFloat(value))
      const fw = length(sx, box.width)
      const fh = length(sy, box.height)
      const ratio = w / h
      w = fw ?? (fh === null ? w : fh * ratio)
      h = fh ?? (fw === null ? h : w / ratio)
    }
    if (!(w >= 1) || !(h >= 1)) continue
    const [px = '0%', py = '0%'] = pick(css.backgroundPosition, i).split(' ')
    const place = (value: string, free: number) => (value.endsWith('%') ? (parseFloat(value) / 100) * free : parseFloat(value) || 0)
    const x0 = place(px, box.width - w)
    const y0 = place(py, box.height - h)
    const repeat = pick(css.backgroundRepeat, i)
    const acrossX = repeat === 'repeat' || repeat.startsWith('repeat ') || repeat === 'repeat-x'
    const acrossY = repeat === 'repeat' || repeat.endsWith(' repeat') || repeat === 'repeat-y'
    const xs = acrossX ? Array.from({ length: Math.min(200, Math.ceil(box.width / w) + 1) }, (_, k) => (((x0 % w) + w) % w) - w + k * w) : [x0]
    const ys = acrossY ? Array.from({ length: Math.min(200, Math.ceil(box.height / h) + 1) }, (_, k) => (((y0 % h) + h) % h) - h + k * h) : [y0]
    for (const y of ys) for (const x of xs) ctx.drawImage(img, x, y, w, h)
    drawn = true
  }
  return drawn && readable(canvas) ? canvas : null
}

/** Text that CSS adds before or after an element becomes real text, so it can be read and drawn. */
function addPseudo(doc: Document, view: Window): void {
  const found: { el: Element; where: '::before' | '::after'; text: string; css: string }[] = []
  for (const el of doc.body.querySelectorAll('*')) {
    for (const where of ['::before', '::after'] as const) {
      const css = view.getComputedStyle(el, where)
      const m = /^"((?:[^"\\]|\\.)+)"$/.exec(css.content)
      if (!m || css.display === 'none') continue
      const keep = ['color', 'font-size', 'font-weight', 'font-style', 'font-family', 'display', 'position', 'left', 'right', 'top', 'bottom', 'margin', 'padding', 'float', 'background-color', 'opacity', 'line-height', 'vertical-align', 'white-space', 'text-transform']
      found.push({ el, where, text: m[1].replace(/\\(.)/g, '$1'), css: keep.map((name) => `${name}:${css.getPropertyValue(name)}`).join(';') })
    }
  }
  for (const { el, where, text, css } of found) {
    const span = doc.createElement('span')
    span.setAttribute('style', css)
    span.textContent = text
    if (where === '::before') el.prepend(span)
    else el.append(span)
    el.classList.add(where === '::before' ? 'otd-no-before' : 'otd-no-after')
  }
}

export async function openFrame(prepared: Prepared, width: number, height: number, signal?: AbortSignal): Promise<Frame> {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('sandbox', 'allow-same-origin')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.tabIndex = -1
  iframe.title = 'Page layout'
  Object.assign(iframe.style, { position: 'fixed', left: '-20000px', top: '0', width: `${width}px`, height: `${height}px`, border: '0', visibility: 'hidden', colorScheme: 'light' })
  const ready = new Promise<void>((resolve) => iframe.addEventListener('load', () => resolve(), { once: true }))
  iframe.srcdoc = prepared.html
  document.body.append(iframe)
  const fonts: FontFace[] = []
  const close = () => {
    for (const f of fonts) document.fonts.delete(f)
    iframe.remove()
  }
  try {
    await ready
    signal?.throwIfAborted()
    const doc = iframe.contentDocument
    const view = iframe.contentWindow
    if (!doc || !view) throw new Error('The page could not be laid out in this browser.')
    await Promise.all([doc.fonts.ready, ...Array.from(doc.images, loaded)])
    addPseudo(doc, view)

    const moves: (() => void)[] = []
    let icons = false
    for (const el of doc.querySelectorAll('*')) {
      const css = view.getComputedStyle(el)
      const style = (el as HTMLElement).style as CSSStyleDeclaration | undefined
      if (!style) continue
      if (css.position === 'fixed') moves.push(() => style.setProperty('position', 'absolute', 'important'))
      else if (css.position === 'sticky') moves.push(() => style.setProperty('position', 'relative', 'important'))
      const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => (c as Text).data).join('')
      if (!/\S/.test(own)) continue
      if (/[\ue000-\uf8ff]/.test(own)) icons = true
      else {
        const family = CSS_FAMILY[familyOf(css.fontFamily)]
        moves.push(() => style.setProperty('font-family', family, 'important'))
      }
    }
    for (const move of moves) move()

    const names = new Map<string, string>()
    if (icons) {
      for (const list of doc.styleSheets) {
        for (const rule of list.cssRules) {
          if (rule.constructor.name !== 'CSSFontFaceRule') continue
          const css = (rule as CSSFontFaceRule).style
          const family = css.getPropertyValue('font-family').replace(/["']/g, '').trim()
          const name = `otd-icons-${names.size}`
          const font = new FontFace(name, css.getPropertyValue('src'), { weight: css.getPropertyValue('font-weight') || 'normal' })
          try {
            await font.load()
            document.fonts.add(font)
            fonts.push(font)
            names.set(family, name)
          } catch {
            // A font that does not load draws nothing in the browser either.
          }
        }
      }
    }

    let used = width
    const wide = Math.max(doc.documentElement.scrollWidth, doc.body.scrollWidth)
    if (wide > width + 2) {
      used = Math.min(wide, Math.round(width * 2.4))
      iframe.style.width = `${used}px`
    }

    const elements = new Map<Element, HTMLCanvasElement>()
    const backgrounds = new Map<Element, HTMLCanvasElement>()
    for (const svg of doc.querySelectorAll('svg')) {
      if (svg.parentElement?.closest('svg') || view.getComputedStyle(svg).display === 'none') continue
      const canvas = await drawSvg(svg, view)
      if (canvas) elements.set(svg, canvas)
    }
    for (const el of [doc.documentElement, ...doc.querySelectorAll('body, body *')]) {
      const css = view.getComputedStyle(el)
      if (css.backgroundImage === 'none' || css.display === 'none' || css.backgroundClip === 'text') continue
      const box = el.getBoundingClientRect()
      if (box.width < 1 || box.height < 1) continue
      const canvas = await drawBackground(el, css, box)
      if (canvas) backgrounds.set(el, canvas)
    }
    signal?.throwIfAborted()
    return {
      doc,
      view,
      width: used,
      elements,
      backgrounds,
      iconFont: (family) => {
        for (const part of family.split(',')) {
          const name = names.get(part.replace(/["']/g, '').trim())
          if (name) return name
        }
        return family
      },
      close,
    }
  } catch (err) {
    close()
    throw err
  }
}
