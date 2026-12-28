/** Asks a language model for translations and checks the form of each answer. */
import { parseMessage } from '../../src/lib/i18n/messages.ts'

export const MODEL = 'openai/gpt-6-luna'
/** Reads the translations of the other model, and takes the texts that it cannot do. */
export const SECOND_MODEL = 'google/gemini-3.8-flash'

const VOICE = {
  es: 'Address the visitor as "tú" where an address is needed; buttons and headings use the infinitive ("Elegir archivo", "Unir PDF"). Use words that both Spain and Latin America understand.',
  pt: 'Brazilian Portuguese. Address the visitor as "você"; buttons use the infinitive or imperative that Brazilian software uses ("Escolher arquivo", "Juntar PDF"). "File" is "arquivo".',
  fr: 'Address the visitor as "vous"; buttons and tool names use the infinitive ("Choisir un fichier", "Fusionner des PDF"). Spaces before : ; ? ! are normal spaces.',
  de: 'Address the visitor as "Sie"; buttons use the infinitive at the end ("Datei auswählen", "PDF zusammenfügen"). Write compound nouns together or with a hyphen, never with a space.',
  ru: 'Address the visitor as "вы" (lowercase); buttons use the infinitive ("Выбрать файл", "Объединить PDF").',
  ar: 'Clear Modern Standard Arabic. Buttons use a verbal noun or a short imperative, one form throughout ("اختيار ملف", "دمج ملفات PDF"). Keep digits 0 to 9.',
  hi: 'Everyday Hindi in Devanagari as Indian software uses it, with common English loanwords (फ़ाइल, डाउनलोड, पेज, इमेज). Address the visitor as "आप". Keep digits 0 to 9.',
  id: 'Address the visitor as "Anda"; buttons use the base verb ("Pilih file", "Gabungkan PDF"). "File" stays "file".',
  ja: 'Polite です/ます style for sentences; buttons and tool names are short noun or verb forms (「ファイルを選択」「PDFを結合」). Half-width digits and Latin letters.',
  zh: 'Simplified Chinese for mainland readers, short and direct; use 你 only where needed. Buttons are verbs (“选择文件”, “合并 PDF”). Put a space between Chinese and Latin words or digits.',
}

const pluralForms = (locale) => new Intl.PluralRules(locale.intl).resolvedOptions().pluralCategories

export function systemPrompt(locale) {
  return `You translate a website from English to ${locale.english}. The site, onthisdevice.com, has free tools for files, photos, video, text, code and calculations that run in the visitor's browser. You are a native speaker and a software localizer: write what a good native product would say, and never translate word by word.

${VOICE[locale.code]}

Input: a JSON object. "items" maps numbers to texts. "in" says where the texts appear. "terms", if present, gives fixed translations: use them for these names.
Output: only a JSON object with the same numbers and the translations as strings. No other text.

Rules
- Tool names and headings: use the phrase that people type into a search engine for this task in this language.
- Keep every placeholder: {0}, {1} stand for values or icons, and <2>…</2> wraps a linked or emphasized part. Each one appears once, with the same number. Move them to where the sentence needs them, and keep inside <2>…</2> the words that belong there.
- Do not translate: onthisdevice, brand and product names, file formats and extensions, codecs, code, commands, units in formulas, URLs, keys such as Ctrl+V, English or Latin samples that show what a tool does.
- If the whole text is a name, a code or a symbol that stays the same in this language, return it unchanged.
- Numbers in sentences follow the language ("1,227.5" is "1.227,5" in German). Version numbers, sizes such as 100KB, times, IP addresses, page ranges, things to type and numbers inside formulas stay as they are.
- Formulas: translate the words, keep the symbols and the order.
- Keep the meaning complete: every fact, limit and warning. Add nothing. Keep it as short as the English: labels and buttons must fit the same space.
- A text can be a fragment such as "per month" or "files": translate it for the place given in "in".
- Texts of the form "# page | # pages" are plurals. Answer with a JSON string of an object with the CLDR plural categories of the language (${pluralForms(locale).join(', ')}), each with "#" for the number, for example "{\\"other\\":\\"# pages\\"}".`
}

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

/** One request that answers with a JSON object. */
export async function complete({ model, system, user, effort = 'low', key = process.env.OPENROUTER_ONTHISDEVICE_KEY, signal }) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_object' },
      reasoning: { effort },
      temperature: 0.2,
      provider: { data_collection: 'deny' },
      usage: { include: true },
    }),
    signal,
  })
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`), { status: res.status })
  const data = await res.json()
  const text = data.choices?.[0]?.message?.content ?? ''
  let json = {}
  try {
    json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    if (json.items && typeof json.items === 'object') json = json.items
  } catch {
    /* cut off or not JSON: the caller sees an empty answer */
  }
  return { json, cost: data.usage?.cost ?? 0, tokens: data.usage?.completion_tokens ?? 0 }
}

/**
 * Translates an array of texts. The answer has the same order, with undefined where the model
 * gave nothing usable.
 */
export async function ask({ locale, items, where, terms, model = MODEL, effort, signal }) {
  const user = JSON.stringify({ in: where, ...(terms && Object.keys(terms).length ? { terms } : {}), items: Object.fromEntries(items.map((t, i) => [i, t])) })
  const { json, cost, tokens } = await complete({ model, system: systemPrompt(locale), user, effort, signal })
  return { answers: items.map((_, i) => (json[i] !== null && typeof json[i] === 'object' ? JSON.stringify(json[i]) : json[i])), cost, tokens }
}
