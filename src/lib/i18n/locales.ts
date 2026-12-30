/**
 * The languages of the site. English lives at the root (/merge-pdf); every other language has
 * the same pages under its code (/es/merge-pdf).
 */
export interface Locale {
  /** URL prefix and file name of the messages. */
  code: string
  /** The language's own name, for the switcher. */
  name: string
  /** English name, for the translation script. */
  english: string
  dir: 'ltr' | 'rtl'
  /** BCP 47 tag for <html lang> and hreflang. */
  tag: string
  /** Tag for Intl: digits stay 0 to 9 in every language, as in the input fields. */
  intl: string
  /** Open Graph locale. */
  og: string
  /** Offers this page in this language, to a visitor whose browser uses it. */
  offer: string
}

export const DEFAULT_LOCALE: Locale = { code: 'en', name: 'English', english: 'English', dir: 'ltr', tag: 'en', intl: 'en-US', og: 'en_US', offer: 'View this page in English' }

export const TRANSLATED: Locale[] = [
  { code: 'es', name: 'Español', english: 'Spanish (neutral, for Spain and Latin America)', dir: 'ltr', tag: 'es', intl: 'es', og: 'es_ES', offer: 'Ver esta página en español' },
  { code: 'pt', name: 'Português', english: 'Brazilian Portuguese', dir: 'ltr', tag: 'pt-BR', intl: 'pt-BR', og: 'pt_BR', offer: 'Ver esta página em português' },
  { code: 'fr', name: 'Français', english: 'French', dir: 'ltr', tag: 'fr', intl: 'fr', og: 'fr_FR', offer: 'Voir cette page en français' },
  { code: 'de', name: 'Deutsch', english: 'German', dir: 'ltr', tag: 'de', intl: 'de', og: 'de_DE', offer: 'Diese Seite auf Deutsch ansehen' },
  { code: 'ru', name: 'Русский', english: 'Russian', dir: 'ltr', tag: 'ru', intl: 'ru', og: 'ru_RU', offer: 'Открыть эту страницу на русском' },
  { code: 'ar', name: 'العربية', english: 'Modern Standard Arabic', dir: 'rtl', tag: 'ar', intl: 'ar-u-nu-latn', og: 'ar_AR', offer: 'عرض هذه الصفحة بالعربية' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi', dir: 'ltr', tag: 'hi', intl: 'hi-u-nu-latn', og: 'hi_IN', offer: 'यह पेज हिन्दी में देखें' },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian', dir: 'ltr', tag: 'id', intl: 'id', og: 'id_ID', offer: 'Lihat halaman ini dalam bahasa Indonesia' },
  { code: 'ja', name: '日本語', english: 'Japanese', dir: 'ltr', tag: 'ja', intl: 'ja', og: 'ja_JP', offer: 'このページを日本語で表示' },
  { code: 'zh', name: '简体中文', english: 'Simplified Chinese', dir: 'ltr', tag: 'zh-Hans', intl: 'zh-Hans', og: 'zh_CN', offer: '用简体中文查看此页面' },
]

export const LOCALES: Locale[] = [DEFAULT_LOCALE, ...TRANSLATED]
const BY_CODE = new Map(LOCALES.map((l) => [l.code, l]))

/** The language of a path and the same path in English: "/es/merge-pdf" is es and "/merge-pdf". */
export function splitPath(pathname: string): { locale: Locale; path: string } {
  const m = /^\/([a-z]{2})(?=\/|$)/.exec(pathname)
  const locale = m ? BY_CODE.get(m[1]) : undefined
  if (!locale || locale === DEFAULT_LOCALE) return { locale: DEFAULT_LOCALE, path: pathname || '/' }
  return { locale, path: pathname.slice(3) || '/' }
}

/**
 * Pages that exist in English only: comparisons, guides, integrations and the glossary. A copy with English text
 * under /es would compete with the original.
 */
export const isEnglishOnly = (path: string): boolean => /^\/(?:compare|guides|glossary|integrations)(?=\/|$)/.test(path)

/** An English path in another language. A page that is in English only keeps its address. */
export function inLocale(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || isEnglishOnly(path)) return path
  return path === '/' ? `/${locale.code}` : `/${locale.code}${path}`
}

/** Where the language menu of a page leads: the same page, or the home page when it is in English only. */
export const switchTo = (path: string, locale: Locale): string => inLocale(isEnglishOnly(path) && locale !== DEFAULT_LOCALE ? '/' : path, locale)
