import { useCallback, useEffect, useMemo, useState } from 'react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { NumberField, Pick, Toggle } from '../device/ui'
import { SegmentedField } from '../generators/GenUi'
import { calendarPdf, monthName, parseDates } from './calendar'
import { PAPERS } from './paper'
import { PdfPane, usePaper, usePdf } from './PdfPane'

const LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'pl', 'cs', 'sv', 'da', 'fi', 'no', 'hu', 'ro', 'tr', 'el', 'ru', 'uk', 'hy', 'ka', 'he', 'ar', 'hi', 'bn', 'th', 'vi', 'id', 'zh', 'ja', 'ko']

export default function PrintableCalendar() {
  const [kind, setKind] = useState<'month' | 'year'>('month')
  const [start, setStart] = useState<{ year: number; month: number } | null>(null)
  const [months, setMonths] = useState(1)
  const [first, setFirst] = useState<'0' | '1' | '6'>('0')
  const [weekNumbers, setWeekNumbers] = useState(false)
  const [neighbors, setNeighbors] = useState(true)
  const [language, setLanguage] = useState('en')
  const [landscape, setLandscape] = useState(true)
  const [own, setOwn] = useState('')
  const [paper, setPaper] = usePaper()

  useEffect(() => {
    // The next month from the 20th on: people print a calendar ahead of time.
    const d = new Date()
    if (d.getDate() >= 20) d.setMonth(d.getMonth() + 1, 1)
    setStart({ year: d.getFullYear(), month: d.getMonth() })
    if (!/-(US|CA|MX|JP|KR|IN|BR|IL|ZA|PH)\b/.test(navigator.language) && navigator.language !== 'en') setFirst('1')
    const l = navigator.language.split('-')[0]
    if (LANGUAGES.includes(l)) setLanguage(l)
  }, [])

  const { dates, bad } = useMemo(() => parseDates(own), [own])
  const build = useCallback(
    () => calendarPdf({ kind, year: start!.year, month: start!.month, months, first: Number(first), weekNumbers, neighbors, language, paper, landscape, dates }),
    [kind, start, months, first, weekNumbers, neighbors, language, paper, landscape, dates],
  )
  const pdf = usePdf(start ? build : null)
  const names = useMemo(() => {
    let show: Intl.DisplayNames | null = null
    try {
      show = new Intl.DisplayNames(['en'], { type: 'language' })
    } catch {
      /* codes only */
    }
    return LANGUAGES.map((l) => ({ value: l, label: show?.of(l) ?? l }))
  }, [])

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="grid gap-5 sm:grid-cols-2">
          <SegmentedField
            label="Layout"
            value={kind}
            options={[
              { value: 'month', label: 'One month per page' },
              { value: 'year', label: 'Year on one page' },
            ]}
            onChange={(k) => {
              setKind(k)
              setLandscape(k === 'month')
            }}
          />
          <SegmentedField
            label="Week starts on"
            value={first}
            options={[
              { value: '0', label: 'Sunday' },
              { value: '1', label: 'Monday' },
              { value: '6', label: 'Saturday' },
            ]}
            onChange={setFirst}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <NumberField label="Year" value={start?.year ?? 2027} min={1600} max={9999} onChange={(y) => start && setStart({ ...start, year: Math.round(y) })} />
          {kind === 'month' ? (
            <>
              <Pick label="First month" value={String(start?.month ?? 0)} options={Array.from({ length: 12 }, (_, m) => ({ value: String(m), label: monthName(2026, m, 'en', false) }))} onChange={(m) => start && setStart({ ...start, month: Number(m) })} />
              <NumberField label="Number of months" value={months} min={1} max={36} onChange={(n) => setMonths(Math.round(n))} />
            </>
          ) : null}
          <Pick label="Language" value={language} options={names} onChange={setLanguage} />
          <Pick label="Paper" value={paper} options={PAPERS} onChange={setPaper} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-8">
          <Toggle label="Landscape" checked={landscape} onChange={setLandscape} />
          <Toggle label="Week numbers" checked={weekNumbers} onChange={setWeekNumbers} />
          {kind === 'month' ? <Toggle label="Days of other months" checked={neighbors} onChange={setNeighbors} /> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cal-own">Your dates (optional)</Label>
          <Textarea id="cal-own" rows={3} value={own} placeholder={'12-25 Christmas\n2027-03-14 Trip to Lisbon'} onChange={(e) => setOwn(e.target.value)} aria-describedby="cal-help" />
          <p id="cal-help" className="text-sm text-muted-foreground">
            One per line: month-day and a text repeats every year, year-month-day is a single date.
          </p>
          {bad.length ? (
            <p className="text-sm" role="status">
              Not a date, so it is left out: <span translate="no">{bad.slice(0, 3).join(', ')}</span>
            </p>
          ) : null}
        </div>
      </ToolPanel>
      <ToolPanel>
        <PdfPane state={pdf} filename={kind === 'year' ? `calendar-${start?.year ?? ''}.pdf` : `calendar-${start?.year ?? ''}-${String((start?.month ?? 0) + 1).padStart(2, '0')}.pdf`} />
      </ToolPanel>
    </div>
  )
}
