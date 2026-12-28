import { useEffect, useState } from 'react'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { fileExtension, formatBytes } from '@/lib/utils'

const IMAGE: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon', svg: 'image/svg+xml' }
const SOUND: Record<string, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac' }
const VIDEO: Record<string, string> = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }
const TEXT_LIMIT = 100_000

type View = { type: 'text'; text: string; cut: boolean } | { type: 'none' } | null

/** The start of a file as text, or null when it is not text. */
async function readText(blob: Blob): Promise<View> {
  const bytes = new Uint8Array(await blob.slice(0, TEXT_LIMIT).arrayBuffer())
  const cut = blob.size > TEXT_LIMIT
  if (bytes.includes(0) && !(bytes[0] === 0xff && bytes[1] === 0xfe) && !(bytes[0] === 0xfe && bytes[1] === 0xff)) return { type: 'none' }
  const label = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8'
  try {
    return { type: 'text', cut, text: new TextDecoder(label, { fatal: true }).decode(bytes, { stream: cut }) }
  } catch {
    return { type: 'text', cut, text: new TextDecoder('windows-1252').decode(bytes) }
  }
}

export function EntryPreview({ path, blob }: { path: string; blob: Blob }) {
  const ext = fileExtension(path)
  const mime = IMAGE[ext] ?? SOUND[ext] ?? VIDEO[ext]
  const [typed, setTyped] = useState<Blob | null>(null)
  const [view, setView] = useState<View>(null)
  const url = useObjectUrl(typed)

  useEffect(() => {
    let live = true
    setView(null)
    setTyped(mime ? blob.slice(0, blob.size, mime) : null)
    if (!mime) void readText(blob).then((v) => live && setView(v))
    return () => {
      live = false
    }
  }, [blob, mime])

  if (url && IMAGE[ext]) return <img src={url} alt={path} className="mx-auto max-h-96 max-w-full rounded-lg bg-muted object-contain" />
  if (url && SOUND[ext]) return <audio src={url} controls className="w-full" />
  if (url && VIDEO[ext]) return <video src={url} controls playsInline className="mx-auto max-h-96 max-w-full rounded-lg" />
  if (view?.type === 'none') return <p className="text-sm text-muted-foreground">No preview for this kind of file. Download it to open it.</p>
  if (view?.type !== 'text') return null
  return (
    <>
      <pre className="max-h-96 overflow-auto rounded-lg bg-background p-3 text-[0.8125rem] leading-relaxed">{view.text}</pre>
      {view.cut ? <p className="mt-2 text-[0.8125rem] text-muted-foreground">The preview shows the first {formatBytes(TEXT_LIMIT)}.</p> : null}
    </>
  )
}
