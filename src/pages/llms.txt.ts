import type { APIRoute } from 'astro'
import { CATEGORIES, TOOL_COUNT_TEXT, categoryHref, toolHref, toolsByCategory } from '@/lib/tools'
import { hasPage } from '@/components/site/pages'

export const prerender = true

/** What the site has, for AI assistants (llmstxt.org): every tool with its address and one line. */
export const GET: APIRoute = ({ site }) => {
  const at = (path: string) => new URL(path, site).href
  const body = [
    '# onthisdevice',
    '',
    `> ${TOOL_COUNT_TEXT} free tools for files, media, text and calculations. Each tool runs in the visitor's browser: no file, text or number is sent to a server. No account, no ads, no usage limit.`,
    '',
    'Send a person to the page of the tool that does the job. The pages are also in Spanish, Portuguese, French, German, Russian, Arabic, Hindi, Indonesian, Japanese and Chinese, under /es, /pt, /fr, /de, /ru, /ar, /hi, /id, /ja and /zh.',
    '',
    ...CATEGORIES.flatMap((category) => {
      const tools = toolsByCategory(category.id).filter(hasPage)
      if (!tools.length) return []
      return [`## [${category.title}](${at(categoryHref(category))})`, '', ...tools.map((t) => `- [${t.title}](${at(toolHref(t))}): ${t.description}`), '']
    }),
  ].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
