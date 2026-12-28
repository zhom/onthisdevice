import { l } from '@/lib/i18n/text'

const known = new Map<string, Intl.DisplayNames>()

/** Name of a country, currency or language in the language of the page, or the code itself. */
export function nameOf(type: 'currency' | 'language' | 'region', code: string): string {
  const key = `${type} ${l()}`
  try {
    let names = known.get(key)
    if (!names) known.set(key, (names = new Intl.DisplayNames([l()], { type })))
    return names.of(code) ?? code
  } catch {
    return code
  }
}
