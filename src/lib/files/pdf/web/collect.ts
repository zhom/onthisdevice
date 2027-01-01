/**
 * Reads what the browser shows for a laid out HTML document: boxes, borders, pictures and words
 * with their places. The list is in the order in which it has to be drawn. Lengths are CSS pixels
 * from the top left corner of the document.
 */
import { kindOf, mirrored, wordsOf, type WordKind } from '../paint/words'
import type { Face, Family, Rgb } from '../paint/text'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Base {
  box: Box
  /** The part that a scrolling or hidden overflow lets through. */
  clip: Box | null
  opacity: number
}

export type Item =
  | (Base & { type: 'fill'; color: Rgb; radius: number })
  | (Base & { type: 'line'; color: Rgb; width: number; dash: 'solid' | 'dashed' | 'dotted'; x2: number; y2: number })
  | (Base & { type: 'image'; source: HTMLImageElement | HTMLCanvasElement; frame: Box })
  | (Base & { type: 'text'; text: string; kind: WordKind; face: Face; size: number; color: Rgb; baseline: number; spaced?: boolean })

export interface Link {
  box: Box
  href: string
}

export interface Mark {
  id: string
  y: number
}

export interface Heading {
  level: number
  text: string
  y: number
}

/** Stretches that a page end must not cut: text lines, pictures, table rows. */
export interface Block {
  top: number
  bottom: number
}

export interface Layout {
  items: Item[]
  links: Link[]
  marks: Mark[]
  headings: Heading[]
  blocks: Block[]
  /** Places where a new page starts. */
  breaks: number[]
  height: number
}

interface Shade {
  rgb: Rgb
  alpha: number
}

let colorContext: CanvasRenderingContext2D | null = null
const colors = new Map<string, Shade>()

/** Computed colors can be rgb(), oklch() or color(): the canvas turns each of them into bytes. */
export function readColor(css: string): Shade {
  const known = colors.get(css)
  if (known) return known
  const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(css)
  let shade: Shade
  if (m) shade = { rgb: [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255], alpha: m[4] === undefined ? 1 : Number(m[4]) }
  else {
    if (!colorContext) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      colorContext = canvas.getContext('2d', { willReadFrequently: true })
    }
    const ctx = colorContext
    if (!ctx) return { rgb: [0, 0, 0], alpha: 1 }
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = 'rgba(0, 0, 0, 0)'
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    shade = { rgb: [r / 255, g / 255, b / 255], alpha: a / 255 }
  }
  colors.set(css, shade)
  return shade
}

const SERIF = /\b(?:serif|times|georgia|garamond|palatino|cambria|baskerville|bookerly|charter|merriweather|minion|caslon|book antiqua|century|didot|lora|playfair)\b/i
const MONO = /\b(?:monospace|courier|consolas|menlo|monaco|mono|code)\b/i

/** Which of the three PDF families comes closest to a CSS font list. */
export function familyOf(css: string): Family {
  for (const name of css.split(',')) {
    const clean = name.replace(/["']/g, '').trim()
    if (/sans[- ]?serif|helvetica|arial|verdana|system-ui/i.test(clean)) return 'sans'
    if (MONO.test(clean)) return 'mono'
    if (SERIF.test(clean)) return 'serif'
  }
  return 'sans'
}

const ICON = /[\ue000-\uf8ff]/

const intersect = (a: Box | null, b: Box): Box => {
  if (!a) return b
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  return { x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) }
}
const visible = (box: Box, clip: Box | null): boolean => {
  if (!clip) return true
  const both = intersect(clip, box)
  return clip.w > 1.5 && clip.h > 1.5 && both.w > 0 && both.h > 0
}

interface State {
  clip: Box | null
  opacity: number
  /** Paint order: positioned parts above the others, then by z-index. */
  layer: number
  /** Inside a float, an inline block or a positioned part, everything keeps the order of the source. */
  whole: boolean
  underline: Shade | null
  strike: Shade | null
}

const toRoman = (value: number): string => {
  const digits: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]
  let left = value
  let out = ''
  for (const [size, sign] of digits) while (left >= size) {
    out += sign
    left -= size
  }
  return out
}
const toLetters = (value: number): string => {
  let out = ''
  for (let v = value; v > 0; v = Math.floor((v - 1) / 26)) out = String.fromCharCode(97 + ((v - 1) % 26)) + out
  return out
}

/** The text before a list item, or a shape name for a bullet. */
function markerOf(style: string, value: number): string {
  if (style === 'none') return ''
  if (style === 'disc' || style === 'circle' || style === 'square') return style
  if (style === 'lower-roman') return `${toRoman(value)}.`
  if (style === 'upper-roman') return `${toRoman(value).toUpperCase()}.`
  if (style === 'lower-alpha' || style === 'lower-latin') return `${toLetters(value)}.`
  if (style === 'upper-alpha' || style === 'upper-latin') return `${toLetters(value).toUpperCase()}.`
  if (style === 'decimal-leading-zero') return `${String(value).padStart(2, '0')}.`
  const quoted = /^"(.*)"$/.exec(style)
  return quoted ? quoted[1] : `${value}.`
}

function numberOf(item: HTMLLIElement): number {
  const list = item.parentElement
  if (!(list?.tagName === 'OL')) return 0
  const items = [...list.children].filter((c) => c.tagName === 'LI')
  const reversed = list.hasAttribute('reversed')
  let value = list.hasAttribute('start') ? Number(list.getAttribute('start')) || 1 : reversed ? items.length : 1
  for (const li of items) {
    if (li.hasAttribute('value')) value = Number(li.getAttribute('value')) || value
    if (li === item) return value
    value += reversed ? -1 : 1
  }
  return value
}

const transformed = (text: string, how: string): string =>
  how === 'uppercase' ? text.toLocaleUpperCase() : how === 'lowercase' ? text.toLocaleLowerCase() : how === 'capitalize' ? text.replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase()) : text

export interface Drawn {
  /** Pictures that stand for an element with all that is in it (SVG). */
  elements: ReadonlyMap<Element, HTMLCanvasElement>
  /** Background pictures and gradients, in the size of the element. */
  backgrounds: ReadonlyMap<Element, HTMLCanvasElement>
}

/** `ascent` gives the part of a line box above the baseline, for a face. */
export function collect(doc: Document, view: Window, ascent: (face: Face) => number, drawn: Drawn, iconFont: (family: string) => string): Layout {
  const items: { order: number; item: Item }[] = []
  const out: Layout = { items: [], links: [], marks: [], headings: [], blocks: [], breaks: [], height: 0 }
  const range = doc.createRange()
  const dx = view.scrollX
  const dy = view.scrollY
  const boxOf = (r: DOMRect): Box => ({ x: r.left + dx, y: r.top + dy, w: r.width, h: r.height })
  const put = (state: State, back: boolean, item: Item) => {
    if (item.opacity > 0.01 && visible(item.box, item.clip)) items.push({ order: state.layer * 2 + (back ? 0 : 1), item })
  }

  const words = (node: Text, css: CSSStyleDeclaration, state: State) => {
    const source = node.data
    if (!/\S/.test(source) || css.visibility !== 'visible') return
    const size = parseFloat(css.fontSize)
    const paint = readColor(css.color)
    if (!(size > 0.5) || paint.alpha < 0.02) return
    const text = transformed(source, css.textTransform)
    // An upper case letter can be longer than the lower case one: then the places do not match.
    const shown = text.length === source.length ? text : source
    const face: Face = { family: familyOf(css.fontFamily), bold: Number(css.fontWeight) >= 600, italic: css.fontStyle !== 'normal' }
    const icon: Face = { ...face, own: iconFont(css.fontFamily) }
    const up = ascent(face)
    const pre = css.whiteSpace.startsWith('pre')
    const opacity = state.opacity * paint.alpha
    let line: (Item & { type: 'text' }) | null = null
    const add = (part: string, kind: WordKind, rect: DOMRect, soft: boolean) => {
      const box = boxOf(rect)
      if (box.w <= 0 || box.h <= 0) return
      const same = line && Math.abs(line.box.y - box.y) < 1 && box.x >= line.box.x + line.box.w - 0.5
      if (line && same && kind === 'plain' && line.kind === 'plain' && !pre && css.letterSpacing === 'normal') {
        line.text += ` ${part}`
        line.box.w = box.x + box.w - line.box.x
        return
      }
      line = {
        type: 'text',
        text: soft ? `${part}-` : part,
        kind,
        face: kind === 'single' && ICON.test(part) ? icon : face,
        size,
        color: paint.rgb,
        box,
        clip: state.clip,
        opacity,
        baseline: box.y + box.h * up,
        spaced: css.letterSpacing !== 'normal' && parseFloat(css.letterSpacing) !== 0,
      }
      put(state, false, line)
    }
    for (const w of wordsOf(shown)) {
      range.setStart(node, w.start)
      range.setEnd(node, w.start + w.text.length)
      const rects = [...range.getClientRects()].filter((r) => r.width > 0)
      const signs = css.direction === 'rtl' && /^[^\p{L}\p{N}]+$/u.test(w.text)
      const clean = signs ? mirrored(w.text) : w.text.replace(/\u00ad/g, '')
      const kind = clean === w.text ? w.kind : (wordsOf(clean)[0]?.kind ?? 'plain')
      if (rects.length === 1) {
        add(clean, kind, rects[0], false)
        continue
      }
      // The word goes over a line end, or has letters of both directions: find the characters of each part.
      let part = ''
      let first: DOMRect | null = null
      let last: DOMRect | null = null
      const flush = (soft: boolean) => {
        if (first && last && part) add(part, kindOf(part), new DOMRect(Math.min(first.left, last.left), first.top, Math.abs(Math.max(first.right, last.right) - Math.min(first.left, last.left)), first.height), soft)
        part = ''
        first = last = null
        step = 0
      }
      let before = ''
      let step = 0
      for (let i = 0; i < w.text.length; i++) {
        range.setStart(node, w.start + i)
        range.setEnd(node, w.start + i + 1)
        const r = range.getClientRects()[0]
        const ch = w.text[i]
        if (r && r.width > 0 && first && last) {
          const way = Math.sign(r.left - (last as DOMRect).left)
          if (Math.abs(r.top - (first as DOMRect).top) > 1) flush(before === '\u00ad')
          else if (way !== 0 && step !== 0 && way !== step) flush(false)
          else if (way !== 0) step = way
        }
        if (r && r.width > 0) {
          first ??= r
          last = r
        }
        if (ch !== '\u00ad') part += ch
        before = ch
      }
      flush(false)
    }
    range.selectNodeContents(node)
    for (const r of range.getClientRects()) {
      if (r.width <= 0) continue
      const box = boxOf(r)
      if (!visible(box, state.clip)) continue
      out.blocks.push({ top: box.y, bottom: box.y + box.h })
      for (const [shade, at] of [[state.underline, up + 0.09], [state.strike, up - 0.24]] as const) {
        if (!shade) continue
        const y = box.y + box.h * at
        put(state, false, { type: 'line', color: shade.rgb, width: Math.max(0.6, size / 16), dash: 'solid', x2: box.x + box.w, y2: y, box: { x: box.x, y, w: box.w, h: 1 }, clip: state.clip, opacity: state.opacity * shade.alpha })
      }
    }
  }

  const borders = (box: Box, css: CSSStyleDeclaration, state: State, back: boolean) => {
    const sides = [
      ['Top', box.x, box.y, box.x + box.w, box.y, 0, 1],
      ['Right', box.x + box.w, box.y, box.x + box.w, box.y + box.h, -1, 0],
      ['Bottom', box.x, box.y + box.h, box.x + box.w, box.y + box.h, 0, -1],
      ['Left', box.x, box.y, box.x, box.y + box.h, 1, 0],
    ] as const
    for (const [side, x1, y1, x2, y2, inX, inY] of sides) {
      const width = parseFloat(css[`border${side}Width`])
      const style = css[`border${side}Style`]
      if (!(width > 0) || style === 'none' || style === 'hidden') continue
      const shade = readColor(css[`border${side}Color`])
      const mx = (inX * width) / 2
      const my = (inY * width) / 2
      put(state, back, {
        type: 'line',
        color: shade.rgb,
        width,
        dash: style === 'dashed' || style === 'dotted' ? style : 'solid',
        x2: x2 + mx,
        y2: y2 + my,
        box: { x: x1 + mx, y: y1 + my, w: Math.max(1, x2 - x1), h: Math.max(1, y2 - y1) },
        clip: state.clip,
        opacity: state.opacity * shade.alpha,
      })
    }
  }

  const bullet = (el: HTMLLIElement, css: CSSStyleDeclaration, state: State) => {
    const label = markerOf(css.listStyleType, numberOf(el))
    if (!label || css.display !== 'list-item') return
    range.selectNodeContents(el)
    const first = [...range.getClientRects()].find((r) => r.width > 0 && r.height > 0)
    if (!first) return
    const size = parseFloat(css.fontSize)
    const paint = readColor(css.color)
    const face: Face = { family: familyOf(css.fontFamily), bold: false, italic: false }
    const box = boxOf(el.getBoundingClientRect())
    const rtl = css.direction === 'rtl'
    const edge = rtl ? box.x + box.w - parseFloat(css.paddingRight) : box.x + parseFloat(css.paddingLeft)
    const side = rtl ? 1 : -1
    const middle = first.top + dy + first.height / 2
    if (label === 'disc' || label === 'square' || label === 'circle') {
      const s = size * 0.36
      const spot = { x: edge + side * size * 0.75 - s / 2, y: middle - s / 2 + size * 0.04, w: s, h: s }
      put(state, false, { type: 'fill', color: paint.rgb, radius: label === 'square' ? 0 : s / 2, box: spot, clip: null, opacity: state.opacity * paint.alpha })
      if (label === 'circle') put(state, false, { type: 'fill', color: [1, 1, 1], radius: s / 2, box: { x: spot.x + s * 0.18, y: spot.y + s * 0.18, w: s * 0.64, h: s * 0.64 }, clip: null, opacity: state.opacity })
      return
    }
    const w = measure(label, face, size)
    put(state, false, {
      type: 'text',
      text: label,
      kind: wordsOf(label)[0]?.kind ?? 'plain',
      face,
      size,
      color: paint.rgb,
      box: { x: rtl ? edge + size * 0.5 : edge - size * 0.5 - w, y: first.top + dy, w, h: first.height },
      clip: null,
      opacity: state.opacity * paint.alpha,
      baseline: first.top + dy + first.height * ascent(face),
    })
  }

  const ruler = document.createElement('canvas').getContext('2d')
  const measure = (text: string, face: Face, size: number): number => {
    if (!ruler) return text.length * size * 0.5
    ruler.font = `${size}px ${face.family === 'mono' ? 'Courier New' : face.family === 'serif' ? 'Times New Roman' : 'Helvetica, Arial'}`
    return ruler.measureText(text).width
  }

  const picture = (el: Element, source: HTMLImageElement | HTMLCanvasElement, css: CSSStyleDeclaration, state: State) => {
    const outer = boxOf(el.getBoundingClientRect())
    const edge = (side: 'Top' | 'Right' | 'Bottom' | 'Left') => parseFloat(css[`border${side}Width`]) + parseFloat(css[`padding${side}`])
    const box = { x: outer.x + edge('Left'), y: outer.y + edge('Top'), w: outer.w - edge('Left') - edge('Right'), h: outer.h - edge('Top') - edge('Bottom') }
    const [nw, nh] = 'naturalWidth' in source ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height]
    if (box.w <= 0 || box.h <= 0 || !(nw > 0) || !(nh > 0)) return
    let frame = box
    if (css.objectFit === 'cover' || css.objectFit === 'contain' || css.objectFit === 'scale-down') {
      const s = css.objectFit === 'cover' ? Math.max(box.w / nw, box.h / nh) : Math.min(box.w / nw, box.h / nh, css.objectFit === 'scale-down' ? 1 : Infinity)
      frame = { x: box.x + (box.w - nw * s) / 2, y: box.y + (box.h - nh * s) / 2, w: nw * s, h: nh * s }
    }
    const round = parseFloat(css.borderTopLeftRadius) > 0 || css.objectFit === 'cover'
    put(state, false, { type: 'image', source, frame, box, clip: round ? intersect(state.clip, box) : state.clip, opacity: state.opacity })
    if (visible(box, state.clip)) out.blocks.push({ top: outer.y, bottom: outer.y + outer.h })
  }

  const walk = (el: Element, parent: State) => {
    const css = view.getComputedStyle(el)
    if (css.display === 'none') return
    const rects = css.display === 'contents' ? [] : [...el.getClientRects()].map(boxOf)
    const apart = css.display.startsWith('inline-') || css.float !== 'none' || css.position === 'absolute'
    const inline = css.display === 'inline'
    const z = css.zIndex === 'auto' ? 0 : Number(css.zIndex) || 0
    const state: State = {
      ...parent,
      opacity: parent.opacity * Number(css.opacity),
      whole: parent.whole || apart || css.position !== 'static',
      layer: parent.layer !== 0 ? parent.layer : css.position !== 'static' ? (z === 0 ? 0.25 : z) : 0,
    }
    if (state.opacity < 0.01) return
    const back = !state.whole && !inline
    const outer = boxOf(el.getBoundingClientRect())
    if (/^(?:page|left|right|always|recto|verso)$/.test(css.breakBefore) && outer.h > 0) out.breaks.push(outer.y)
    if (/^(?:page|left|right|always|recto|verso)$/.test(css.breakAfter) && outer.h > 0) out.breaks.push(outer.y + outer.h)
    if (css.breakInside === 'avoid' || css.breakInside === 'avoid-page' || el.tagName === 'TR') out.blocks.push({ top: outer.y, bottom: outer.y + outer.h })
    if (el.id) out.marks.push({ id: el.id, y: outer.y })
    const name = el.getAttribute('name')
    if (name && el.tagName === 'A') out.marks.push({ id: name, y: outer.y })

    if (css.visibility === 'visible') {
      const fill = readColor(css.backgroundColor)
      for (const box of rects) {
        if (fill.alpha > 0.01) put(state, back, { type: 'fill', color: fill.rgb, radius: Math.min(parseFloat(css.borderTopLeftRadius) || 0, box.w / 2, box.h / 2), box, clip: state.clip, opacity: state.opacity * fill.alpha })
        if (box.w > 0 || box.h > 0) borders(box, css, state, back)
      }
      if (el.tagName === 'LI') bullet(el as HTMLLIElement, css, state)
      const background = drawn.backgrounds.get(el)
      if (background) put(state, back, { type: 'image', source: background, frame: outer, box: outer, clip: state.clip, opacity: state.opacity })
      if (el.tagName === 'IMG') picture(el, el as HTMLImageElement, css, state)
      const standIn = drawn.elements.get(el)
      if (standIn) {
        picture(el, standIn, css, state)
        return
      }
      const href = el.tagName === 'A' ? el.getAttribute('href') : null
      if (href) for (const box of rects.length ? rects : [outer]) if (box.w > 0 && visible(box, state.clip)) out.links.push({ box, href })
    }

    if (css.overflowX !== 'visible' || css.overflowY !== 'visible') {
      if (el !== doc.documentElement && el !== doc.body) state.clip = intersect(state.clip, outer)
    } else if (/^(?:rect\(|inset\(50%|inset\(100%)/.test(css.clip === 'auto' ? css.clipPath : css.clip)) return
    const lines = css.textDecorationLine
    const shade = lines !== 'none' ? readColor(css.textDecorationColor) : null
    if (shade && lines.includes('underline')) state.underline = shade
    if (shade && lines.includes('line-through')) state.strike = shade
    if (apart) state.underline = state.strike = null

    const level = /^H([1-6])$/.exec(el.tagName)?.[1]
    if (level) {
      const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (text && outer.h > 0) {
        out.headings.push({ level: Number(level), text, y: outer.y })
        // Keep the heading with the lines after it.
        out.blocks.push({ top: outer.y, bottom: outer.y + outer.h + parseFloat(css.marginBottom) + 48 })
      }
    }
    for (const child of el.childNodes) {
      if (child.nodeType === 3) words(child as Text, css, state)
      else if (child.nodeType === 1) walk(child as Element, state)
    }
  }
  walk(doc.documentElement, { clip: null, opacity: 1, layer: 0, whole: false, underline: null, strike: null })

  out.items = items
    .map((e, i) => ({ ...e, i }))
    .sort((a, b) => a.order - b.order || a.i - b.i)
    .map((e) => e.item)
  const lowest = (list: { y: number; h: number }[]) => list.reduce((m, b) => Math.max(m, b.y + b.h), 0)
  // Empty space at the end of the document makes no page.
  const firstInk = out.items.reduce((m, i) => (i.type === 'fill' ? m : Math.min(m, i.box.y)), Infinity)
  // A page break before the first line would give an empty page.
  out.breaks = out.breaks.filter((b) => b > firstInk + 0.5)
  out.height = Math.max(lowest(out.items.filter((i) => i.type !== 'fill').map((i) => i.box)), 0)
  if (out.height === 0) out.height = lowest(out.items.map((i) => i.box))
  return out
}
