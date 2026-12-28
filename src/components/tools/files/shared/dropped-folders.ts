/** Files from dropped or chosen folders, with their path inside the folder. */

export interface PathFile {
  path: string
  file: File
}

const readAll = async (dir: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> => {
  const reader = dir.createReader()
  const out: FileSystemEntry[] = []
  // readEntries gives at most 100 entries for each call.
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject))
    if (batch.length === 0) return out
    out.push(...batch)
  }
}

async function walk(entry: FileSystemEntry): Promise<PathFile[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject))
    return [{ path: entry.fullPath.replace(/^\//, ''), file }]
  }
  const found: PathFile[] = []
  for (const child of await readAll(entry as FileSystemDirectoryEntry)) found.push(...(await walk(child)))
  return found
}

/** The entries of a drop when it has a folder, else null. Call it inside the drop event. */
export function folderEntries(data: DataTransfer): FileSystemEntry[] | null {
  const entries = [...data.items].map((i) => i.webkitGetAsEntry()).filter((e): e is FileSystemEntry => e !== null)
  return entries.some((e) => e.isDirectory) ? entries : null
}

export async function filesOf(entries: readonly FileSystemEntry[]): Promise<PathFile[]> {
  return (await Promise.all(entries.map(walk))).flat()
}

export const pathOf = (file: File): PathFile => ({ path: file.webkitRelativePath || file.name, file })
