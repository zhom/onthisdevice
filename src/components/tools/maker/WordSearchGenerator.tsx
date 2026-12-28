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
import { randomBelow } from '../generators/randomlib'
import { PAPERS } from './paper'
import { PdfPane, usePaper, usePdf } from './PdfPane'
import { MAX_SIZE, makePuzzle, parseWords, wordSearchPdf } from './wordsearch'

const SAMPLE = ['mountain', 'river', 'forest', 'island', 'desert', 'volcano', 'glacier', 'canyon', 'beach', 'valley', 'meadow', 'waterfall']
const MAX_WORDS = 60

export default function WordSearchGenerator() {
  const [title, setTitle] = useState('Landscapes')
  const [text, setText] = useState(SAMPLE.join('\n'))
  const [size, setSize] = useState(0)
  const [diagonal, setDiagonal] = useState(true)
  const [backward, setBackward] = useState(false)
  const [solution, setSolution] = useState(true)
  const [seed, setSeed] = useState(0)
  const [paper, setPaper] = usePaper()
  const typed = useDebouncedValue(text, 400)
  const shownTitle = useDebouncedValue(title, 400)
  const all = useMemo(() => parseWords(typed), [typed])
  const words = useMemo(() => all.slice(0, MAX_WORDS), [all])

  // The first puzzle is made in the browser only: random letters differ from the server's.
  const build = useCallback(async () => {
    void seed
    const puzzle = makePuzzle(words, { size, diagonal, backward }, randomBelow)
    setLeft(puzzle.left)
    setSide(puzzle.size)
    return wordSearchPdf(puzzle, { title: shownTitle.trim(), paper, solution, solutionTitle: '(solution)' })
  }, [words, size, diagonal, backward, shownTitle, paper, solution, seed])
  const [left, setLeft] = useState<string[]>([])
  const [side, setSide] = useState(0)
  const pdf = usePdf(words.length ? build : null, 100)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <ToolPanel>
        <div className="space-y-1.5">
          <Label htmlFor="ws-title">Title</Label>
          <Input id="ws-title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ws-words">Words, one per line</Label>
          <Textarea id="ws-words" value={text} rows={12} spellCheck={false} className="max-h-96" onChange={(e) => setText(e.target.value)} />
          <p className="text-sm text-muted-foreground" role="status">
            {all.length > MAX_WORDS ? `One puzzle holds ${MAX_WORDS} words. The rest is left out.` : countOf(words.length, 'word', 'words')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Size (0 = automatic)" value={size} min={0} max={MAX_SIZE} onChange={(v) => setSize(v === 0 ? 0 : Math.max(5, Math.round(v)))} />
          <Pick label="Paper" value={paper} options={PAPERS} onChange={setPaper} />
        </div>
        <Toggle label="Diagonal words" checked={diagonal} onChange={setDiagonal} />
        <Toggle label="Backward words" hint="Makes the puzzle much harder." checked={backward} onChange={setBackward} />
        <Toggle label="Add a page with the solution" checked={solution} onChange={setSolution} />
      </ToolPanel>
      <ToolPanel>
        {words.length ? (
          <>
            <PdfPane state={pdf} filename="word-search.pdf">
              <Button type="button" variant="outline" onClick={() => setSeed(seed + 1)}>
                <RefreshCw aria-hidden="true" />
                New arrangement
              </Button>
            </PdfPane>
            <p className="text-sm text-muted-foreground">
              Grid of {side} × {side} letters. Each word is there once.
            </p>
            {left.length ? (
              <p className="text-sm" role="status">
                No room for: <span translate="no">{left.join(', ')}</span>. Choose a larger size.
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Write at least one word with two letters.</p>
        )}
      </ToolPanel>
    </div>
  )
}
