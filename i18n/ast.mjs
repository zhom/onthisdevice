/**
 * Finds the visible text in tool code (.tsx and .ts) and rewrites it into calls of
 * src/lib/i18n/runtime.ts. The source stays plain English; only the built code has the calls.
 *
 *   <p>Selected {n} of {m} pages</p>   {__x("Selected {0} of {1} pages", [n, m], [0, 1])}
 *   title="Drop a PDF"                 title={__t("Drop a PDF")}
 *   toast.error(`Page ${n} is empty`)  toast.error(__t("Page {0} is empty", n))
 *   {option.label}                     {__d(option.label)}
 *
 * `__d` looks up text that lives in data (option lists, error messages). Those strings are
 * collected as `data` messages. Visitor content never passes through a message unless it is
 * equal to one; `translate="no"` on an element keeps it out.
 */
import MagicString from 'magic-string'
import { parseSync } from 'vite'

const LETTER = /\p{L}/u
/** Elements whose text is part of the sentence around them. */
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'em', 'i', 'label', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u'])
/** Elements that hold code or the visitor's own text. */
const VERBATIM = new Set(['code', 'kbd', 'pre', 'samp', 'script', 'style', 'textarea'])
/** Elements that React wants a single string in. */
const STRING_ONLY = new Set(['option', 'title'])
/** Attributes that a visitor sees or hears, on any element or component. */
const TEXT_ATTRS = new Set([
  'alt', 'aria-description', 'aria-label', 'aria-roledescription', 'aria-valuetext', 'placeholder', 'title',
  'action', 'ariaLabel', 'caption', 'categoryLabel', 'centerLabel', 'description', 'downloadLabel', 'dropHint', 'dropTitle', 'empty',
  'emptyHint', 'emptyMessage', 'extra', 'footer', 'head', 'heading', 'hint', 'inputHint', 'inputLabel', 'inputTitle', 'label', 'message',
  'note', 'outputLabel', 'outputTitle', 'payloadLabel', 'prefix', 'rangeLabel', 'resetLabel', 'sampleLabel', 'scale', 'sub', 'subject',
  'sublabel', 'subtitle', 'suffix', 'summary', 'text', 'unit', 'what', 'xLabel', 'yLabel',
])
/** Of these, the ones that end up in HTML as they are. */
const HOST_ATTRS = new Set(['alt', 'aria-description', 'aria-label', 'aria-roledescription', 'aria-valuetext', 'placeholder', 'title', 'label'])
/** Data keys whose value is a sentence: templates under them become messages. */
const TEXT_KEYS = new Set([
  'a', 'aria', 'caption', 'description', 'detail', 'error', 'explain', 'header', 'heading', 'hint', 'label', 'message', 'note', 'q', 'reason', 'sub',
  'subtitle', 'summary', 'title', 'warning', 'why',
])
/** Data keys that never hold interface text. */
const CODE_KEYS = new Set([
  'accept', 'chars', 'className', 'code', 'css', 'currency', 'd', 'easing', 'expr', 'font', 'formula', 'general', 'href', 'html', 'icon', 'id',
  'key', 'lines', 'mime', 'path', 're', 'reference', 'regex', 'sample', 'slug', 'src', 'style', 'symbol', 'type', 'url', 'value',
])
/** Data keys whose value is shown even when it is one lowercase word, such as a unit or a column name. */
const WORD_KEYS = new Set(['caption', 'heading', 'label', 'noun', 'sub', 'suffix', 'title', 'unit', 'what'])
const ONE_WORD = /^(?:\d+ )?\p{L}[\p{L}’'-]{2,}$/u
const CODE = /[<>{}\\]|;(?!\s)|=>/
/** Keys and names of the lines of a calculation. */
const LINES = /^(?:steps|working)$/
/** A whole word between the values of a built string: not a unit such as "km", a call or an id. */
const WORD = /(?<![\p{L}\d_./@-])\p{L}\p{Ll}{2,}(?![\p{L}\d_/(-])/u
/** `${a.label} → ${b.label}`: only signs between names that are shown. */
const isJoin = (n) => {
  const fixed = n.quasis.map((q) => q.value.cooked ?? '').join('')
  if (!/ /.test(fixed) || !/^(?:[ ,.:;·→=()×%/&+–-]|(?<!\p{L})(?:mg|g|kg|ml|oz|cm|in|ft|k?W|[KMG]?B)(?!\p{L}))+$/u.test(fixed)) return false
  return n.expressions.some((e) => {
    const own = e.type === 'CallExpression' && e.callee.property?.name === 'toLowerCase' ? e.callee.object : e
    return /^(?:label|name|plural|symbol|title)$/.test(own.type === 'MemberExpression' && !own.computed ? own.property.name : own.type === 'Identifier' ? own.name : '')
  })
}
/** Formulas in words, such as 'rate × regular hours'. Those in symbols stay as they are. */
const FORMULA_KEYS = new Set(['expr', 'formula', 'general'])
/** Of these, the ones that code never compares: a plain string becomes a message at once. */
const SENTENCE_KEYS = new Set(['description', 'detail', 'error', 'explain', 'hint', 'message', 'note', 'reason', 'warning', 'why'])
const CODE_ATTRS = /^(?:accept|as|class(?:Name)?|.*Class(?:Name)?|d|data-.*|encType|fill|filename|font.*|form|href|htmlFor|icon|id|key|kind|lang|mode|name|preserveAspectRatio|rel|role|size|src|stroke.*|style|target|transform|translate|type|value|variant|viewBox)$/
/** Calls whose text argument is shown to the visitor. */
const SINK = /^(?:new \w*Error|toast(?:\.\w+)?|(?:\w+\.)?(?:fail|setStatus|onStep)|set(?:Status|Stage|Error|AddError|ProgressLabel|Note|FileNote|Notice|Message|Warning|Exporting|Announcement|Info)|(?:warnings|notes|problems|issues|errors)\.push)$/
const TEXT_FUNCTION = /(?:label|describe|message|sentence|summary|hint|note|reason|explain|caption|announce|warning|verdict)/i

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', times: '×', minus: '−', middot: '·', rarr: '→', larr: '←', deg: '°' }
const decode = (s) =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, dec, hex, name) =>
    dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (ENTITIES[name] ?? all),
  )

/** JSX text the way React keeps it: line breaks with the spaces around them collapse. */
function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/)
  const kept = lines
    .map((line, i) => {
      let s = line.replace(/\t/g, ' ')
      if (i > 0) s = s.replace(/^ +/, '')
      if (i < lines.length - 1) s = s.replace(/ +$/, '')
      return s
    })
    .filter(Boolean)
  return decode(kept.join(' '))
}

/** Looks like text for people: words, not an id, a class list, a path or a format string. */
export function isProse(s) {
  if (s.length > 900 || !LETTER.test(s)) return false
  const text = s.trim()
  // A sentence can name code: "Write \n for a line break, \t for a tab."
  if (/^\p{Lu}.*\p{L}.*[.!?]$/su.test(text) && !/[{}\n]|=>/.test(text) && (text.match(/(?<=^|\s)[\p{L}’'-]{2,},?(?=\s|\.$)/gu) ?? []).length >= 6) return true
  if (/^(?:https?:|data:|blob:|[./#@]|--|&|<)/.test(text) || /[{}<>]|;(?!\s)|=>|\\|^\w+\(|\$\{/.test(text)) return false
  if (!/\s/.test(text)) return /^\p{Lu}[\p{Ll}\p{M}]{2,}[.:!?…]?$/u.test(text) || /^\p{Lu}[\p{Ll}]+(?:-\p{L}+)+$/u.test(text)
  const words = text.split(/\s+/)
  if (words.length > 3 && /[\p{L}\d)”][.!?]$/u.test(text)) return true
  // Class lists and CSS values: every word is lowercase and most have a dash, a colon or a digit.
  if (words.every((w) => /^[a-z0-9\-:/[\].,()%#_!*]+$/.test(w)) && words.filter((w) => /[-:[\]_#]|\d/.test(w)).length >= words.length / 2) return false
  return words.some((w) => /^[("“‘]?\p{L}[\p{L}’'-]*[)"”’.,:;!?…]*$/u.test(w) && w.length > 1)
}

/** A string that a program reads: CSS, a filter graph, a path, a query, markup. */
const CODE_LIKE = /[<>{}\\]|;(?!\s)|=>|\b\w+=[\w[$]|:\/\/|\b(?:circle|inset|translate\w*|scale\w*|rotate|rgba?|url|calc|matrix|polygon|ellipse|path)\(|sans-serif|monospace|\b\w+\/_?\w+\/|\.(?:xml|rels|json|png)\b|\bpx\b.*\bpx\b.*\bpx\b|\b(?:SELECT|CREATE|INSERT|FROM|WHERE)\b|@media|--|\b(?:const|function|return|null|public|import)\b|&\w+=/

/** The fixed parts of a built string make a sentence for people: two words at least. */
export function isSentence(literals) {
  const text = literals.join(' ')
  if (CODE_LIKE.test(text) || text.length > 900) return false
  return (text.match(/(?<![\p{L}\d_/#$@.:-])\p{L}[\p{Ll}’']{2,}(?![\p{L}\d_/(-]|:\S)/gu) ?? []).length >= 2
}

const nameOf = (n) => (n?.type === 'JSXIdentifier' ? n.name : n?.type === 'JSXMemberExpression' ? `${nameOf(n.object)}.${n.property.name}` : n?.type === 'JSXNamespacedName' ? `${n.namespace.name}:${n.name.name}` : '')
const isHost = (tag) => /^[a-z]/.test(tag)
const attrOf = (el, name) => el.openingElement?.attributes.find((a) => a.type === 'JSXAttribute' && nameOf(a.name) === name)
const quote = (s) => JSON.stringify(s).replace(/[\u2028\u2029]/g, (c) => (c === '\u2028' ? '\\u2028' : '\\u2029'))
const unwrap = (n) => {
  while (n && (n.type === 'ParenthesizedExpression' || n.type === 'TSAsExpression' || n.type === 'TSNonNullExpression' || n.type === 'TSSatisfiesExpression')) n = n.expression
  return n
}

/** Calls of the module's own or imported functions, or callbacks, that run while it loads. */
function buildsWhileLoading(body) {
  const own = new Set()
  for (const n of body) {
    if (n.type === 'ImportDeclaration' && /^(?:@\/|\.)/.test(n.source.value) && !/^@\/lib\/(?:utils|i18n)/.test(n.source.value)) for (const s of n.specifiers) own.add(s.local.name)
    const d = n.type.startsWith('Export') ? n.declaration : n
    if (d?.type === 'FunctionDeclaration') own.add(d.id?.name)
    if (d?.type === 'VariableDeclaration') for (const v of d.declarations) if (/Function/.test(v.init?.type ?? '')) own.add(v.id.name)
  }
  const runs = (n) => {
    if (!n || typeof n !== 'object') return false
    if (Array.isArray(n)) return n.some(runs)
    if (/Function|^Class|^TS|^Import/.test(n.type ?? '')) return false
    if (n.type === 'CallExpression' || n.type === 'NewExpression') {
      if (own.has(n.callee.name)) return true
      if (n.arguments.some((a) => /Function/.test(a.type) || own.has(a.name))) return true
    }
    for (const k in n) if (k !== 'parent' && typeof n[k] === 'object' && runs(n[k])) return true
    return false
  }
  return body.some((n) => runs(n.type.startsWith('Export') ? n.declaration : n))
}

/**
 * @param {string} file path, for the parser and for reports
 * @param {string} source
 * @param {{ slugs?: Set<string> }} [options] tool slugs: data under a slug belongs to that tool only
 * @returns {{ code: string, map: any, changed: boolean, messages: { text: string, kind: 'text' | 'plural' | 'data', slug: string }[] }}
 */
export function transform(file, source, { slugs = new Set() } = {}) {
  const parsed = parseSync(file, source, { lang: file.endsWith('x') ? 'tsx' : 'ts', sourceType: 'module' })
  if (parsed.errors.length) throw new Error(`[i18n] ${file}: ${parsed.errors[0].message}`)
  const out = new MagicString(source)
  /** The file imports `t` by hand (scripts of the layout). */
  const explicit = /import \{[^}]*\bt\b[^}]*\} from '@\/lib\/i18n\/text'/.test(source)
  const messages = []
  const used = new Set()
  /** Literals that already became messages. */
  const done = new Set()
  const say = (text, kind, ctx) => messages.push({ text, kind, slug: ctx.slug })

  /** Splits outer whitespace from a message: it belongs to the layout of the code. */
  const trim = (s) => ({ lead: /^\s/.test(s) ? ' ' : '', text: s.trim(), tail: /\s$/.test(s) ? ' ' : '' })

  /* ── expressions that give text ── */

  /** Flattens 'a' + b + 'c' and `a${b}c` into parts: strings and expression nodes. */
  function parts(node) {
    const n = unwrap(node)
    if (n.type === 'Literal' && typeof n.value === 'string') return [n.value]
    if (n.type === 'TemplateLiteral') return n.quasis.flatMap((q, i) => (i < n.expressions.length ? [q.value.cooked ?? '', n.expressions[i]] : [q.value.cooked ?? '']))
    if (n.type === 'BinaryExpression' && n.operator === '+') {
      const a = parts(n.left)
      const b = parts(n.right)
      if (a && b && [...a, ...b].some((p) => typeof p === 'string')) return [...a, ...b]
      return [n]
    }
    return [n]
  }

  /**
   * Rewrites an expression whose value is shown. `dynamic`: other values are looked up when
   * they are shown.
   */
  function shown(node, ctx, dynamic) {
    const n = unwrap(node)
    if (!n) return
    if (n.type === 'ConditionalExpression') {
      visit(n.test, ctx)
      shown(n.consequent, ctx, dynamic)
      shown(n.alternate, ctx, dynamic)
      return
    }
    if (n.type === 'LogicalExpression') {
      if (n.operator === '&&') visit(n.left, ctx)
      else shown(n.left, ctx, dynamic)
      shown(n.right, ctx, dynamic)
      return
    }
    const list = parts(n)
    const literal = list.filter((p) => typeof p === 'string').join('')
    if (list.length > 1 || typeof list[0] === 'string') {
      if (!LETTER.test(literal)) {
        const each = dynamic || (n.type === 'TemplateLiteral' && ctx.fn && isJoin(n))
        for (const p of list) if (typeof p !== 'string') shown(p, ctx, each)
        return
      }
      if (!ctx.fn) return visit(n, ctx)
      const values = list.filter((p) => typeof p !== 'string')
      let index = 0
      const { lead, text, tail } = trim(list.map((p) => (typeof p === 'string' ? p : `{${index++}}`)).join(''))
      if (!LETTER.test(text.replace(/\{\d+\}/g, ''))) return visit(n, ctx)
      say(text, 'text', ctx)
      markDone(n)
      used.add('__t')
      const head = `${lead ? '" " + ' : ''}__t(${quote(text)}`
      const foot = `)${tail ? ' + " "' : ''}`
      const wrap = lead || tail
      if (!values.length) {
        out.overwrite(n.start, n.end, `${wrap ? '(' : ''}${head}${foot}${wrap ? ')' : ''}`)
        return
      }
      // Keep the value expressions in place and drop the text around them.
      let at = n.start
      values.forEach((v, i) => {
        if (v.start > at) out.remove(at, v.start)
        shown(v, ctx, false)
        out.prependRight(v.start, i ? '(' : `${wrap ? '(' : ''}${head}, (`)
        out.appendLeft(v.end, i < values.length - 1 ? '), ' : `)${foot}${wrap ? ')' : ''}`)
        at = v.end
      })
      if (at < n.end) out.remove(at, n.end)
      return
    }
    visit(n, ctx)
    if (!dynamic || !ctx.fn) return
    const lookupable =
      n.type === 'Identifier' ? n.name !== 'children' && n.name !== 'undefined' : n.type === 'MemberExpression' || n.type === 'ChainExpression' ? true : n.type === 'CallExpression' && !/^(?:map|toFixed|toLocaleString)$/.test(n.callee.property?.name ?? '') && n.callee.name !== 'countOf'
    if (!lookupable) return
    used.add('__d')
    out.appendRight(n.start, '__d(')
    out.appendLeft(n.end, ')')
  }

  function markDone(n) {
    const node = unwrap(n)
    if (!node) return
    done.add(node)
    if (node.type === 'BinaryExpression') {
      markDone(node.left)
      markDone(node.right)
    }
  }

  /* ── JSX ── */

  /** Children that count, with their text. */
  function childrenOf(el) {
    const list = []
    for (const c of el.children) {
      if (c.type === 'JSXText') {
        const text = jsxText(c.raw ?? c.value)
        if (text) list.push({ node: c, text })
        else out.remove(c.start, c.end)
      } else if (c.type === 'JSXExpressionContainer') {
        const e = unwrap(c.expression)
        if (e.type === 'JSXEmptyExpression') continue
        if (e.type === 'Literal' && typeof e.value === 'string') list.push({ node: c, text: e.value, literal: e })
        else list.push({ node: c, expression: c.expression })
      } else list.push({ node: c, element: c })
    }
    return list
  }

  const flows = (c, ctx) => {
    if (c.element?.type !== 'JSXElement') return false
    const el = c.element
    const tag = nameOf(el.openingElement.name)
    if (!INLINE.has(tag) || !el.closingElement || ctx.verbatim || attrOf(el, 'translate')) return false
    const cls = attrOf(el, 'className')?.value
    if (cls?.type === 'Literal' && /(?:^|\s)(?:block|flex|grid|absolute|sr-only)(?:\s|$)/.test(cls.value)) return false
    return el.children.some((k) => (k.type === 'JSXText' && LETTER.test(jsxText(k.raw ?? k.value))) || (k.type === 'JSXElement' && flows({ element: k }, ctx)))
  }

  /**
   * Turns the children of an element into one message. Returns the message text; edits the
   * source so that only the values are left, separated by commas.
   */
  function sentence(list, ctx, counter) {
    let text = ''
    const indexes = []
    for (const c of list) {
      if (c.text !== undefined) {
        text += c.text
        if (c.literal) done.add(c.literal)
        out.remove(c.node.start, c.node.end)
        continue
      }
      const index = counter.next++
      indexes.push(index)
      if (c.expression) {
        out.overwrite(c.node.start, c.expression.start, '(')
        shown(c.expression, ctx, false)
        out.overwrite(c.expression.end, c.node.end, '), ')
        text += `{${index}}`
      } else if (flows(c, ctx)) {
        const el = c.element
        attributes(el, ctx)
        const inner = sentence(childrenOf(el), ctx, counter)
        out.appendRight(el.start, '(__c) => (')
        out.appendRight(el.openingElement.end, '{__c([')
        out.appendLeft(el.closingElement.start, `], [${inner.indexes}])}`)
        out.appendLeft(el.end, '), ')
        text += `<${index}>${inner.text}</${index}>`
      } else {
        visit(c.element, ctx)
        out.appendRight(c.element.start, '(')
        out.appendLeft(c.element.end, '), ')
        text += `{${index}}`
      }
    }
    return { text, indexes }
  }

  /** An address of this site keeps the language of the page. */
  function link(v) {
    const own = (n) => {
      const e = unwrap(n)
      if (e.type === 'ConditionalExpression') return own(e.consequent) || own(e.alternate)
      return e.type === 'Literal' ? /^\/(?!\/)/.test(e.value) : e.type === 'TemplateLiteral' && /^\/(?!\/)/.test(e.quasis[0].value.cooked ?? '')
    }
    const value = v.type === 'JSXExpressionContainer' ? v.expression : v
    if (!own(value)) return false
    used.add('__h')
    if (v.type === 'Literal') {
      out.appendRight(v.start, '{__h(')
      out.appendLeft(v.end, ')}')
    } else {
      out.appendRight(value.start, '__h(')
      out.appendLeft(value.end, ')')
    }
    return true
  }

  function attributes(el, ctx) {
    const tag = nameOf(el.openingElement.name)
    for (const a of el.openingElement.attributes) {
      if (a.type !== 'JSXAttribute') {
        visit(a, ctx)
        continue
      }
      const name = nameOf(a.name)
      const v = a.value
      if (!v) continue
      if (name === 'href' && tag === 'a' && ctx.fn && link(v)) continue
      const attrCtx = CODE_ATTRS.test(name) ? { ...ctx, code: true } : ctx
      if (name === 'value' && !ctx.verbatim && v.type === 'JSXExpressionContainer') {
        const e = unwrap(v.expression)
        if (/Stat|Tile$/.test(tag) || e.type !== 'TemplateLiteral') answers(e, ctx)
      }
      if (ctx.verbatim || !TEXT_ATTRS.has(name)) {
        visit(v, attrCtx)
        continue
      }
      if (v.type === 'Literal') {
        const text = decode(String(v.raw ?? '').slice(1, -1) || String(v.value))
        done.add(v)
        if (!LETTER.test(text) || !ctx.fn) continue
        const s = trim(text)
        say(s.text, 'text', ctx)
        used.add('__t')
        out.overwrite(v.start, v.end, `{${s.lead ? '" " + ' : ''}__t(${quote(s.text)})${s.tail ? ' + " "' : ''}}`)
      } else if (v.type === 'JSXExpressionContainer') shown(v.expression, ctx, isHost(tag) ? HOST_ATTRS.has(name) : name === 'placeholder' || name.startsWith('aria-'))
      else visit(v, ctx)
    }
  }

  function element(el, outer) {
    const tag = el.type === 'JSXFragment' ? '' : nameOf(el.openingElement.name)
    const flag = el.type === 'JSXElement' ? attrOf(el, 'translate')?.value?.value : undefined
    const verbatim = flag === 'no' || (flag !== 'yes' && (outer.verbatim || VERBATIM.has(tag)))
    const ctx = verbatim === outer.verbatim ? outer : { ...outer, verbatim }
    if (el.type === 'JSXElement') attributes(el, outer)
    if (verbatim || !ctx.fn) {
      for (const c of el.children) visit(c, ctx)
      return
    }
    const list = childrenOf(el)
    const hasText = list.some((c) => c.text !== undefined && LETTER.test(c.text))
    if (!hasText) {
      for (const c of list) {
        if (c.expression) shown(c.expression, ctx, true)
        else if (c.element) visit(c.element, ctx)
        else if (c.literal) done.add(c.literal)
      }
      return
    }
    const first = list[0].node.start
    const last = list[list.length - 1].node.end
    const values = list.filter((c) => c.text === undefined)
    if (!values.length) {
      const s = trim(list.map((c) => c.text).join('').replace(/ {2,}/g, ' '))
      for (const c of list) if (c.literal) done.add(c.literal)
      say(s.text, 'text', ctx)
      used.add('__t')
      out.overwrite(first, last, `${s.lead ? '{" "}' : ''}{__t(${quote(s.text)})}${s.tail ? '{" "}' : ''}`)
      return
    }
    const counter = { next: 0 }
    const built = sentence(list, ctx, counter)
    const s = trim(built.text.replace(/ {2,}/g, ' '))
    say(s.text, 'text', ctx)
    if (STRING_ONLY.has(tag)) {
      used.add('__t')
      out.prependLeft(first, `{__t(${quote(s.text)}, ...[`)
      out.appendRight(last, '])}')
    } else {
      used.add('__x')
      out.prependLeft(first, `${s.lead ? '{" "}' : ''}{__x(${quote(s.text)}, [`)
      out.appendRight(last, `], [${built.indexes}])}${s.tail ? '{" "}' : ''}`)
    }
  }

  /* ── everything else ── */

  const calleeName = (n) => {
    const c = unwrap(n.callee)
    const name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? `${c.object.type === 'Identifier' ? c.object.name : 'x'}.${c.property.name}` : ''
    return n.type === 'NewExpression' ? `new ${name}` : name
  }

  /** Gives a call that formats numbers or dates the page's locale, unless it asks for a special one. */
  function inLanguage(call) {
    const [asked] = call.arguments
    const fixed = asked && ((asked.type === 'Literal' && /^en(?:-US|-GB)?$/.test(asked.value)) || (asked.type === 'Identifier' && /^(?:undefined|LOCALE)$/.test(asked.name)))
    if (asked && !fixed) return
    used.add('__l')
    if (asked) {
      out.appendRight(asked.start, '__l(')
      out.appendLeft(asked.end, ')')
      done.add(asked)
    } else out.appendLeft(call.end - 1, '__l()')
  }

  /** A function whose result is text: rewrites what it returns. */
  function textFunction(fn, ctx) {
    const inner = { ...ctx, fn: true, returnsText: true }
    for (const p of fn.params) visit(p, inner)
    if (fn.body.type === 'BlockStatement') visit(fn.body, inner)
    else templates(fn.body, inner)
  }

  /** Templates become messages here; a plain literal stays, and is looked up where it is shown. */
  function templates(node, ctx) {
    const n = unwrap(node)
    if (!n) return
    if (n.type === 'ConditionalExpression') {
      visit(n.test, ctx)
      templates(n.consequent, ctx)
      templates(n.alternate, ctx)
    } else if (n.type === 'LogicalExpression') {
      visit(n.left, ctx)
      templates(n.right, ctx)
    } else if (n.type === 'ArrayExpression') for (const e of n.elements) templates(e, ctx)
    else if ((n.type === 'TemplateLiteral' && n.expressions.length) || n.type === 'BinaryExpression') {
      const list = parts(n)
      const words = list.filter((p) => typeof p === 'string').join(' ')
      if (list.length > 1 && (/\p{L}{2,}/u.test(words) || (n.type === 'TemplateLiteral' && isJoin(n))) && !CODE.test(words)) shown(n, ctx, false)
      else visit(n, ctx)
    } else visit(n, ctx)
  }

  /** `value: ok ? 5 : 'Add a voltage'`: a value is a number or a key, but such a sentence is shown. */
  function answers(node, ctx) {
    const n = unwrap(node)
    if (n?.type === 'ConditionalExpression') for (const side of [n.consequent, n.alternate]) answers(side, ctx)
    else if (n?.type === 'LogicalExpression') answers(n.right, ctx)
    else if (n?.type === 'Literal' && typeof n.value === 'string' && /^\p{Lu}.*\s/u.test(n.value) && isProse(n.value)) say(n.value, 'data', ctx)
    else if (ctx.fn && hasWord(n)) shown(n, ctx, false)
  }

  const hasWord = (n) => {
    if (n?.type !== 'TemplateLiteral' || !n.expressions.length || done.has(n)) return false
    const words = n.quasis.map((q) => q.value.cooked ?? '').join(' ')
    return WORD.test(words) && / /.test(words) && !CODE.test(words)
  }

  /** The lines of a calculation: each is a message of its own. */
  function lines(node, ctx) {
    const n = unwrap(node)
    if (n?.type === 'ArrayExpression') for (const e of n.elements) lines(e?.type === 'SpreadElement' ? e.argument : e, ctx)
    else if (n?.type === 'ConditionalExpression') {
      visit(n.test, ctx)
      lines(n.consequent, ctx)
      lines(n.alternate, ctx)
    } else if (n?.type === 'LogicalExpression') {
      visit(n.left, ctx)
      lines(n.right, ctx)
    } else if (ctx.fn && !ctx.code && hasWord(n)) shown(n, ctx, false)
    else if (n?.type === 'Literal' && typeof n.value === 'string' && !ctx.code && !done.has(n) && WORD.test(n.value)) say(n.value, 'data', ctx)
    else visit(n, ctx)
  }

  function visit(n, ctx) {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) {
      for (const k of n) visit(k, ctx)
      return
    }
    if (typeof n.type !== 'string' || n.type.startsWith('TS')) {
      const e = unwrap(n)
      if (e !== n && e) visit(e, ctx)
      return
    }
    switch (n.type) {
      case 'ImportDeclaration':
      case 'ExportAllDeclaration':
        return
      case 'JSXElement':
      case 'JSXFragment':
        return element(n, ctx)
      case 'JSXText':
        return
      case 'Literal':
        if (typeof n.value === 'string' && !ctx.code && !done.has(n) && isProse(n.value)) say(n.value, 'data', ctx)
        return
      case 'TemplateLiteral':
        if (!n.expressions.length) {
          const text = n.quasis[0].value.cooked ?? ''
          if (!ctx.code && !done.has(n) && isProse(text)) say(text, 'data', ctx)
        } else if (ctx.fn && !ctx.code && !done.has(n) && (isSentence(n.quasis.map((q) => q.value.cooked ?? '')) || isJoin(n))) shown(n, ctx, false)
        else visit(n.expressions, ctx)
        return
      case 'ArrayExpression': {
        // Lines of one text: when some are built sentences, the plain ones belong to them.
        const built = ctx.fn && !ctx.code && n.elements.some((e) => unwrap(e)?.type === 'TemplateLiteral' && unwrap(e).expressions.length && isSentence(unwrap(e).quasis.map((q) => q.value.cooked ?? '')))
        for (const e of n.elements) {
          const line = unwrap(e)
          if (built && line?.type === 'Literal' && typeof line.value === 'string' && isProse(line.value)) shown(line, ctx, false)
          else visit(e, ctx)
        }
        return
      }
      case 'Property': {
        const key = n.key.name ?? n.key.value
        if (n.computed) visit(n.key, ctx)
        const inner = typeof key === 'string' && slugs.has(key) && n.value.type === 'ObjectExpression' ? { ...ctx, slug: key } : ctx
        if (key === 'value' && !ctx.code) answers(n.value, inner)
        if (LINES.test(key)) return lines(n.value, inner)
        if (FORMULA_KEYS.has(key) && !ctx.code && unwrap(n.value).type === 'Literal' && /(?<!\p{L})\p{Ll}{4,}/u.test(String(unwrap(n.value).value))) return say(unwrap(n.value).value, 'data', inner)
        // `html: { title: … }` is a setting for HTML, not code.
        if (CODE_KEYS.has(key) && (unwrap(n.value).type !== 'ObjectExpression' || /^(?:className|css|font|style)$/.test(key))) return visit(n.value, { ...inner, code: true })
        const value = unwrap(n.value)
        if (WORD_KEYS.has(key) && !ctx.code && value.type === 'Literal' && typeof value.value === 'string' && ONE_WORD.test(value.value)) return say(value.value, 'data', inner)
        if (TEXT_KEYS.has(key) && !ctx.code) {
          if (value.type === 'ArrowFunctionExpression' || value.type === 'FunctionExpression') return textFunction(value, inner)
          if (ctx.fn) return SENTENCE_KEYS.has(key) ? shown(value, inner, false) : templates(value, inner)
        }
        return visit(n.value, inner)
      }
      case 'ObjectExpression': {
        const slug = n.properties.find((p) => p.type === 'Property' && (p.key.name ?? p.key.value) === 'slug')?.value?.value
        const inner = typeof slug === 'string' && slugs.has(slug) ? { ...ctx, slug } : ctx
        // A unit: its name, plural and symbol are shown.
        const isUnit = n.properties.some((p) => p.type === 'Property' && (p.key.name ?? p.key.value) === 'plural')
        for (const p of n.properties) {
          const v = p.type === 'Property' ? unwrap(p.value) : null
          if (isUnit && !ctx.code && /^(?:name|plural|symbol)$/.test(p.key?.name) && v?.type === 'Literal' && LETTER.test(String(v.value))) say(v.value, 'data', inner)
          else visit(p, inner)
        }
        return
      }
      case 'CallExpression':
      case 'NewExpression': {
        const name = calleeName(n)
        if (name === 't' && explicit) {
          const [text, ...rest] = n.arguments
          if (text?.type === 'Literal') {
            say(text.value, 'text', ctx)
            return visit(rest, ctx)
          }
        }
        if (name === 'countOf') {
          const [count, one, other] = n.arguments
          visit(count, ctx)
          if (one?.type === 'Literal' && other?.type === 'Literal') {
            say(`# ${one.value} | # ${other.value}`, 'plural', ctx)
            return
          }
        }
        if (/^(?:cn|cva|clsx|\w+\.(?:querySelector(?:All)?|closest|matches|getElementById|createElement|getContext|getItem|setItem|addEventListener|removeEventListener|includes|startsWith|endsWith|indexOf|split|replace|replaceAll|test)|new RegExp|new Set|new Map|new Worker|new Blob|new URL|fetch|import)$/.test(name)) {
          visit(n.callee, ctx)
          return visit(n.arguments, { ...ctx, code: true })
        }
        visit(n.callee, ctx)
        // parts.map((p) => p.label).join(', ')
        const mapped = name.endsWith('.join') ? unwrap(n.callee.object) : null
        const pick = mapped?.type === 'CallExpression' && mapped.callee.property?.name === 'map' ? unwrap(mapped.arguments[0]) : null
        if (ctx.fn && !ctx.code && pick?.type === 'ArrowFunctionExpression' && pick.body.type === 'MemberExpression' && /^(?:label|title)$/.test(pick.body.property.name)) shown(pick.body, ctx, true)
        if (/^(?:steps|working)\.push$/.test(name)) {
          for (const a of n.arguments) lines(a.type === 'SpreadElement' ? a.argument : a, ctx)
          return
        }
        if (ctx.fn && SINK.test(name) && n.arguments[0]) {
          // A word like 'cancelled-by-user' is a signal between two parts of the code.
          const [first] = n.arguments
          if (first.type === 'Literal' && !isProse(String(first.value))) return visit(n.arguments, { ...ctx, code: true })
          shown(first, ctx, false)
          return visit(n.arguments.slice(1), ctx)
        }
        // Numbers and dates follow the page's language.
        if (ctx.fn && /\.(?:toLocaleString|toLocaleDateString|toLocaleTimeString)$/.test(name)) inLanguage(n)
        const made = name.endsWith('.format') ? unwrap(n.callee.object) : null
        if (ctx.fn && made?.type === 'NewExpression' && /^new Intl\.(?:NumberFormat|DateTimeFormat|RelativeTimeFormat|ListFormat)$/.test(calleeName(made))) inLanguage(made)
        return visit(n.arguments, ctx)
      }
      case 'BinaryExpression':
        if (/^(?:===?|!==?|in)$/.test(n.operator)) return visit([n.left, n.right], { ...ctx, code: true })
        if (n.operator === '+' && ctx.fn && !ctx.code) {
          const pieces = parts(n)
          if (pieces.length > 1 && isSentence(pieces.filter((p) => typeof p === 'string'))) return shown(n, ctx, false)
        }
        return visit([n.left, n.right], ctx)
      case 'SwitchCase':
        visit(n.test, { ...ctx, code: true })
        return visit(n.consequent, ctx)
      case 'VariableDeclarator': {
        const init = unwrap(n.init)
        if (n.id.type === 'Identifier' && LINES.test(n.id.name) && init && !/Function/.test(init.type)) return lines(init, ctx)
        if (ctx.fn && n.id.type === 'Identifier' && TEXT_FUNCTION.test(n.id.name) && init && init.type !== 'ArrowFunctionExpression') return templates(init, ctx)
        if (n.id.type === 'Identifier' && TEXT_FUNCTION.test(n.id.name) && init?.type === 'ArrowFunctionExpression') return textFunction(init, ctx)
        return visit(n.init, ctx)
      }
      case 'FunctionDeclaration':
        return TEXT_FUNCTION.test(n.id?.name ?? '') && n.body ? textFunction(n, ctx) : visit([n.params, n.body], { ...ctx, fn: true, returnsText: false })
      case 'ArrowFunctionExpression':
      case 'FunctionExpression':
        return visit([n.params, n.body], { ...ctx, fn: true, returnsText: false })
      case 'ReturnStatement':
        return ctx.returnsText ? templates(n.argument, ctx) : visit(n.argument, ctx)
      case 'MemberExpression':
        visit(n.object, ctx)
        return n.computed ? visit(n.property, { ...ctx, code: true }) : undefined
      case 'ClassDeclaration':
      case 'ClassExpression':
        return visit(n.body, ctx)
      default:
        for (const k in n) if (k !== 'type' && k !== 'parent' && k !== 'typeAnnotation' && k !== 'typeArguments' && k !== 'typeParameters' && typeof n[k] === 'object') visit(n[k], ctx)
    }
  }

  if (buildsWhileLoading(parsed.program.body)) {
    used.add('__load')
    const last = parsed.program.body.at(-1)
    const first = parsed.program.body.find((n) => n.type !== 'ImportDeclaration')
    out.appendRight(first.start, '__load(true);\n')
    out.appendLeft(last.end, '\n;__load(false);')
  }
  visit(parsed.program.body, { fn: false, code: false, verbatim: false, returnsText: false, slug: '' })
  if (used.size) {
    const names = [...used].map((u) => `${u.slice(2)} as ${u}`).join(', ')
    out.prepend(`import { ${names} } from '@/lib/i18n/runtime';`)
  }
  return { code: out.toString(), map: used.size ? out.generateMap({ source: file, includeContent: true, hires: 'boundary' }) : null, changed: used.size > 0, messages }
}
