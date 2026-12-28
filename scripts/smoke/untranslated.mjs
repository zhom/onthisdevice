/**
 * Finds interface texts without a translation, for pages in a language with its own script. The
 * lookup in src/lib/i18n/text.ts puts each text without a message in a set, if there is one.
 * Both functions run in the page.
 */
export function recordUntranslated() {
  globalThis.__otdUnsaid = new Set()
}

/** Texts in Latin letters only, with a real word: the others are numbers, codes or already translated. */
export function untranslated() {
  return [...(globalThis.__otdUnsaid ?? [])].filter((s) => s.length < 400 && /(?<![\p{L}\d_./@-])\p{L}?\p{Ll}{2,}(?![\p{L}\d_/@(]|[.-]\p{L})/u.test(s) && !/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Common}\p{Script=Inherited}]/u.test(s))
}
