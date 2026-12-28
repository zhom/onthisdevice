import type { PDFPage } from 'pdf-lib'
import type { PaperId } from './paper'
import { Pen, paperSize, plainSpaces } from './paper'

export interface Day {
  year: number
  month: number
  day: number
  /** Belongs to the month of the grid. */
  inside: boolean
}

/** ISO 8601 week number: the week with the first Thursday of the year is week 1. */
export function isoWeek(year: number, month: number, day: number): number {
  const d = new Date(Date.UTC(year, month, day))
  const dow = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dow + 3)
  const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  return 1 + Math.round((d.getTime() - first.getTime()) / 604_800_000 - (3 - ((first.getUTCDay() + 6) % 7)) / 7)
}

/** US week number: week 1 holds January 1, and weeks start on Sunday. */
export function usWeek(year: number, month: number, day: number): number {
  const start = new Date(Date.UTC(year, 0, 1)).getUTCDay()
  const n = Math.round((Date.UTC(year, month, day) - Date.UTC(year, 0, 1)) / 86_400_000)
  return Math.floor((n + start) / 7) + 1
}

/** Weeks of a month, `first` = 0 for Sunday, 1 for Monday, 6 for Saturday. */
export function monthWeeks(year: number, month: number, first: number): Day[][] {
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() - first + 7) % 7
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const weeks: Day[][] = []
  for (let i = 0; i < Math.ceil((lead + days) / 7); i++) {
    weeks.push(
      Array.from({ length: 7 }, (_, k) => {
        const d = new Date(Date.UTC(year, month, 1 - lead + i * 7 + k))
        return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(), inside: d.getUTCMonth() === month }
      }),
    )
  }
  return weeks
}

/** The number of a week row. A Monday week uses ISO; a Sunday or Saturday week uses the US count. */
export function weekNumber(week: readonly Day[], first: number): number {
  const d = first === 1 ? week[3] : week[first === 0 ? 6 : 0]
  return first === 1 ? isoWeek(d.year, d.month, d.day) : usWeek(d.year, d.month, d.day)
}

export interface OwnDate {
  /** Null repeats every year. */
  year: number | null
  month: number
  day: number
  text: string
}

/** Lines such as "12-25 Christmas" or "2027-03-14 Trip". */
export function parseDates(text: string): { dates: OwnDate[]; bad: string[] } {
  const dates: OwnDate[] = []
  const bad: string[] = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const m = /^\s*(?:(\d{4})-)?(\d{1,2})-(\d{1,2})\s+(\S.*)$/.exec(line)
    const month = m ? Number(m[2]) - 1 : -1
    const day = m ? Number(m[3]) : 0
    // February 29 is fine without a year.
    const real = m ? new Date(Date.UTC(m[1] ? Number(m[1]) : 2024, month, day)).getUTCMonth() === month && day > 0 && month >= 0 && month < 12 : false
    if (m && real) dates.push({ year: m[1] ? Number(m[1]) : null, month, day, text: m[4].trim() })
    else bad.push(line.trim())
  }
  return { dates, bad }
}

export interface CalendarOptions {
  kind: 'month' | 'year'
  year: number
  /** First month and number of months for the month layout. */
  month: number
  months: number
  first: number
  weekNumbers: boolean
  /** Days of the months before and after, in gray. */
  neighbors: boolean
  language: string
  paper: PaperId
  landscape: boolean
  dates: OwnDate[]
}

export function monthName(year: number, month: number, language: string, withYear = true): string {
  const t = plainSpaces(new Date(Date.UTC(year, month, 1)).toLocaleDateString(language, { month: 'long', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC', calendar: 'gregory' }))
  return t.charAt(0).toLocaleUpperCase(language) + t.slice(1)
}
/** Names of the days of the week in the order of the columns. */
export function dayNames(first: number, language: string, width: 'long' | 'short' | 'narrow'): string[] {
  // January 4, 2026 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 0, 4 + first + i)).toLocaleDateString(language, { weekday: width, timeZone: 'UTC' }))
}

async function monthPage(pen: Pen, o: CalendarOptions, year: number, month: number): Promise<void> {
  const [W, H] = paperSize(o.paper, o.landscape)
  const page = pen.doc.addPage([W, H])
  const k = Math.min(W, H) / 595
  const edge = 34 * k
  const num = o.weekNumbers ? 26 * k : 0
  const left = edge + num
  const cw = (W - edge - left) / 7
  await pen.text(page, monthName(year, month, o.language), { x: edge, y: H - edge - 24 * k, size: 28 * k, bold: true, fit: W - edge * 2 })
  const headY = H - edge - 54 * k
  const names = dayNames(o.first, o.language, 'long')
  const fits = names.every((n) => pen.width(n, 10 * k, true) < cw - 8 * k)
  for (const [i, n] of (fits ? names : dayNames(o.first, o.language, 'short')).entries()) await pen.text(page, n, { x: left + i * cw + 5 * k, y: headY, size: 10 * k, bold: true, fit: cw - 6 * k })
  const weeks = monthWeeks(year, month, o.first)
  const top = headY - 9 * k
  const ch = (top - edge) / weeks.length
  const line = pen.gray(0.6)
  for (const [r, week] of weeks.entries()) {
    const y = top - r * ch
    if (o.weekNumbers) await pen.text(page, String(weekNumber(week, o.first)), { x: edge + num - 7 * k, y: y - 14 * k, size: 8.5 * k, align: 'end', gray: 0.5 })
    for (const [c, d] of week.entries()) {
      const x = left + c * cw
      if (!d.inside && !o.neighbors) continue
      page.drawRectangle({ x, y: y - ch, width: cw, height: ch, borderColor: line, borderWidth: 0.6 })
      await pen.text(page, d.day.toLocaleString(o.language, { useGrouping: false }), { x: x + 5 * k, y: y - 16 * k, size: 13 * k, bold: d.inside, gray: d.inside ? 0 : 0.65 })
      if (!d.inside) continue
      let ty = y - 29 * k
      for (const own of o.dates) {
        if (own.month !== d.month || own.day !== d.day || (own.year !== null && own.year !== d.year)) continue
        for (const part of pen.wrap(own.text, cw - 9 * k, 8.5 * k)) {
          if (ty < y - ch + 3 * k) break
          await pen.text(page, part, { x: x + 5 * k, y: ty, size: 8.5 * k })
          ty -= 10.5 * k
        }
      }
    }
  }
}

async function yearPage(pen: Pen, o: CalendarOptions): Promise<void> {
  const [W, H] = paperSize(o.paper, o.landscape)
  const page: PDFPage = pen.doc.addPage([W, H])
  const k = Math.min(W, H) / 595
  const edge = 36 * k
  const cols = o.landscape ? 4 : 3
  const rows = 12 / cols
  const gap = 22 * k
  await pen.text(page, new Date(Date.UTC(o.year, 0, 1)).toLocaleDateString(o.language, { year: 'numeric', timeZone: 'UTC', calendar: 'gregory' }), { x: edge, y: H - edge - 24 * k, size: 30 * k, bold: true })
  const top = H - edge - 46 * k
  const bw = (W - edge * 2 - gap * (cols - 1)) / cols
  const bh = (top - edge - gap * (rows - 1)) / rows
  const marks = o.dates
  for (let m = 0; m < 12; m++) {
    const x0 = edge + (m % cols) * (bw + gap)
    const y0 = top - Math.floor(m / cols) * (bh + gap)
    await pen.text(page, monthName(o.year, m, o.language, false), { x: x0, y: y0 - 12 * k, size: 12 * k, bold: true, fit: bw })
    const num = o.weekNumbers ? bw * 0.12 : 0
    const cw = (bw - num) / 7
    const ch = (bh - 20 * k) / 7
    const size = Math.min(ch * 0.66, cw * 0.62, 10.5 * k)
    for (const [i, n] of dayNames(o.first, o.language, 'narrow').entries()) await pen.text(page, n, { x: x0 + num + (i + 0.5) * cw, y: y0 - 20 * k - ch * 0.7, size: size * 0.9, align: 'center', gray: 0.45, fit: cw })
    for (const [r, week] of monthWeeks(o.year, m, o.first).entries()) {
      const y = y0 - 20 * k - (r + 1.7) * ch
      if (o.weekNumbers) await pen.text(page, String(weekNumber(week, o.first)), { x: x0 + num * 0.7, y, size: size * 0.72, align: 'end', gray: 0.55 })
      for (const [c, d] of week.entries()) {
        if (!d.inside) continue
        const own = marks.some((q) => q.month === d.month && q.day === d.day && (q.year === null || q.year === d.year))
        const cx = x0 + num + (c + 0.5) * cw
        if (own) page.drawCircle({ x: cx, y: y + size * 0.35, size: size * 0.92, color: pen.gray(0) })
        await pen.text(page, d.day.toLocaleString(o.language, { useGrouping: false }), { x: cx, y, size, align: 'center', bold: own, gray: own ? 1 : 0 })
      }
    }
  }
}

export async function calendarPdf(o: CalendarOptions): Promise<{ bytes: Uint8Array; pictured: boolean }> {
  const pen = await Pen.create(o.kind === 'year' ? String(o.year) : monthName(o.year, o.month, 'en'))
  if (o.kind === 'year') await yearPage(pen, o)
  else for (let i = 0; i < o.months; i++) await monthPage(pen, o, o.year + Math.floor((o.month + i) / 12), (o.month + i) % 12)
  return { bytes: await pen.save(), pictured: pen.pictured }
}
