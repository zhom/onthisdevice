/** Dates and times for people, in the language of the page. */
import { format as digits } from 'date-fns'
import { l } from '@/lib/i18n/text'

/** Each part of a pattern, and what it asks for. */
const PARTS: [RegExp, Intl.DateTimeFormatOptions][] = [
  [/EEEE/, { weekday: 'long' }],
  [/(?<!E)EEE(?!E)/, { weekday: 'short' }],
  [/MMMM/, { month: 'long' }],
  [/(?<!M)MMM(?!M)/, { month: 'short' }],
  [/d/, { day: 'numeric' }],
  [/yyyy/, { year: 'numeric' }],
  [/HH:mm/, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }],
  [/:ss/, { second: '2-digit' }],
  [/SSS/, { fractionalSecondDigits: 3 }],
  [/XXX/, { timeZoneName: 'longOffset' }],
]

/**
 * 'EEE d MMM yyyy' gives "Mon, Oct 27, 2025" on an English page and "Mo., 27. Okt. 2025" on a
 * German one: the pattern names the parts, and the language sets their order. A pattern of digits
 * only, such as 'yyyy-MM-dd', is the same in every language.
 */
export function formatDate(date: Date, pattern: string): string {
  if (!/EEE|MMM/.test(pattern)) return digits(date, pattern)
  const options = Object.assign({}, ...PARTS.filter(([part]) => part.test(pattern)).map(([, o]) => o)) as Intl.DateTimeFormatOptions
  return new Intl.DateTimeFormat(l(), options).format(date)
}

const UNITS = [
  ['year', 365 * 86_400],
  ['month', 30 * 86_400],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
] as const

/** The largest unit that fits, with a rounded amount: 5400 seconds are 2 hours. */
function largest(seconds: number): [number, (typeof UNITS)[number][0]] {
  const [unit, size] = UNITS.find(([, s]) => Math.abs(seconds) >= s) ?? UNITS[UNITS.length - 1]
  return [Math.round(seconds / size), unit]
}

/** "in 3 hours" or "2 days ago". */
export function relativeTime(date: Date, now: Date = new Date()): string {
  return new Intl.RelativeTimeFormat(l(), { numeric: 'always' }).format(...largest((date.getTime() - now.getTime()) / 1000))
}

/** The time between two moments: "3 hours". */
export function timeBetween(a: Date, b: Date): string {
  const [amount, unit] = largest(Math.abs(a.getTime() - b.getTime()) / 1000)
  return new Intl.NumberFormat(l(), { style: 'unit', unit, unitDisplay: 'long' }).format(amount)
}
