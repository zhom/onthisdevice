/** What the header menus show: the groups, their categories and a few tools of each. */
import { CATEGORIES, GROUPS, categoryHref, toolsByCategory } from '@/lib/tools'
import { hasPage } from './pages'

export interface NavCategory {
  id: string
  title: string
  href: string
  count: number
  tools: { slug: string; title: string }[]
}
export interface NavGroup {
  id: string
  title: string
  categories: NavCategory[]
}

const NAV_TOOL_LIMIT = 8
export const NAV_GROUPS: NavGroup[] = GROUPS.map((group) => {
  const members = CATEGORIES.filter((c) => c.group === group.id)
  // A group with one category shows more of its tools, in columns; a group with many shows fewer,
  // so its menu fits on a laptop screen.
  const limit = members.length === 1 ? NAV_TOOL_LIMIT * 2 : members.length > 3 ? 5 : NAV_TOOL_LIMIT
  const categories: NavCategory[] = members.map((c) => {
    const tools = toolsByCategory(c.id).filter(hasPage)
    const popular = tools.filter((t) => t.popular)
    const rest = tools.filter((t) => !t.popular)
    return {
      id: c.id,
      title: c.title,
      href: categoryHref(c),
      count: tools.length,
      tools: [...popular, ...rest].slice(0, limit).map((t) => ({ slug: t.slug, title: t.title })),
    }
  })
  return { id: group.id, title: group.title, categories: categories.filter((c) => c.count > 0) }
}).filter((g) => g.categories.length > 0)
