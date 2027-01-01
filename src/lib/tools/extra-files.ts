/** Archives, camera and design files, subtitles, video and data files. One registry file per feature. */
import { tools as archive } from '@/lib/files/registry/archive'
import { tools as camera } from '@/lib/files/registry/camera'
import { tools as codes } from '@/lib/files/registry/codes'
import { tools as crypt } from '@/lib/files/registry/crypt'
import { tools as pdf } from '@/lib/files/registry/pdf'
import { tools as pdfTools } from '@/lib/files/registry/pdf-tools'
import { tools as video } from '@/lib/files/registry/video'
import { tools as media } from '@/lib/files/registry/media'
import { tools as subtitles } from '@/lib/files/registry/subtitles'
import { tools as csv } from '@/lib/files/registry/csv'
import { tools as har } from '@/lib/files/registry/har'
import { tools as image } from '@/lib/files/registry/image'
import type { Tool } from './types'

export const tools: Tool[] = [...codes, ...archive, ...crypt, ...pdf, ...pdfTools, ...camera, ...video, ...media, ...subtitles, ...csv, ...har, ...image]
