/** Checks the form of a translation: placeholders, plural forms, tags and length. */
import { parseMessage } from '../../src/lib/i18n/messages.ts'

export const pluralForms = (locale) => new Intl.PluralRules(locale.intl).resolvedOptions().pluralCategories

const placeholders = (text) => {
  const list = []
  const walk = (tokens, path) => {
    for (const t of tokens) {
      if (typeof t === 'string') continue
      list.push(`${path}${t.index}${t.inner ? '<' : ''}`)
      if (t.inner) walk(t.inner, `${path}${t.index}/`)
    }
  }
  walk(parseMessage(text), '')
  return list.sort().join(' ')
}

/** A closing tag without its opening tag stays in the text and would be shown. */
const strayTags = (text) => {
  const loose = (tokens) => tokens.some((t) => (typeof t === 'string' ? /<\/?\d+>/.test(t) : t.inner !== null && loose(t.inner)))
  return loose(parseMessage(text))
}

/** Why a translation cannot be used, or null. */
export function fault(source, target, locale) {
  if (typeof target !== 'string' || !target.trim()) return 'empty'
  if (/^# .* \| # /.test(source)) {
    try {
      const forms = JSON.parse(target)
      // "One page" and "two pages" may be words; the other forms need the number.
      // Romance languages use "many" only for round millions, and fall back to "other".
      const spare = new Set(['zero', ...(['es', 'pt', 'fr'].includes(locale.code) ? ['many'] : [])])
      const want = pluralForms(locale).filter((c) => !spare.has(c))
      return want.every((c) => typeof forms[c] === 'string' && (forms[c].includes('#') || c === 'one' || c === 'two')) ? null : `plural forms must be ${want.join(', ')}`
    } catch {
      return 'plural is not JSON'
    }
  }
  if (/^\s*\{\s*"(?:zero|one|two|few|many|other)"/.test(target)) return 'plural forms for a plain text'
  if (placeholders(source) !== placeholders(target)) return 'placeholders differ'
  if (strayTags(target) && !strayTags(source)) return 'a tag without its partner'
  const s = source.length
  if (target.length > s * 4 + 40) return 'far too long'
  if (s > 60 && target.length < s * (['ja', 'zh'].includes(locale.code) ? 0.08 : 0.2)) return 'far too short'
  return null
}
