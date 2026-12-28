/** Archives, camera and design files, subtitles, video and data files. One registry file per feature. */
import { tools as archive } from '@/lib/files/registry/archive'
import { tools as codes } from '@/lib/files/registry/codes'
import type { Tool } from './types'

export const tools: Tool[] = [...codes, ...archive]
