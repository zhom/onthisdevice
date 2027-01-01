/** The help texts, made from the definitions of the tools. */
import { TOOLS } from './catalog'
import { GROUPS, type FileTool, type Group, type Option } from './tool'

export const SITE = 'https://onthisdevice.com'

const GROUP_TITLES: Record<Group, string> = {
  pdf: 'PDF',
  image: 'Images',
  document: 'Documents',
  data: 'Tables and data',
  privacy: 'Privacy',
  archive: 'Archives and encryption',
  media: 'Audio, video and subtitles',
  code: 'QR codes and barcodes',
}

const width = (rows: readonly (readonly [string, string])[]): number => Math.min(34, Math.max(...rows.map(([left]) => left.length)))
const table = (rows: readonly (readonly [string, string])[]): string => {
  const w = width(rows)
  return rows.map(([left, right]) => `  ${left.padEnd(w)}  ${right}`).join('\n')
}

export function listText(tools: readonly FileTool[]): string {
  return GROUPS.flatMap((group) => {
    const own = tools.filter((t) => t.group === group)
    return own.length ? [`${GROUP_TITLES[group]}\n${table(own.map((t) => [t.name, t.about] as const))}`] : []
  }).join('\n\n')
}

export function mainHelp(version: string): string {
  return `onthisdevice ${version}
File tools that run on your computer. Nothing is uploaded.

Usage
  onthisdevice <tool> <files...> [options]
  onthisdevice list [words]       Find a tool
  onthisdevice help <tool>        Show the options of a tool
  onthisdevice mcp                Start the MCP server for AI assistants

Options for every tool
  -o, --output <file or folder>   Where the result goes. Without it, next to the first input.
                                  - is standard output, and - as a file is standard input
  -f, --force                     Replace files that exist
      --json                      Print the result as JSON
  -q, --quiet                     Print paths and errors only

Examples
  onthisdevice merge-pdf a.pdf b.pdf -o all.pdf
  onthisdevice png-to-webp *.png --quality 80 -o web/
  onthisdevice pdf-to-text report.pdf

Tools
${listText(TOOLS)}

${SITE} has these tools and over 1,200 more in the browser.
`
}

function placeholder(option: Option): string {
  switch (option.type) {
    case 'flag':
      return ''
    case 'choice':
      return ` <${option.values.length > 5 ? 'format' : option.values.join('|')}>`
    case 'number':
      return ' <number>'
    case 'list':
      return ' <text>'
    case 'text':
      return ` <${option.example ?? 'text'}>`
  }
}

export function optionText(option: Option): string {
  const parts = [option.about]
  if (option.type === 'choice' && option.values.length > 5) parts.push(`One of ${option.values.join(', ')}.`)
  if (option.type === 'list') parts.push('You can give it more than once.')
  if (option.type === 'text' && option.env) parts.push(`Or set ${option.env}.`)
  if (option.type !== 'flag' && 'default' in option && option.default !== undefined) parts.push(`Default: ${option.default}.`)
  return parts.join(' ')
}

export function toolHelp(tool: FileTool): string {
  const files = tool.max === 0 ? '' : tool.max === 1 ? ' <file>' : ' <files...>'
  const options = Object.entries(tool.options).map(([name, option]) => [`--${name}${placeholder(option)}`, optionText(option)] as const)
  return `${tool.name}: ${tool.about}

Usage
  onthisdevice ${tool.name}${files}${options.length ? ' [options]' : ''}
${tool.max === 0 ? '' : `\nFiles\n  ${tool.accepts.length ? tool.accepts.map((e) => `.${e}`).join(' ') : 'Any file'}${tool.takes === 'each' && tool.max !== 1 ? '\n  Several files are done one after the other.' : ''}\n`}${options.length ? `\nOptions\n${table(options)}\n` : ''}
In the browser: ${SITE}/${tool.name}
`
}
