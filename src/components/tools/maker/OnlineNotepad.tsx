import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FilePlus2, FolderOpen, Trash2, TriangleAlert } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { countOf } from '@/lib/i18n/count'
import { randomUuid } from '@/lib/search/answers/uuid'
import { cn, downloadBlob } from '@/lib/utils'
import { Kbd, Toggle } from '../device/ui'

interface Note {
  id: string
  text: string
  at: number
}
const KEY = 'otd:notepad'
const fresh = (): Note => ({ id: randomUuid(), text: '', at: Date.now() })
const nameOf = (n: Note) => n.text.trim().split('\n')[0].trim().slice(0, 40)

/** Notes of another tab win when they are newer; a note that only one side has stays. */
export function mergeNotes(mine: readonly Note[], other: readonly Note[]): Note[] {
  const by = new Map(mine.map((n) => [n.id, n]))
  return other.map((n) => {
    const m = by.get(n.id)
    return m && m.at > n.at ? m : n
  })
}

export default function OnlineNotepad() {
  const [notes, setNotes] = useState<Note[]>([])
  const [active, setActive] = useState('')
  const [state, setState] = useState<'saved' | 'saving' | 'failed'>('saved')
  const [asking, setAsking] = useState<'one' | 'all' | null>(null)
  const [spell, setSpell] = useState(true)
  const [mono, setMono] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const timer = useRef(0)
  const live = useRef<Note[]>([])
  live.current = notes

  const write = useCallback((list: Note[]) => {
    try {
      const keep = list.filter((n) => n.text)
      if (keep.length) localStorage.setItem(KEY, JSON.stringify(keep))
      else localStorage.removeItem(KEY)
      setState('saved')
    } catch {
      setState('failed')
    }
  }, [])

  useEffect(() => {
    const read = (): Note[] => {
      try {
        const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
        return Array.isArray(v) ? v.filter((n): n is Note => typeof n === 'object' && n !== null && typeof (n as Note).id === 'string' && typeof (n as Note).text === 'string') : []
      } catch {
        return []
      }
    }
    const old = read()
    const list = old.length ? old : [fresh()]
    setNotes(list)
    setActive([...list].sort((a, b) => b.at - a.at)[0].id)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return
      const merged = mergeNotes(live.current, read())
      const next = merged.length ? merged : [fresh()]
      setNotes(next)
      setActive((a) => (next.some((n) => n.id === a) ? a : next[0].id))
    }
    // The last words are saved also when the tab closes right after them.
    const flush = () => {
      if (timer.current) {
        window.clearTimeout(timer.current)
        timer.current = 0
        write(live.current)
      }
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => {
      flush()
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', flush)
    }
  }, [write])

  const put = (list: Note[], now = false) => {
    live.current = list
    setNotes(list)
    window.clearTimeout(timer.current)
    if (now) {
      timer.current = 0
      write(list)
      return
    }
    setState('saving')
    timer.current = window.setTimeout(() => {
      timer.current = 0
      write(live.current)
    }, 350)
  }

  const note = notes.find((n) => n.id === active)
  const text = note?.text ?? ''
  const words = useMemo(() => {
    if (!text.trim()) return 0
    const Seg = Intl.Segmenter
    if (!Seg || text.length > 200_000) return text.trim().split(/\s+/).length
    let n = 0
    for (const s of new Seg(undefined, { granularity: 'word' }).segment(text)) if (s.isWordLike) n++
    return n
  }, [text])

  const add = (body = '') => {
    const n = { ...fresh(), text: body }
    put([...notes.filter((x) => x.text || x.id === active), n], true)
    setActive(n.id)
    window.setTimeout(() => field.current?.focus(), 0)
  }
  const remove = () => {
    const list = asking === 'all' ? [] : notes.filter((n) => n.id !== active)
    const next = list.length ? list : [fresh()]
    put(next, true)
    setActive(next[next.length - 1].id)
    setAsking(null)
  }
  const save = useCallback(() => {
    const n = live.current.find((x) => x.id === active)
    if (!n) return
    const name = nameOf(n).replace(/[\\/:*?"<>|]+/g, '').trim() || 'note'
    downloadBlob(new Blob([n.text], { type: 'text/plain;charset=utf-8' }), `${name}.txt`)
  }, [active])

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="flex flex-wrap items-center gap-1.5">
          {notes.map((n, i) => (
            <button
              key={n.id}
              type="button"
              aria-pressed={n.id === active}
              onClick={() => setActive(n.id)}
              className={cn('h-9 max-w-44 cursor-pointer truncate rounded-md px-3 text-sm font-[600] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring', n.id === active ? 'bg-foreground text-background' : 'bg-background text-foreground')}
            >
              {nameOf(n) ? <span translate="no">{nameOf(n)}</span> : <span>Note {i + 1}</span>}
            </button>
          ))}
          <Button type="button" variant="ghost" size="sm" className="hover:bg-background" onClick={() => add()} disabled={!text}>
            <FilePlus2 aria-hidden="true" />
            New note
          </Button>
        </div>
        <Textarea
          ref={field}
          aria-label="Your note"
          value={text}
          disabled={!note}
          spellCheck={spell}
          placeholder="Write here. The text is saved in this browser while you type."
          className={cn('field-sizing-fixed h-[max(20rem,52vh)] resize-y px-4 py-3 text-base leading-relaxed md:text-base', mono && 'font-mono')}
          onChange={(e) => put(notes.map((n) => (n.id === active ? { ...n, text: e.target.value, at: Date.now() } : n)))}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
              e.preventDefault()
              save()
            }
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-muted-foreground">
          <p className="num">
            {countOf(words, 'word', 'words')}, {countOf([...text].length, 'character', 'characters')}
          </p>
          <p role="status" data-state={state}>
            {state === 'saved' ? (text ? 'Saved in this browser' : '') : state === 'saving' ? 'Saving' : ''}
          </p>
        </div>
        {state === 'failed' ? (
          <p className="flex items-start gap-2 text-sm font-[600]" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            The browser did not save this note. Its storage is full or turned off. Download the text before you leave.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={save} disabled={!text}>
            Download TXT
          </Button>
          <CopyButton value={text} label="Copy all" size="default" />
          <input
            ref={file}
            type="file"
            accept="text/*,.txt,.md,.csv,.log"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void f.text().then((t) => add(t.replace(/\r\n/g, '\n')))
            }}
          />
          <Button type="button" variant="outline" onClick={() => file.current?.click()}>
            <FolderOpen aria-hidden="true" />
            Open a file
          </Button>
          <Button type="button" variant="outline" onClick={() => setAsking('one')} disabled={!text}>
            <Trash2 aria-hidden="true" />
            Delete note
          </Button>
          {notes.filter((n) => n.text).length > 1 ? (
            <Button type="button" variant="outline" onClick={() => setAsking('all')}>
              Delete all notes
            </Button>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-10">
          <Toggle label="Spell check" checked={spell} onChange={setSpell} />
          <Toggle label="Equal-width letters" checked={mono} onChange={setMono} />
        </div>
        <p className="hidden text-sm text-muted-foreground pointer-fine:block">
          <Kbd>Ctrl</Kbd> or <Kbd>⌘</Kbd> with <Kbd>S</Kbd> downloads the note.
        </p>
      </ToolPanel>

      <Dialog open={asking !== null} onOpenChange={(o) => !o && setAsking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{asking === 'all' ? 'Delete all notes?' : 'Delete this note?'}</DialogTitle>
            <DialogDescription>The text is removed from this browser. There is no copy anywhere else.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAsking(null)}>
              Keep
            </Button>
            <Button type="button" onClick={remove}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
