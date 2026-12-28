/**
 * The filter field of a long category page: hides the tools whose name and description do not
 * have all the words that were typed. It reads the page itself, so it needs no search index and
 * works in the language of the page.
 */
import { t } from '@/lib/i18n/text'
import { normalize } from '@/lib/search/text'

export function initListFilter(root: HTMLElement): void {
  const input = root.querySelector<HTMLInputElement>('[data-list-filter]')
  const status = root.querySelector<HTMLElement>('[data-list-status]')
  const empty = root.querySelector<HTMLAnchorElement>('[data-list-empty]')
  const items = [...root.querySelectorAll<HTMLElement>('[data-list-item]')].map((el) => ({ el, text: normalize(`${el.textContent} ${el.dataset.listItem}`) }))
  if (!input || !status || !empty) return

  const apply = () => {
    const words = normalize(input.value).split(/\s+/).filter(Boolean)
    let shown = 0
    for (const { el, text } of items) {
      const on = words.every((w) => text.includes(w))
      el.hidden = !on
      if (on) shown++
    }
    status.textContent = words.length ? t('{0} of {1} tools', shown, items.length) : ''
    empty.hidden = shown > 0
    empty.search = `?q=${encodeURIComponent(input.value.trim())}`
  }
  input.addEventListener('input', apply)
  // The browser restores the field when the visitor comes back to the page.
  if (input.value) apply()
}
