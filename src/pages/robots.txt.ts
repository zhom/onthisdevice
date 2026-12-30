import type { APIRoute } from 'astro'
import { BLOG_URL } from '@/lib/site'

export const prerender = true

/** AI search, assistants and coding agents, by name: some of them look for their own rule. */
const AI_AGENTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
  'Bingbot',
  'Meta-ExternalAgent',
  'Meta-ExternalFetcher',
  'MistralAI-User',
  'DuckAssistBot',
  'Amazonbot',
  'CCBot',
]

const SITEMAP = 'https://onthisdevice.com/sitemap-index.xml'

export const GET: APIRoute = ({ site }) => {
  const sitemap = site ? new URL('/sitemap-index.xml', site).href : SITEMAP

  const body = [
    '# onthisdevice.com: every tool runs in the visitor’s browser.',
    '',
    'User-agent: *',
    'Allow: /',
    '',
    '# AI assistants and agents may read every page. Start at https://onthisdevice.com/llms.txt.',
    '# Each page is also there as markdown: add .md to its address.',
    ...AI_AGENTS.map((name) => `User-agent: ${name}`),
    'Allow: /',
    '',
    `Sitemap: ${sitemap}`,
    `Sitemap: ${new URL('/sitemap.xml', BLOG_URL).href}`,
    '',
  ].join('\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
