import { useCallback, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useDebouncedValue } from '@/hooks'
import { countOf } from '@/lib/i18n/count'
import { NumberField, Pick, Toggle } from '../device/ui'
import { SegmentedField } from '../generators/GenUi'
import { shuffle } from '../generators/randomlib'
import type { BingoKind } from './bingo'
import { bingoPdf, cellsOf, makeCards } from './bingo'
import { PAPERS } from './paper'
import { PdfPane, usePaper, usePdf } from './PdfPane'

const SAMPLE = ['You are on mute', 'Can you see my screen?', 'A dog barks', 'Sorry, I was late', 'Let us take this offline', 'Someone eats', 'Frozen face', 'Next slide, please', 'A child walks in', 'Quick question', 'Synergy', 'Can everyone hear me?', 'I have a hard stop', 'Echo', 'Coffee cup on camera', 'Any other business?', 'Virtual background', 'Circle back', 'Wrong link', 'Two people talk at once', 'Low battery', 'Deep dive', 'Doorbell rings', 'Someone leaves early', 'You go first', 'The recording has started']

export default function BingoCardGenerator() {
  const [kind, setKind] = useState<BingoKind>('numbers')
  const [size, setSize] = useState<'3' | '4' | '5'>('5')
  const [text, setText] = useState(SAMPLE.join('\n'))
  const [title, setTitle] = useState('Bingo')
  const [free, setFree] = useState(true)
  const [freeText, setFreeText] = useState('FREE')
  const [count, setCount] = useState(10)
  const [perPage, setPerPage] = useState<'1' | '2' | '4'>('1')
  const [seed, setSeed] = useState(0)
  const [paper, setPaper] = usePaper()

  const typed = useDebouncedValue(text, 400)
  const look = useDebouncedValue(useMemo(() => ({ title, freeText }), [title, freeText]), 400)
  const words = useMemo(() => [...new Set(typed.split('\n').map((w) => w.trim()).filter(Boolean))], [typed])
  const n = Number(size) as 3 | 4 | 5
  const need = cellsOf({ size: n, free })
  const short = kind === 'words' && words.length < need

  // The cards change only with their content, not with the title or the paper.
  const cards = useMemo(() => {
    void seed
    return () => makeCards({ kind, size: n, count, free: free && n !== 4, words }, shuffle)
  }, [kind, n, count, free, words, seed])
  const made = useMemo(() => {
    let done: ReturnType<typeof makeCards> | null = null
    return () => (done ??= cards())
  }, [cards])
  const build = useCallback(async () => bingoPdf(made(), kind, { title: look.title, freeText: look.freeText, paper, perPage: Number(perPage) as 1 | 2 | 4, number: 'Card' }), [made, kind, look, paper, perPage])
  const pdf = usePdf(short ? null : build, 150)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <ToolPanel>
        <SegmentedField
          label="Cards with"
          value={kind}
          options={[
            { value: 'numbers', label: 'Numbers 1 to 75' },
            { value: 'words', label: 'My own words' },
          ]}
          onChange={(k) => {
            setKind(k)
            if (k === 'numbers') setSize('5')
          }}
        />
        {kind === 'words' ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="bingo-words">Words or phrases, one per line</Label>
              <Textarea id="bingo-words" value={text} rows={9} spellCheck={false} className="max-h-80" onChange={(e) => setText(e.target.value)} />
              <p className="text-sm text-muted-foreground" role="status">
                {short ? `These cards need ${need} different entries. You have ${words.length}.` : countOf(words.length, 'entry', 'entries')}
              </p>
            </div>
            <SegmentedField
              label="Size"
              value={size}
              options={[
                { value: '3', label: '3 × 3' },
                { value: '4', label: '4 × 4' },
                { value: '5', label: '5 × 5' },
              ]}
              onChange={setSize}
            />
          </>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor="bingo-title">Title</Label>
          <Input id="bingo-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
        </div>
        {size !== '4' ? <Toggle label="Free space in the middle" checked={free} onChange={setFree} /> : null}
        {free && size !== '4' ? (
          <div className="space-y-1.5">
            <Label htmlFor="bingo-free">Text of the free space</Label>
            <Input id="bingo-free" value={freeText} maxLength={40} onChange={(e) => setFreeText(e.target.value)} />
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Number of cards" value={count} min={1} max={300} onChange={(v) => setCount(Math.round(v))} />
          <Pick label="Paper" value={paper} options={PAPERS} onChange={setPaper} />
        </div>
        <SegmentedField
          label="Cards per page"
          value={perPage}
          options={[
            { value: '1', label: '1' },
            { value: '2', label: '2' },
            { value: '4', label: '4' },
          ]}
          onChange={setPerPage}
        />
      </ToolPanel>
      <ToolPanel>
        {short ? (
          <p className="text-sm text-muted-foreground">Add more words to see the cards.</p>
        ) : (
          <PdfPane state={pdf} filename="bingo-cards.pdf">
            <Button type="button" variant="outline" onClick={() => setSeed(seed + 1)}>
              <RefreshCw aria-hidden="true" />
              New cards
            </Button>
          </PdfPane>
        )}
      </ToolPanel>
    </div>
  )
}
