import Decimal from 'decimal.js'
import type { PDFImage, PDFPage } from 'pdf-lib'
import type { PaperId } from './paper'
import { Pen, paperSize, plainSpaces } from './paper'

/** An invoice as the form holds it. Numbers stay text until they are used, so nothing is rounded early. */
export interface InvoiceItem {
  id: number
  text: string
  qty: string
  price: string
  tax: string
}
export interface Invoice {
  title: string
  number: string
  date: string
  due: string
  from: string
  to: string
  currency: string
  items: InvoiceItem[]
  taxName: string
  /** Prices already contain the tax. */
  inclusive: boolean
  discount: string
  discountKind: 'percent' | 'amount'
  shipping: string
  paid: string
  notes: string
  payment: string
  paper: PaperId
}

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'CHF', 'JPY', 'CNY', 'INR', 'BRL', 'MXN', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'TRY', 'UAH', 'GEL', 'AMD', 'KZT', 'ILS', 'AED', 'SAR', 'KWD', 'EGP', 'ZAR', 'NGN', 'KES', 'GHS', 'MAD', 'SGD', 'HKD', 'TWD', 'KRW', 'THB', 'VND', 'IDR', 'MYR', 'PHP', 'PKR', 'BDT', 'ARS', 'CLP', 'COP', 'PEN']

/** "1,234.5", "1.234,50" and "1234.5" as a number; empty text is zero, other text is null. */
export function readAmount(text: string): Decimal | null {
  let t = text.replace(/[\s\u00a0\u202f']/g, '')
  if (t === '') return new Decimal(0)
  const comma = t.lastIndexOf(',')
  const point = t.lastIndexOf('.')
  if (comma >= 0 && point >= 0) t = comma > point ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  else if (comma >= 0) t = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null
  const d = new Decimal(t)
  return d.abs().lt(1e13) ? d : null
}

export function decimalsOf(currency: string): number {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

export interface Totals {
  lines: Decimal[]
  /** Sum of the lines. */
  subtotal: Decimal
  discount: Decimal
  shipping: Decimal
  /** One row per tax rate: the amount that is taxed and the tax. */
  taxes: { rate: Decimal; base: Decimal; tax: Decimal }[]
  total: Decimal
  paid: Decimal
  due: Decimal
  /** Fields that hold no number. */
  bad: string[]
}

/**
 * Totals the way accountants round: each line to the smallest unit of the currency, then the tax once
 * per rate. The discount lowers every rate in proportion. Shipping has no tax.
 */
export function totals(inv: Pick<Invoice, 'items' | 'currency' | 'inclusive' | 'discount' | 'discountKind' | 'shipping' | 'paid'>): Totals {
  const places = decimalsOf(inv.currency)
  const round = (d: Decimal) => d.toDecimalPlaces(places, Decimal.ROUND_HALF_UP)
  const bad: string[] = []
  const num = (text: string, field: string) => {
    const d = readAmount(text)
    if (d === null) bad.push(field)
    return d ?? new Decimal(0)
  }
  const lines = inv.items.map((it) => round(num(it.qty, `qty-${it.id}`).times(num(it.price, `price-${it.id}`))))
  const subtotal = lines.reduce((a, b) => a.plus(b), new Decimal(0))
  const off = num(inv.discount, 'discount')
  const asked = inv.discountKind === 'percent' ? round(subtotal.times(Decimal.min(off, 100)).div(100)) : round(off)
  const discount = subtotal.gt(0) ? Decimal.min(asked, subtotal) : new Decimal(0)
  const keep = subtotal.isZero() ? new Decimal(1) : subtotal.minus(discount).div(subtotal)
  const shipping = round(num(inv.shipping, 'shipping'))
  const groups = new Map<string, { rate: Decimal; sum: Decimal }>()
  inv.items.forEach((it, i) => {
    const rate = num(it.tax, `tax-${it.id}`)
    const g = groups.get(rate.toString()) ?? { rate, sum: new Decimal(0) }
    g.sum = g.sum.plus(lines[i])
    groups.set(rate.toString(), g)
  })
  const taxes = [...groups.values()]
    .filter((g) => !g.rate.isZero())
    .sort((a, b) => a.rate.cmp(b.rate))
    .map(({ rate, sum }) => {
      const base = sum.times(keep)
      const tax = inv.inclusive ? round(base.minus(base.div(rate.div(100).plus(1)))) : round(base.times(rate).div(100))
      return { rate, base: round(inv.inclusive ? base.minus(tax) : base), tax }
    })
  const added = inv.inclusive ? new Decimal(0) : taxes.reduce((a, t) => a.plus(t.tax), new Decimal(0))
  const total = subtotal.minus(discount).plus(shipping).plus(added)
  const paid = round(num(inv.paid, 'paid'))
  return { lines, subtotal, discount, shipping, taxes, total, paid, due: total.minus(paid), bad }
}

export function money(value: Decimal, currency: string, locale?: string): string {
  const places = decimalsOf(currency)
  try {
    return plainSpaces(new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: places, maximumFractionDigits: places }).format(value.toNumber()))
  } catch {
    return `${value.toFixed(places)} ${currency}`
  }
}

/** "2026-12-28" as a date in the visitor's format. */
export function showDate(iso: string, locale?: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return ''
  return plainSpaces(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }))
}

export interface Labels {
  number: string
  date: string
  due: string
  to: string
  item: string
  qty: string
  price: string
  amount: string
  subtotal: string
  discount: string
  shipping: string
  total: string
  paid: string
  balance: string
  notes: string
  payment: string
  page: string
  included: string
}
export const LABELS: Labels = {
  number: 'Number',
  date: 'Date',
  due: 'Due date',
  to: 'Bill to',
  item: 'Description',
  qty: 'Quantity',
  price: 'Price',
  amount: 'Amount',
  subtotal: 'Subtotal',
  discount: 'Discount',
  shipping: 'Shipping',
  total: 'Total',
  paid: 'Paid',
  balance: 'Amount due',
  notes: 'Notes',
  payment: 'Payment details',
  page: 'Page',
  included: 'included',
}

const EDGE = 48

export async function invoicePdf(inv: Invoice, logo: { bytes: ArrayBuffer; w: number; h: number } | null, labels: Labels = LABELS): Promise<{ bytes: Uint8Array; pictured: boolean }> {
  const t = totals(inv)
  const pen = await Pen.create(`${inv.title} ${inv.number}`.trim())
  const [W, H] = paperSize(inv.paper)
  const right = W - EDGE
  const cash = (d: Decimal) => money(d, inv.currency)
  let page: PDFPage = pen.doc.addPage([W, H])
  let y = H - EDGE

  // Head: logo and sender on the left, title and numbers on the right.
  const top = y
  if (logo) {
    const png: PDFImage = await pen.doc.embedPng(logo.bytes)
    const k = Math.min(170 / logo.w, 64 / logo.h, 1.5)
    page.drawImage(png, { x: EDGE, y: y - logo.h * k, width: logo.w * k, height: logo.h * k })
    y -= logo.h * k + 16
  }
  const fromLines = pen.wrap(inv.from, 230, 10)
  for (const [i, line] of fromLines.entries()) {
    y -= i === 0 ? 12 : 14
    await pen.text(page, line, { x: EDGE, y, size: i === 0 ? 11 : 10, bold: i === 0, gray: i === 0 ? 0 : 0.25 })
  }
  let ry = top - 20
  await pen.text(page, inv.title, { x: right, y: ry, size: 24, bold: true, align: 'end', fit: 260 })
  ry -= 24
  for (const [label, value] of [
    [labels.number, inv.number],
    [labels.date, showDate(inv.date)],
    [labels.due, showDate(inv.due)],
  ]) {
    if (!value) continue
    await pen.text(page, label, { x: right - 130, y: ry, size: 9.5, align: 'end', gray: 0.4 })
    await pen.text(page, value, { x: right, y: ry, size: 9.5, align: 'end', fit: 120 })
    ry -= 15
  }
  y = Math.min(y, ry) - 26

  if (inv.to.trim()) {
    await pen.text(page, labels.to, { x: EDGE, y, size: 9.5, gray: 0.4 })
    for (const [i, line] of pen.wrap(inv.to, 280, 10).entries()) {
      y -= i === 0 ? 15 : 14
      await pen.text(page, line, { x: EDGE, y, size: i === 0 ? 11 : 10, bold: i === 0, gray: i === 0 ? 0 : 0.25 })
    }
    y -= 30
  }

  // Table. The tax column shows only when a line has tax.
  const hasTax = t.taxes.length > 0
  const col = { amount: right, tax: right - 92, price: right - (hasTax ? 142 : 92), qty: right - (hasTax ? 226 : 176) }
  const textW = col.qty - 56 - EDGE
  const head = async () => {
    page.drawRectangle({ x: EDGE - 8, y: y - 8, width: right - EDGE + 16, height: 24, color: pen.gray(0) })
    await pen.text(page, labels.item, { x: EDGE, y, size: 9.5, bold: true, gray: 1 })
    await pen.text(page, labels.qty, { x: col.qty, y, size: 9.5, bold: true, gray: 1, align: 'end', fit: 54 })
    await pen.text(page, labels.price, { x: col.price, y, size: 9.5, bold: true, gray: 1, align: 'end', fit: 76 })
    if (hasTax) await pen.text(page, inv.taxName, { x: col.tax, y, size: 9.5, bold: true, gray: 1, align: 'end', fit: 42 })
    await pen.text(page, labels.amount, { x: col.amount, y, size: 9.5, bold: true, gray: 1, align: 'end', fit: 84 })
    y -= 26
  }
  const next = async (withHead: boolean) => {
    page = pen.doc.addPage([W, H])
    y = H - EDGE - 12
    if (withHead) await head()
  }
  await head()
  let shade = false
  for (const [i, it] of inv.items.entries()) {
    const lines = pen.wrap(it.text || ' ', textW, 10)
    // A very long description runs over several pages.
    for (let from = 0; from < lines.length; ) {
      const room = Math.floor((y - EDGE - 20) / 13)
      if (room < Math.min(2, lines.length - from)) {
        await next(true)
        continue
      }
      const part = lines.slice(from, from + Math.max(1, room))
      if (shade) page.drawRectangle({ x: EDGE - 8, y: y - 8 - (part.length - 1) * 13, width: right - EDGE + 16, height: part.length * 13 + 9, color: pen.gray(0.955) })
      if (from === 0) {
        const q = readAmount(it.qty) ?? new Decimal(0)
        await pen.text(page, q.toNumber().toLocaleString(undefined, { maximumFractionDigits: 4 }), { x: col.qty, y, size: 10, align: 'end', fit: 54 })
        await pen.text(page, cash(readAmount(it.price) ?? new Decimal(0)), { x: col.price, y, size: 10, align: 'end', fit: 78 })
        if (hasTax) await pen.text(page, `${(readAmount(it.tax) ?? new Decimal(0)).toString()}%`, { x: col.tax, y, size: 10, align: 'end', fit: 44 })
        await pen.text(page, cash(t.lines[i]), { x: col.amount, y, size: 10, align: 'end', fit: 86 })
      }
      for (const [k, line] of part.entries()) await pen.text(page, line, { x: EDGE, y: y - k * 13, size: 10 })
      y -= part.length * 13 + 9
      from += part.length
    }
    shade = !shade
  }

  // Totals.
  const rows: [string, string, boolean][] = []
  if (!t.discount.isZero() || !t.shipping.isZero() || t.taxes.length) rows.push([labels.subtotal, cash(t.subtotal), false])
  if (!t.discount.isZero()) rows.push([inv.discountKind === 'percent' ? `${labels.discount} (${readAmount(inv.discount)?.toString()}%)` : labels.discount, `-${cash(t.discount)}`, false])
  if (!t.shipping.isZero()) rows.push([labels.shipping, cash(t.shipping), false])
  for (const x of t.taxes) rows.push([`${inv.taxName} ${x.rate.toString()}%${inv.inclusive ? ` ${labels.included}` : ''}`, cash(x.tax), false])
  rows.push([labels.total, cash(t.total), true])
  if (!t.paid.isZero()) rows.push([labels.paid, `-${cash(t.paid)}`, false], [labels.balance, cash(t.due), true])
  if (y - rows.length * 19 < EDGE + 20) await next(false)
  y -= 12
  for (const [label, value, big] of rows) {
    if (big) y -= 4
    await pen.text(page, label, { x: right - 130, y, size: big ? 13 : 10, bold: big, align: 'end', gray: big ? 0 : 0.35, fit: 220 })
    await pen.text(page, value, { x: right, y, size: big ? 13 : 10, bold: big, align: 'end', fit: 124 })
    y -= big ? 22 : 18
  }

  for (const [label, body] of [
    [labels.payment, inv.payment],
    [labels.notes, inv.notes],
  ]) {
    if (!body.trim()) continue
    y -= 14
    const lines = pen.wrap(body.trim(), right - EDGE, 10)
    if (y < EDGE + 60) await next(false)
    await pen.text(page, label, { x: EDGE, y, size: 10, bold: true })
    y -= 16
    for (const line of lines) {
      if (y < EDGE + 20) await next(false)
      await pen.text(page, line, { x: EDGE, y, size: 10, gray: 0.2 })
      y -= 14
    }
  }

  const pages = pen.doc.getPages()
  if (pages.length > 1) for (const [i, p] of pages.entries()) await pen.text(p, `${labels.page} ${i + 1} / ${pages.length}`, { x: right, y: 26, size: 8.5, align: 'end', gray: 0.45 })
  return { bytes: await pen.save(), pictured: pen.pictured }
}
