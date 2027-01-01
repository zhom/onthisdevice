import * as React from 'react'

import { ToolPanel } from '@/components/shared/ToolPanel'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import { jsonToCsv } from './json-to-csv'
import { Field, TextConverter, ToggleRow, type ConversionResult } from './ui'

const SAMPLE = `[
  {
    "id": 1,
    "name": "Ada Lovelace",
    "contact": { "email": "ada@example.com", "city": "London" },
    "skills": ["analysis", "mathematics"],
    "active": true
  },
  {
    "id": 2,
    "name": "Grace Hopper",
    "contact": { "email": "grace@example.com", "city": "New York" },
    "skills": ["compilers", "COBOL"],
    "active": true
  },
  {
    "id": 3,
    "name": "Alan Turing",
    "contact": { "email": "alan@example.com", "city": "Wilmslow" },
    "skills": ["cryptanalysis"],
    "active": false
  }
]`

const OUT_DELIMITERS = [
  { value: 'comma', label: 'Comma  ,' },
  { value: 'semicolon', label: 'Semicolon  ;' },
  { value: 'tab', label: 'Tab  (TSV)' },
  { value: 'pipe', label: 'Pipe  |' },
]

export default function JsonToCsv() {
  const [delimiter, setDelimiter] = React.useState('comma')
  const [flatten, setFlatten] = React.useState(true)
  const [expandArrays, setExpandArrays] = React.useState(false)
  const [includeHeader, setIncludeHeader] = React.useState(true)
  const [quoteAll, setQuoteAll] = React.useState(false)
  const [crlf, setCrlf] = React.useState(false)
  const [bom, setBom] = React.useState(false)
  const [order, setOrder] = React.useState<'source' | 'alpha' | 'custom'>('source')
  const [customOrder, setCustomOrder] = React.useState('')

  const convert = React.useCallback(
    (input: string): ConversionResult => {
      return jsonToCsv(input, { delimiter, flatten, expandArrays, includeHeader, quoteAll, crlf, bom, order, customOrder })
    },
    [delimiter, flatten, expandArrays, includeHeader, quoteAll, crlf, bom, order, customOrder],
  )

  return (
    <TextConverter
      idPrefix="json2csv"
      inputTitle="JSON input"
      outputTitle={delimiter === 'tab' ? 'TSV output' : 'CSV output'}
      placeholder='Paste JSON here, or drop a .json file… e.g. [{"id":1,"name":"Ada"}]'
      accept=".json,.txt,application/json,text/plain"
      sample={SAMPLE}
      sampleLabel="Sample JSON"
      outputMime={delimiter === 'tab' ? 'text/tab-separated-values' : 'text/csv'}
      convert={convert}
      downloadName={(base) => `${base}.${delimiter === 'tab' ? 'tsv' : 'csv'}`}
      emptyHint="The CSV shows here."
      options={
        <ToolPanel title="Conversion options" description="Nested objects become dotted column names.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field id="j2c-delimiter" label="Delimiter">
              <Select value={delimiter} onValueChange={setDelimiter}>
                <SelectTrigger id="j2c-delimiter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OUT_DELIMITERS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="j2c-order" label="Column order">
              <Select value={order} onValueChange={(v) => setOrder(v as 'source' | 'alpha' | 'custom')}>
                <SelectTrigger id="j2c-order">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="source">As they appear in the JSON</SelectItem>
                  <SelectItem value="alpha">Alphabetical</SelectItem>
                  <SelectItem value="custom">Custom list</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field
              id="j2c-custom"
              label="Custom column order"
              hint="Separate names with commas. Columns you leave out go at the end."
            >
              <Input
                id="j2c-custom"
                value={customOrder}
                disabled={order !== 'custom'}
                placeholder="id, name, contact.email"
                onChange={(e) => setCustomOrder(e.currentTarget.value)}
              />
            </Field>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <ToggleRow
              id="j2c-flatten"
              label="Flatten nested objects"
              hint="Gives columns such as contact.email."
              checked={flatten}
              onCheckedChange={setFlatten}
            />
            <ToggleRow
              id="j2c-arrays"
              label="Split arrays into columns"
              hint="Gives skills.0, skills.1 and so on. Off keeps the array as JSON in one cell."
              checked={expandArrays}
              onCheckedChange={setExpandArrays}
            />
            <ToggleRow
              id="j2c-header"
              label="Write a header row"
              checked={includeHeader}
              onCheckedChange={setIncludeHeader}
            />
            <ToggleRow
              id="j2c-quotes"
              label="Quote every field"
              hint="Off quotes a value only when it contains a delimiter, a quote or a line break."
              checked={quoteAll}
              onCheckedChange={setQuoteAll}
            />
            <ToggleRow
              id="j2c-crlf"
              label="Windows line endings"
              hint="CRLF line endings, which some older programs need."
              checked={crlf}
              onCheckedChange={setCrlf}
            />
            <ToggleRow
              id="j2c-bom"
              label="Add UTF-8 BOM"
              hint="Excel then shows accents correctly."
              checked={bom}
              onCheckedChange={setBom}
            />
          </div>
        </ToolPanel>
      }
    />
  )
}

/** Keep the top level but JSON-encode anything non-scalar. */
