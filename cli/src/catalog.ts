/** All tools, and the other names that the site uses for them, such as png-to-webp or compress-pdf-to-1mb. */
import { FORMATS } from '@/lib/convert/image/formats'
import { MEDIA } from '@/lib/convert/media/formats'
import { archiveTools } from './tools/archive'
import { codeTools } from './tools/codes'
import { dataTools } from './tools/data'
import { documentTools } from './tools/documents'
import { imageTools } from './tools/images'
import { mediaTools } from './tools/media'
import { pdfConvertTools } from './tools/pdf-convert'
import { pdfEditTools } from './tools/pdf-edit'
import { pdfPageTools } from './tools/pdf-pages'
import { privacyTools } from './tools/privacy'
import { subtitleTools } from './tools/subtitles'
import type { FileTool } from './tool'

export const TOOLS: readonly FileTool[] = [
  ...pdfPageTools,
  ...pdfEditTools,
  ...pdfConvertTools,
  ...imageTools,
  ...documentTools,
  ...dataTools,
  ...privacyTools,
  ...archiveTools,
  ...mediaTools,
  ...subtitleTools,
  ...codeTools,
]

export const TOOL_BY_NAME: ReadonlyMap<string, FileTool> = new Map(TOOLS.map((t) => [t.name, t]))

export interface Match {
  tool: FileTool
  /** Options that the name itself gives. */
  preset: Record<string, unknown>
}

const isKey = <T extends object>(object: T, key: string): key is Extract<keyof T, string> => Object.hasOwn(object, key)

function pairOf(name: string): { tool: string; preset: Record<string, unknown> } | null {
  const size = /^(compress-(?:pdf|image|jpeg|png|video))-to-(\d+[km]b)$/.exec(name)
  if (size) return { tool: size[1].replace(/jpeg|png/, 'image'), preset: { size: size[2] } }
  const pair = /^([a-z0-9]+)-to-([a-z0-9]+)$/.exec(name)
  if (!pair) return null
  const [, from, to] = pair
  if (from === 'pdf') return null
  if (isKey(FORMATS, from) && to === 'pdf') return { tool: 'images-to-pdf', preset: {} }
  if ((isKey(FORMATS, from) || from === 'image') && isKey(FORMATS, to)) return { tool: 'image-converter', preset: { to } }
  if ((isKey(MEDIA, from) || from === 'video') && isKey(MEDIA, to)) return { tool: MEDIA[to].kind === 'audio' ? 'audio-converter' : 'video-converter', preset: { to } }
  return null
}

export function findTool(name: string): Match | null {
  const tool = TOOL_BY_NAME.get(name)
  if (tool) return { tool, preset: {} }
  const pair = pairOf(name)
  const target = pair && TOOL_BY_NAME.get(pair.tool)
  return pair && target ? { tool: target, preset: pair.preset } : null
}

/** Tools whose name or sentence has all the words. */
export function searchTools(words: readonly string[]): FileTool[] {
  const wanted = words.map((w) => w.toLowerCase())
  return TOOLS.filter((t) => {
    const text = `${t.name.replaceAll('-', ' ')} ${t.name} ${t.group} ${t.about} ${t.accepts.join(' ')}`.toLowerCase()
    return wanted.every((w) => text.includes(w))
  })
}
