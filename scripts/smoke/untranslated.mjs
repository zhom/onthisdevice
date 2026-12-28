/**
 * Finds interface texts without a translation, with a pseudo language: each text that the build
 * knows gets an invisible mark at its end, so a text without the mark has no translation. The
 * words stay English, so run.mjs still finds the buttons.
 */
import { readStrings } from '../../i18n/strings.mjs'

const MARK = '\u2063'

/** For `context.addInitScript(speakPseudo, knownTexts())`: src/lib/i18n/text.ts then asks here. */
export const knownTexts = () => ({ known: [...readStrings().all().keys()], mark: MARK })

export function speakPseudo({ known, mark }) {
  const texts = new Set(known)
  globalThis.__otdUnsaid = new Set()
  globalThis.__otdMessages = { prefix: '', intl: 'en-US', messages: {} }
  globalThis.__otdSay = (text) => {
    if (!texts.has(text)) return undefined
    const plural = /^# (.*) \| # (.*)$/.exec(text)
    return plural ? JSON.stringify({ one: `# ${plural[1]}${mark}`, other: `# ${plural[2]}${mark}` }) : text + mark
  }
}

/** Runs in the page: the texts that were asked for and have no mark, if they hold a real word. */
export const untranslated = (mark) =>
  [...(globalThis.__otdUnsaid ?? [])].filter((s) => !s.includes(mark) && s.length < 400 && /(?<![\p{L}\d_./@-])\p{L}?\p{Ll}{2,}(?![\p{L}\d_/@(]|[.-]\p{L})/u.test(s))
export { MARK }
