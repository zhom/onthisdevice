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

/** The articles about a tool, closest first: an article names its main tools first. */
const about = (articles: Article[], slug: string, max: number): Article[] =>
  articles
    .filter((a) => a.tools.includes(slug))
    .sort((a, b) => a.tools.indexOf(slug) - b.tools.indexOf(slug))
    .slice(0, max)

/** What to read next on a tool page. Each kind has its own places, so none pushes out another. */
export const articlesFor = (slug: string): Article[] => [...about(GUIDES, slug, 2), ...about(COMPARISONS, slug, 3), ...about(INTEGRATIONS, slug, 3)]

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
