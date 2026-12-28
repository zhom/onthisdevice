import { serveJobs } from '../jobs'
import { openArchive } from './open'
import type { ArchiveInfo, OpenArchive } from './types'
import { writeZip, type ZipInput, type ZipLevel } from './zip-write'

export type ArchiveRequest = { type: 'open'; file: Blob; name: string } | { type: 'extract'; id: number } | { type: 'zip'; inputs: ZipInput[]; level: ZipLevel }
export type ArchiveResponse = { type: 'info'; info: ArchiveInfo } | { type: 'blob'; blob: Blob }

let open: OpenArchive | null = null

serveJobs<ArchiveRequest, ArchiveResponse>(async (request, report) => {
  if (request.type === 'open') {
    open = await openArchive(request.file, request.name, report)
    return { type: 'info', info: open.info }
  }
  if (request.type === 'extract') {
    if (!open) throw new Error('No archive is open')
    const size = open.info.entries[request.id]?.size ?? 0
    return { type: 'blob', blob: await open.extract(request.id, (n) => report(size > 0 ? n / size : 1)) }
  }
  return { type: 'blob', blob: await writeZip(request.inputs, request.level, report) }
})
