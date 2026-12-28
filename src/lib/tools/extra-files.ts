/** Archives, camera and design files, subtitles, video and data files. One registry file per feature. */
import { tools as archive } from '@/lib/files/registry/archive'
import { tools as codes } from '@/lib/files/registry/codes'
import { tools as crypt } from '@/lib/files/registry/crypt'
import type { Tool } from './types'

export const tools: Tool[] = [...codes, ...archive, ...crypt]
