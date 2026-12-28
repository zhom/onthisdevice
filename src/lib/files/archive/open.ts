/** Opens an archive by its content. The file extension only helps with the name of a .gz file. */
import { UserError } from '../jobs'
import { readRange } from './chunks'
import { cleanName } from './names'
import { gunzip, gzipName, isTarHeader, openTar } from './tar-read'
import type { OpenArchive } from './types'
import { openZip } from './zip-read'

const starts = (head: Uint8Array, ...bytes: number[]) => bytes.every((b, i) => head[i] === b)

export async function openArchive(file: Blob, name: string, onProgress?: (fraction: number) => void): Promise<OpenArchive> {
  const head = await readRange(file, 0, 1024)
  if (starts(head, 0x1f, 0x8b)) {
    const inner = await gunzip(file, onProgress)
    if (isTarHeader(await readRange(inner, 0, 512))) return openTar(inner, file.size, 'tar.gz')
    const path = cleanName(gzipName(head) ?? (name.replace(/\.gz$/i, '') || 'file')).path.split('/').pop() ?? 'file'
    return {
      info: { format: 'gz', totalSize: inner.size, notices: [], entries: [{ id: 0, path, isDir: false, size: inner.size, packedSize: file.size, modified: 0, blocked: null }] },
      extract: async () => inner,
    }
  }
  if (isTarHeader(head)) return openTar(file)
  if (starts(head, 0x52, 0x61, 0x72, 0x21)) throw new UserError('This is a RAR file. The page opens ZIP, TAR, TAR.GZ and GZ. Use 7-Zip, The Unarchiver or a similar program for RAR.')
  if (starts(head, 0x37, 0x7a, 0xbc, 0xaf)) throw new UserError('This is a 7z file. The page opens ZIP, TAR, TAR.GZ and GZ. Use 7-Zip, The Unarchiver or a similar program for 7z.')
  if (starts(head, 0xfd, 0x37, 0x7a, 0x58) || starts(head, 0x42, 0x5a, 0x68) || starts(head, 0x28, 0xb5, 0x2f, 0xfd)) throw new UserError('This file uses XZ, BZIP2 or Zstandard compression. The page opens ZIP, TAR, TAR.GZ and GZ.')
  return openZip(file)
}
