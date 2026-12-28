import { useCallback, useMemo, useState } from 'react'
import { UserError } from '@/lib/files/jobs'
import { parseSubtitles, type Subtitles } from '@/lib/files/subtitles/format'
import { decodeText } from '@/lib/files/text/encoding'

export interface SubtitleFile {
  id: number
  name: string
  bytes: Uint8Array
}

export interface ReadFile extends SubtitleFile {
  encoding: string
  guessed: boolean
  subtitles: Subtitles | null
  error: string | null
}

let nextId = 0

/** The subtitle files in work, decoded with the found or the chosen encoding. */
export function useSubtitleFiles() {
  const [files, setFiles] = useState<SubtitleFile[]>([])
  const [encoding, setEncoding] = useState('auto')

  const read = useMemo(
    () =>
      files.map((f): ReadFile => {
        const { text, ...found } = decodeText(f.bytes, encoding === 'auto' ? undefined : encoding)
        try {
          return { ...f, ...found, subtitles: parseSubtitles(text), error: null }
        } catch (err) {
          return { ...f, ...found, subtitles: null, error: err instanceof UserError ? err.message : 'This file could not be read as subtitles.' }
        }
      }),
    [files, encoding],
  )

  const add = useCallback(async (more: File[]) => {
    const loaded = await Promise.all(more.map(async (f): Promise<SubtitleFile> => ({ id: ++nextId, name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })))
    setFiles((list) => [...list, ...loaded])
  }, [])
  const paste = useCallback((text: string) => setFiles([{ id: ++nextId, name: 'subtitles.srt', bytes: new TextEncoder().encode(text) }]), [])
  const remove = useCallback((id: number) => setFiles((list) => list.filter((f) => f.id !== id)), [])
  const clear = useCallback(() => {
    setFiles([])
    setEncoding('auto')
  }, [])

  return { files: read, encoding, setEncoding, add, paste, remove, clear }
}
