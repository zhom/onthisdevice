export type ArchiveFormat = 'zip' | 'tar' | 'tar.gz' | 'gz'

export interface ArchiveEntry {
  id: number
  /** Safe relative path. Folders end with "/". */
  path: string
  isDir: boolean
  size: number
  packedSize: number
  /** Milliseconds since 1970, or 0 when the archive does not say. */
  modified: number
  /** Why this entry cannot be taken out, or null. */
  blocked: null | 'encrypted' | 'method' | 'link'
}

/** What to tell the visitor before anything is taken out. */
export type ArchiveNotice = 'renamed' | 'encrypted' | 'large' | 'truncated'

export interface ArchiveInfo {
  format: ArchiveFormat
  entries: ArchiveEntry[]
  /** Sum of the unpacked sizes. */
  totalSize: number
  notices: ArchiveNotice[]
}

export interface OpenArchive {
  info: ArchiveInfo
  extract(id: number, onBytes?: (done: number) => void): Promise<Blob>
}

/** Above this size and ratio, the page asks before it unpacks everything. */
export const LARGE_TOTAL = 2 * 1024 ** 3
export const HIGH_RATIO = 100

export function isLarge(totalSize: number, packedSize: number): boolean {
  return totalSize > LARGE_TOTAL || (totalSize > 100 * 1024 ** 2 && totalSize / Math.max(1, packedSize) > HIGH_RATIO)
}
