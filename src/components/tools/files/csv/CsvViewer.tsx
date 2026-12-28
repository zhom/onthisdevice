import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, FileDown } from 'lucide-react'
import { ErrorNote } from '@/components/shared/ErrorNote'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { ProgressPanel } from '@/components/shared/ProgressPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { CsvInfo, ViewWish } from '@/lib/files/csv/table'
import type { CsvPage } from '@/lib/files/csv/worker'
import { errorText, isCancel } from '@/lib/files/jobs'
import { countOf } from '@/lib/i18n/count'
import { cn, downloadBlob, formatBytes, formatNumber, stripExtension } from '@/lib/utils'
import { SelectField, SourceRow, SwitchField } from '../shared/fields'
import { CSV_ACCEPT, CsvSettings, delimiterLabel } from './CsvSettings'
import { useCsv } from './useCsv'

const PAGE = 100

function Table({ page, columns, names, header, sort, onSort, wrap }: { page: CsvPage; columns: number; names: string[]; header: boolean; sort: ViewWish['sort']; onSort: (column: number) => void; wrap: boolean }) {
  const list = Array.from({ length: columns }, (_, i) => i)
  return (
    <div className="max-h-[70vh] overflow-auto rounded-xl bg-card" tabIndex={0} role="region" aria-label="Table">
      <table className="min-w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky start-0 top-0 z-20 bg-muted px-3 py-2 text-end text-[0.8125rem] font-[560] text-muted-foreground">
              Row
            </th>
            {list.map((i) => {
              const active = sort?.column === i
              return (
                <th key={i} scope="col" aria-sort={active ? (sort.descending ? 'descending' : 'ascending') : undefined} className="sticky top-0 z-10 bg-muted p-0 text-start">
                  <button type="button" onClick={() => onSort(i)} className="flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-start font-[650] whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                    <span className="max-w-60 truncate" translate={header ? 'no' : undefined}>
                      {names[i]}
                    </span>
                    {active ? sort.descending ? <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" /> : <ArrowUp className="size-3.5 shrink-0" aria-hidden="true" /> : null}
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody translate="no">
          {page.rows.map((row, r) => (
            <tr key={page.numbers[r]} className="group">
              <th scope="row" className="num sticky start-0 z-10 bg-card px-3 py-1.5 text-end text-[0.8125rem] font-normal text-muted-foreground group-hover:bg-muted">
                {formatNumber(page.numbers[r] + 1)}
              </th>
              {list.map((i) => (
                <td key={i} translate="no" title={wrap ? undefined : row[i]} className={cn('px-3 py-1.5 align-top group-hover:bg-muted', wrap ? 'min-w-40 whitespace-pre-wrap [overflow-wrap:anywhere]' : 'max-w-80 truncate whitespace-nowrap')}>
                  {row[i] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function View({ file, info, header, ask, settings }: { file: File; info: CsvInfo; header: boolean; ask: ReturnType<typeof useCsv>['ask']; settings: ReactNode }) {
  const searchId = useId()
  const goId = useId()
  const [search, setSearch] = useState('')
  const [column, setColumn] = useState('-1')
  const [sort, setSort] = useState<ViewWish['sort']>(null)
  const [wrap, setWrap] = useState(false)
  /** The number of rows found, with the search it belongs to. */
  const [found, setFound] = useState<{ count: number; searched: boolean } | null>(null)
  const count = found?.count ?? null
  const [at, setAt] = useState(0)
  const [page, setPage] = useState<CsvPage | null>(null)
  const [progress, setProgress] = useState<{ label: string; value: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const turn = useRef(0)

  const names = useMemo(() => Array.from({ length: info.columns }, (_, i) => (header ? info.firstRow[i]?.trim() || `Column ${i + 1}` : `Column ${i + 1}`)), [info, header])

  const load = useCallback(
    async (from: number, mine: number) => {
      const out = await ask({ type: 'page', from, size: PAGE })
      if (mine === turn.current && out.type === 'page') {
        setAt(from)
        setPage(out.page)
      }
    },
    [ask],
  )

  useEffect(() => {
    const mine = ++turn.current
    const timer = setTimeout(
      () => {
        const slow = setTimeout(() => mine === turn.current && setProgress({ label: 'Reading the rows…', value: 0 }), 200)
        ask({ type: 'view', wish: { header, search, column: Number(column), sort } }, (value) => mine === turn.current && setProgress((p) => (p ? { ...p, value: value * 100 } : p)))
          .then(async (out) => {
            if (mine !== turn.current || out.type !== 'count') return
            setFound({ count: out.count, searched: search.trim() !== '' })
            await load(0, mine)
          })
          .catch((err: unknown) => {
            if (!isCancel(err) && mine === turn.current) setError(errorText(err, 'The rows could not be read. The file may have changed. Open it again.'))
          })
          .finally(() => {
            clearTimeout(slow)
            if (mine === turn.current) setProgress(null)
          })
      },
      search === '' ? 0 : 250,
    )
    return () => clearTimeout(timer)
  }, [ask, load, header, search, column, sort])

  const move = (from: number) => void load(Math.max(0, Math.min(from, Math.max(0, (count ?? 1) - 1))), turn.current).catch(() => setError('The rows could not be read. Open the file again.'))

  const save = async () => {
    setProgress({ label: 'Writing the file…', value: 0 })
    try {
      const out = await ask({ type: 'export', header }, (value) => setProgress({ label: 'Writing the file…', value: value * 100 }))
      if (out.type === 'blob') downloadBlob(out.blob, `${stripExtension(file.name)}-view.csv`)
    } catch (err) {
      if (!isCancel(err)) setError(errorText(err, 'The file could not be written.'))
    }
    setProgress(null)
  }

  const total = info.records - (header ? 1 : 0)
  const changed = search.trim() !== '' || sort !== null
  return (
    <>
      <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor={searchId}>Find rows with this text</Label>
            <Input id={searchId} type="search" value={search} onChange={(e) => setSearch(e.currentTarget.value)} />
          </div>
          <SelectField label="In" value={column} onChange={setColumn} options={[{ value: '-1', label: 'All columns' }, ...names.map((name, i) => ({ value: String(i), label: name }))]} />
        </div>
        <SwitchField label="Show long cells in full" checked={wrap} onChange={setWrap} />
        {settings}
      </div>
      {error ? <ErrorNote message={error} /> : null}
      {progress ? <ProgressPanel label={progress.label} value={progress.value} /> : null}
      {page && count !== null ? (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="num me-auto text-[0.9375rem] font-[620]" role="status">
              {!found?.searched ? countOf(total, 'row', 'rows') : `${formatNumber(count)} of ${countOf(total, 'row', 'rows')}`}
            </p>
            {changed && count > 0 ? (
              <Button type="button" variant="outline" size="sm" onClick={() => void save()} disabled={progress !== null}>
                <FileDown className="size-4" aria-hidden="true" />
                Save these rows as CSV
              </Button>
            ) : null}
          </div>
          {count > 0 ? <Table page={page} columns={info.columns} names={names} header={header} sort={sort} wrap={wrap} onSort={(i) => setSort((s) => (s?.column !== i ? { column: i, descending: false } : s.descending ? null : { column: i, descending: true }))} /> : <p className="text-sm text-muted-foreground">No row has this text.</p>}
          {count > PAGE ? (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const n = Number(new FormData(e.currentTarget).get('go'))
                if (n >= 1) move(Math.floor((Math.min(n, count) - 1) / PAGE) * PAGE)
              }}
            >
              <Button type="button" variant="outline" size="icon" aria-label="Earlier rows" disabled={at === 0} onClick={() => move(at - PAGE)}>
                <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
              </Button>
              <span className="num text-sm">
                {formatNumber(at + 1)} to {formatNumber(Math.min(count, at + PAGE))} of {formatNumber(count)}
              </span>
              <Button type="button" variant="outline" size="icon" aria-label="Later rows" disabled={at + PAGE >= count} onClick={() => move(at + PAGE)}>
                <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
              </Button>
              <Label htmlFor={goId} className="ms-auto">
                Go to
              </Label>
              <Input id={goId} name="go" type="number" min={1} max={count} className="w-28" />
              <Button type="submit" variant="outline">
                Go
              </Button>
            </form>
          ) : null}
        </>
      ) : null}
    </>
  )
}

export default function CsvViewer() {
  const { state, options, open, ask, setHeader } = useCsv()
  return (
    <div className="space-y-4">
      <FileDropzone accept={CSV_ACCEPT} onFiles={(f) => f[0] && void open(f[0])} title="Drop a CSV file here" hint="Files with millions of rows open too." />
      {state.type === 'opening' ? <ProgressPanel label="Counting the rows…" value={state.progress * 100} /> : null}
      {state.type === 'failed' ? <ErrorNote title="The file did not open" message={state.message} /> : null}
      {state.type === 'open' ? (
        <>
          <SourceRow name={state.file.name} facts={[formatBytes(state.file.size), countOf(state.info.records - (state.header ? 1 : 0), 'row', 'rows'), countOf(state.info.columns, 'column', 'columns'), delimiterLabel(state.info.delimiter)].join(', ')} />
          <View
            key={`${state.file.name}-${state.file.lastModified}-${state.info.delimiter}-${state.info.encoding}`}
            file={state.file}
            info={state.info}
            header={state.header}
            ask={ask}
            settings={<CsvSettings info={state.info} options={options} header={state.header} onHeader={setHeader} onOptions={(o) => void open(state.file, o)} />}
          />
        </>
      ) : null}
    </div>
  )
}
