import { useMemo, useState } from 'react'
import { CopyButton } from '@/components/shared/CopyButton'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { countOf } from '@/lib/i18n/count'
import { cn } from '@/lib/utils'
import { NumberField, Pick } from '../device/ui'
import type { CommentId, StyleId } from './asciiart'
import { STYLES, asComment, asciiArt, drawable } from './asciiart'

const COMMENT_KINDS: { value: CommentId; label: string }[] = [
  { value: 'none', label: 'Nothing around it' },
  { value: 'slashes', label: '// for C, JavaScript, Go, Rust' },
  { value: 'hash', label: '# for Python, shell, YAML' },
  { value: 'block', label: '/* */ block comment' },
  { value: 'html', label: '<!-- --> for HTML' },
]

export default function TextToAsciiArt() {
  const [text, setText] = useState('Hello')
  const [style, setStyle] = useState<StyleId>('block')
  const [width, setWidth] = useState(100)
  const [comment, setComment] = useState<CommentId>('none')

  const { text: plain, missing } = useMemo(() => drawable(text.slice(0, 400)), [text])
  const art = useMemo(() => (plain.trim() ? asComment(asciiArt(plain, style, width), comment) : ''), [plain, style, width, comment])
  const samples = useMemo(() => {
    const word = [...plain.trim().split(/\s+/)[0]].slice(0, 4).join('') || 'Abc'
    return STYLES.map((s) => ({ ...s, art: asciiArt(word, s.value) }))
  }, [plain])
  const lines = art.split('\n')
  const cols = Math.max(0, ...lines.map((l) => [...l].length))
  const blob = useMemo(() => (art ? new Blob([`${art}\n`], { type: 'text/plain;charset=utf-8' }) : null), [art])

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="space-y-1.5">
          <Label htmlFor="art-text">Your text</Label>
          <Textarea id="art-text" rows={2} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} />
          {missing.length ? (
            <p className="text-sm" role="status">
              The font has no picture for these characters, so they are left out: <span translate="no">{missing.join(' ')}</span>
            </p>
          ) : null}
        </div>
        <pre className="max-h-[32rem] min-h-40 overflow-auto rounded-lg bg-background p-4 font-mono text-[11px] leading-[1.15] sm:text-[13px]" dir="ltr" data-art>
          {art}
        </pre>
        <div className="flex flex-wrap items-center gap-3">
          <CopyButton value={art} label="Copy" variant="default" size="default" />
          <DownloadButton blob={blob} filename="ascii-art.txt" label="Download TXT" variant="outline" />
          {art ? (
            <p className="num text-sm text-muted-foreground">
              {countOf(cols, 'column', 'columns')}, {countOf(lines.length, 'line', 'lines')}
            </p>
          ) : null}
        </div>
      </ToolPanel>

      <ToolPanel title="Style">
        <div role="radiogroup" aria-label="Style" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {samples.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={style === s.value}
              onClick={() => setStyle(s.value)}
              className={cn('flex min-w-0 cursor-pointer flex-col justify-between gap-3 overflow-hidden rounded-lg p-3 text-start outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring', style === s.value ? 'bg-foreground text-background' : 'bg-background text-foreground')}
            >
              <span className="block overflow-hidden font-mono text-[5px] leading-[1.15] whitespace-pre" dir="ltr" aria-hidden="true" translate="no">
                {s.art}
              </span>
              <span className="text-sm font-[620]">{s.label}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{STYLES.find((s) => s.value === style)?.hint}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Longest line" unit="columns" value={width} min={20} max={1000} onChange={(v) => setWidth(Math.round(v))} />
          <Pick label="As a comment" value={comment} options={COMMENT_KINDS} onChange={setComment} />
        </div>
      </ToolPanel>
    </div>
  )
}
