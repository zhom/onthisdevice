/** Registry entries for the unit pair pages, written from the unit data. */
import type { Faq, Tool } from '@/lib/tools/types'
import { UNIT_PAIRS, relatedSlugs, type UnitPair } from './catalog'
import { isSpecial, withUnit } from './engine'
import { article, estimateRule, formulaLine, ratioIsExact, ratioText, workedExample } from './describe'

const UPDATED = '2026-11-07'

/** The first candidate that fits 110 to 155 characters. */
export function fitDescription(candidates: string[]): string {
  const fit = candidates.find((c) => c.length >= 110 && c.length <= 155)
  if (fit) return fit
  const short = candidates.find((c) => c.length <= 155)
  if (short) return short
  return `${(candidates[0] ?? '').slice(0, 152).replace(/\s+\S*$/, '')}.`
}

function description(p: UnitPair): string {
  const a = p.from.plural
  const b = p.to.plural
  const ratio = isSpecial(p.from, p.to) ? formulaLine(p.from, p.to) : `${withUnit('1', p.from)} = ${withUnit(ratioText(p.from, p.to), p.to)}`
  return fitDescription([
    `Convert ${a} to ${b} (${ratio}). See the working, a table of common values, and both units on one scale.`,
    `Convert ${a} to ${b} (${ratio}). See the working with your own number, a table of common values, and both units on one scale.`,
    `Convert ${a} to ${b} (${ratio}). See the working and a table of common values.`,
    `Convert ${a} to ${b}. See the working with your own number, a table of common values, and both units on one scale.`,
    `Convert ${a} to ${b}. See the working, a table of common values, and both units on one scale.`,
  ])
}

function faqs(p: UnitPair): Faq[] {
  const { from, to } = p
  const out: Faq[] = []
  if (isSpecial(from, to)) {
    out.push({
      q: `What is the formula for ${from.plural} to ${to.plural}?`,
      a: `${formulaLine(from, to)}. For example, ${workedExample(from, to, from.dflt ?? '1')}.`,
    })
  } else {
    const exact = ratioIsExact(from, to)
    out.push({
      q: `How many ${to.plural} are in ${article(from.name)} ${from.name}?`,
      a: `One ${from.name} is ${exact ? 'exactly ' : ''}${ratioText(from, to)} ${to.plural}${exact ? '' : ', rounded to 10 significant digits'}. The formula is ${formulaLine(from, to)}.`,
    })
    const rule = estimateRule(from, to)
    if (rule) out.push({ q: `How do I estimate ${from.plural} to ${to.plural} in my head?`, a: rule })
  }
  out.push({
    q: `How do I convert ${to.plural} back to ${from.plural}?`,
    a: `Use ${formulaLine(to, from)}. For example, ${workedExample(to, from, to.dflt ?? '1')}.`,
  })
  out.push({
    q: 'Is the result exact?',
    a: 'The page calculates with 40 significant digits and rounds only the number it shows. You can choose how many decimals to see.',
  })
  return out
}

/** The British spelling of a unit name, or the same text. People search in both. */
const british = (s: string): string => s.replace(/meter/g, 'metre').replace(/liter/g, 'litre')

function tool(p: UnitPair): Tool {
  const a = p.from.symbol.toLowerCase()
  const b = p.to.symbol.toLowerCase()
  const names = `${p.from.plural} to ${p.to.plural}`
  const keywords = [...new Set([`${a} to ${b}`, names, british(names), `convert ${names}`, ...p.keywords])].filter(
    (k) => k.replace(/-/g, ' ') !== p.slug.replace(/-/g, ' '),
  )
  return {
    slug: p.slug,
    title: p.title,
    h1: `Convert ${p.from.plural} to ${p.to.plural}`,
    description: description(p),
    keywords,
    category: 'units',
    icon: p.quantity.icon,
    faqs: faqs(p),
    related: relatedSlugs(p),
    updated: UPDATED,
  }
}

export const unitTools: Tool[] = UNIT_PAIRS.map(tool)
