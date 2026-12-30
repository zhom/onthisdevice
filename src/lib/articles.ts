/** The English texts in src/content: guides, comparisons, integrations and the notes on single tools. */
import type { MarkdownInstance } from 'astro'

interface Front {
  heading: string
  description: string
  tools: string[]
}
export interface Article {
  href: string
  heading: string
  description: string
  tools: string[]
}

const read = (section: string, files: Record<string, MarkdownInstance<Front>>): Article[] =>
  Object.entries(files)
    .map(([file, { frontmatter: { heading, description, tools } }]) => ({ href: `/${section}/${file.slice(file.lastIndexOf('/') + 1, -'.md'.length)}`, heading, description, tools }))
    .sort((a, b) => a.heading.localeCompare(b.heading))

export const GUIDES = read('guides', import.meta.glob<MarkdownInstance<Front>>('/src/content/guides/*.md', { eager: true }))
export const COMPARISONS = read('compare', import.meta.glob<MarkdownInstance<Front>>('/src/content/compare/*.md', { eager: true }))
export const INTEGRATIONS = read('integrations', import.meta.glob<MarkdownInstance<Front>>('/src/content/integrations/*.md', { eager: true }))

/** What to read next on a tool page: guides first, then integrations and comparisons. */
export const articlesFor = (slug: string): Article[] => [...GUIDES, ...INTEGRATIONS, ...COMPARISONS].filter((a) => a.tools.includes(slug)).slice(0, 5)

/** What to read next on a category page: the articles that use most of its tools. */
export function articlesAbout(slugs: string[]): Article[] {
  const own = new Set(slugs)
  return [...GUIDES, ...INTEGRATIONS, ...COMPARISONS]
    .map((article) => ({ article, uses: article.tools.filter((t) => own.has(t)).length }))
    .filter(({ uses }) => uses > 1)
    .sort((a, b) => b.uses - a.uses)
    .slice(0, 6)
    .map(({ article }) => article)
}

const NOTES = import.meta.glob<MarkdownInstance<Record<string, never>>>('/src/content/tools/*.md', { eager: true })
/** Advice about one tool that no other page has. Tools that share a page template need it most. */
export const notesFor = (slug: string) => NOTES[`/src/content/tools/${slug}.md`]?.Content
