/** Writes files into a folder that the visitor picks. Chrome and Edge have this; Safari and Firefox do not. */

interface PickerWindow {
  showDirectoryPicker?: (options: { mode: 'readwrite'; id?: string }) => Promise<FileSystemDirectoryHandle>
}

export const canSaveToFolder = (): boolean => typeof window !== 'undefined' && typeof (window as PickerWindow).showDirectoryPicker === 'function'

/** The chosen folder, or null when the visitor closed the dialog. */
export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return (await (window as PickerWindow).showDirectoryPicker?.({ mode: 'readwrite', id: 'extract' })) ?? null
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return null
    throw err
  }
}

/** Writes `blob` at the relative `path`, and makes the folders on the way. */
export async function writeInto(root: FileSystemDirectoryHandle, path: string, blob: Blob | null): Promise<void> {
  const parts = path.split('/').filter(Boolean)
  const name = blob ? parts.pop() : undefined
  let dir = root
  for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true })
  if (!blob || !name) return
  const handle = await dir.getFileHandle(name, { create: true })
  await blob.stream().pipeTo(await handle.createWritable())
}
