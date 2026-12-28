import { Info } from 'lucide-react'
import { DELIMITERS, type Delimiter } from '@/lib/files/csv/records'
import type { CsvInfo, CsvOptions } from '@/lib/files/csv/table'
import { ENCODINGS, encodingLabel } from '@/lib/files/text/encoding'
import { MoreOptions, SelectField, SwitchField } from '../shared/fields'

export const CSV_ACCEPT = '.csv,.tsv,.tab,.txt,text/csv,text/tab-separated-values'
export const delimiterLabel = (d: string): string => DELIMITERS.find((x) => x.value === d)?.label ?? d
const DELIMITER_OPTIONS = DELIMITERS.map((d) => ({ value: d.value === '\t' ? 'tab' : d.value, label: d.label }))

/** How the file is read. The page finds all of it, and this is the place to correct it. */
export function CsvSettings({ info, options, header, onHeader, onOptions, disabled }: { info: CsvInfo; options: CsvOptions; header: boolean; onHeader: (header: boolean) => void; onOptions: (options: CsvOptions) => void; disabled?: boolean }) {
  return (
    <>
      <SwitchField label="The first row has the column names" checked={header} onChange={onHeader} disabled={disabled} />
      {info.openQuote ? (
        <p className="flex items-start gap-2 text-sm text-pretty">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          A quotation mark in this file is never closed, so the rows after it are read as one cell. Look at the last row to find it.
        </p>
      ) : null}
      <MoreOptions label="Delimiter and characters">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Between the cells" value={info.delimiter === '\t' ? 'tab' : info.delimiter} onChange={(v) => onOptions({ ...options, delimiter: (v === 'tab' ? '\t' : v) as Delimiter })} options={DELIMITER_OPTIONS} disabled={disabled} />
          <SelectField label="Characters in the file" value={options.encoding ?? 'auto'} onChange={(v) => onOptions({ ...options, encoding: v === 'auto' ? undefined : v })} options={[{ value: 'auto', label: `Found: ${encodingLabel(info.encoding)}` }, ...ENCODINGS]} hint="Change this when letters such as é or ü look wrong." disabled={disabled} />
        </div>
      </MoreOptions>
    </>
  )
}
