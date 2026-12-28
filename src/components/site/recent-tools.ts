/**
 * The home page's quick links: for a visitor who has used tools here before, the last ones they
 * opened (from this browser's own history) take the place of the popular ones.
 */
import { t } from '@/lib/i18n/text'
import { loadSearcher } from '@/lib/search/load'
import { readRecents } from '@/lib/search/usage'

const MIN = 2
const MAX = 6

export function showRecentTools(list: HTMLElement): void {
  const slugs = readRecents()
  if (slugs.length < MIN) return
  loadSearcher()
    .then((searcher) => {
      const tools = slugs.map((slug) => searcher.bySlug.get(slug)).filter((tool) => tool !== undefined)
      const [label, ...items] = list.children
      if (tools.length < MIN || !label || !items.length) return
      label.textContent = t('Recent:')
      list.ariaLabel = t('Recent tools')
      const row = (i: number) => (items[i] ?? items[0]).cloneNode(true) as HTMLElement
      const next = tools.slice(0, MAX).map((tool, i) => {
        const item = row(i)
        const link = item.querySelector('a')!
        link.href = tool.href
        link.textContent = tool.title
        return item
      })
      list.replaceChildren(label, ...next)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      next.forEach((item, i) =>
        item.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 30, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }),
      )
    })
    .catch(() => {
      /* offline before the first search: the popular links stay */
    })
}
