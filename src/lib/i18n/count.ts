import { formatNumber } from '@/lib/utils'
import { pluralKey } from './messages'
import { find, isLoading, l, later } from './text'

const forms = new Map<string, Partial<Record<Intl.LDMLPluralRule, string>>>()

/**
 * A number with the right form of its noun: "1 page", "2,310 pages". Use it for every count in
 * a tool's interface. Other languages have up to six forms: their message is JSON with one text
 * for each form, for example {"one":"# страница","few":"# страницы","many":"# страниц"}.
 */
export function countOf(n: number, one: string, other: string): string {
  if (isLoading()) return later(`${n.toLocaleString('en-US')} ${n === 1 ? one : other}`, () => countOf(n, one, other))
  const number = formatNumber(n, 0)
  const message = find(pluralKey(one, other))
  if (!message) return `${number} ${n === 1 ? one : other}`
  let set = forms.get(message)
  if (!set) forms.set(message, (set = JSON.parse(message) as Partial<Record<Intl.LDMLPluralRule, string>>))
  const form = set[new Intl.PluralRules(l('en')).select(n)] ?? set.other ?? Object.values(set)[0]
  return form.replace('#', number)
}
