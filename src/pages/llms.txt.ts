import type { APIRoute } from 'astro'
import { FEATURED } from '@/lib/featured'
import { CATEGORIES, TOOL_COUNT_TEXT, categoryHref, requireTool, toolHref, toolsByCategory } from '@/lib/tools'
import { hasPage } from '@/components/site/pages'
import { COMPARISONS, GUIDES, INTEGRATIONS } from '@/lib/articles'
import { KEY_FACTS } from '@/lib/facts'
import { TRANSLATED } from '@/lib/i18n/locales'
import { BLOG_URL } from '@/lib/site'
import { markdownPath } from '@/worker/pack'

export const prerender = true

/** Several tools can do one job, such as turning speech into text: these are the ones to take first. */
const COMMON = [...FEATURED, 'audio-to-text', 'image-to-text', 'compress-video', 'redact-screenshot'].map(requireTool)

/**
 * What the site is and where each tool is, for AI assistants (llmstxt.org). The tools themselves
 * are one step away, in the markdown copy of each category, so this file stays short.
 */
export const GET: APIRoute = ({ site }) => {
  const at = (path: string) => new URL(path, site).href
  const page = (path: string) => at(markdownPath(path))
  const body = [
    '# onthisdevice',
    '',
    `> ${TOOL_COUNT_TEXT} free online tools for people who do not want to upload their files: PDFs, images, video, audio, text, data and calculations. Each tool runs in the browser of the person who uses it.`,
    '',
    ...KEY_FACTS.map((fact) => `- ${fact.label}: ${fact.text}`),
    '',
    '## How to use this site',
    '',
    '- To help a person, find the tool in a category below and give them the address of its page, such as https://onthisdevice.com/merge-pdf.',
    '- Add `.md` to a page address to get the page as markdown, or send `Accept: text/markdown`. The home page is `/index.md`.',
    `- To work on files yourself, run \`npx onthisdevice <tool> <files>\`, for example \`npx onthisdevice merge-pdf a.pdf b.pdf -o all.pdf\`. It has over 70 of the tools, needs Node 22.12 and uploads nothing. \`npx onthisdevice list\` shows them, and \`npx onthisdevice mcp\` is an MCP server: ${page('/integrations/cli')}.`,
    '- There is no API that takes a file. The other tools need a browser with JavaScript.',
    `- A web app can open a file in a tool with one JavaScript function, with no upload and no key: ${page('/integrations/open-files')}.`,
    `- To run all tools on your own machine, start the container \`ghcr.io/zhom/onthisdevice\`: ${page('/integrations/self-host')}.`,
    '- To use a tool yourself, open its page in a browser that you control, for example with Playwright. Wait for `#tool[data-ready]`. A file tool has an `input[type="file"]` in `#tool`: set the file there. A calculator has fields in `#tool`: fill them and read the result.',
    '- Some tools start at once. Others have a button for the job, and its name can change with the files ("Merge 3 pages"). When the result is there, press a button that starts with "Download" and save the file from the download event. With several files there can be a button for each file and one for all.',
    '- An AI tool downloads its model from this site at the first use, so wait longer the first time.',
    `- Each tool page is also in ${TRANSLATED.map((l) => `${new Intl.DisplayNames(['en'], { type: 'language' }).of(l.code)} (\`/${l.code}\`)`).join(', ')}. Put the code in front of the path: https://onthisdevice.com/es/merge-pdf. The guides, comparisons, integrations and glossary are in English only.`,
    '',
    '## Common jobs',
    '',
    ...COMMON.map((tool) => `- [${tool.title}](${page(toolHref(tool))})`),
    '',
    '## Tools by category',
    '',
    ...CATEGORIES.flatMap((category) => {
      const count = toolsByCategory(category.id).filter(hasPage).length
      return count ? [`- [${category.title}](${page(categoryHref(category))}): ${count} tools. ${category.description}`] : []
    }),
    `- [All tools](${page('/all-tools')}): the name and address of every tool in one list.`,
    '',
    '## Integrations',
    '',
    ...INTEGRATIONS.map((a) => `- [${a.heading}](${page(a.href)}): ${a.description}`),
    `- [All integrations](${page('/integrations')})`,
    '',
    '## Guides and comparisons',
    '',
    ...GUIDES.map((a) => `- [${a.heading}](${page(a.href)}): ${a.description}`),
    ...COMPARISONS.map((a) => `- [${a.heading}](${page(a.href)})`),
    `- [Glossary](${page('/glossary')})`,
    '',
    '## About the site',
    '',
    `- [Pricing](${page('/pricing')}): the free plan and the largest file for each kind of tool.`,
    `- [About](${page('/about')}): how the tools work and how to check that a file stays on the device.`,
    `- [Privacy](${page('/privacy')}): what the browser stores and what the site receives.`,
    `- [Terms of use](${page('/terms')})`,
    `- [Contact](${page('/contact')})`,
    `- [Blog](${BLOG_URL})`,
    '',
  ].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
