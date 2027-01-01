import * as React from 'react'

import { ToolPanel } from '@/components/shared/ToolPanel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import { csvToJson, type Shape } from './csv-to-json'
import { DELIMITERS } from './datautil'
import { Field, TextConverter, ToggleRow, type ConversionResult } from './ui'

const SAMPLE = `id,name,email,role,active,joined,profile.city,profile.country
1,Ada Lovelace,ada@example.com,engineer,true,1843-01-05,London,UK
2,Grace Hopper,grace@example.com,admiral,true,1906-12-09,New York,USA
3,Alan Turing,alan@example.com,,false,1912-06-23,Wilmslow,UK
4,"Katherine Johnson","katherine@example.com",mathematician,true,1918-08-26,Hampton,USA`

export default function CsvToJson() {
  const [delimiter, setDelimiter] = React.useState('auto')
  const [hasHeader, setHasHeader] = React.useState(true)
  const [inferTypes, setInferTypes] = React.useState(true)
  const [expandDots, setExpandDots] = React.useState(true)
  const [trimValues, setTrimValues] = React.useState(true)
  const [shape, setShape] = React.useState<Shape>('records')
  const [pretty, setPretty] = React.useState(true)

  const convert = React.useCallback(
    (input: string): ConversionResult => {
      return csvToJson(input, { delimiter, hasHeader, inferTypes, expandDots, trimValues, shape, pretty })
    },
    [delimiter, hasHeader, inferTypes, expandDots, trimValues, shape, pretty],
  )

  return (
    <TextConverter
      idPrefix="csv2json"
      inputTitle="CSV input"
      outputTitle="JSON output"
      placeholder="Paste CSV here, or drop a .csv / .tsv file…"
      accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
      sample={SAMPLE}
      sampleLabel="Sample CSV"
      outputMime="application/json"
      convert={convert}
      downloadName={(base) => `${base}.json`}
      emptyHint="Your JSON will appear here."
      options={
        <ToolPanel
          title="Conversion options"
          description="Everything runs on this device."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field id="c2j-delimiter" label="Delimiter" hint="Auto-detect reads the first rows.">
              <Select value={delimiter} onValueChange={setDelimiter}>
                <SelectTrigger id="c2j-delimiter">
                  <SelectValue placeholder="Auto-detect" />
                </SelectTrigger>
                <SelectContent>
                  {DELIMITERS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="c2j-shape" label="Output shape">
              <Select value={shape} onValueChange={(v) => setShape(v as Shape)}>
                <SelectTrigger id="c2j-shape">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="records">Array of objects</SelectItem>
                  <SelectItem value="columns">Column arrays</SelectItem>
                  <SelectItem value="arrays">Array of arrays</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="c2j-format" label="Formatting">
              <Select value={pretty ? 'pretty' : 'min'} onValueChange={(v) => setPretty(v === 'pretty')}>
                <SelectTrigger id="c2j-format">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pretty">Pretty (2-space indent)</SelectItem>
                  <SelectItem value="min">Minified (one line)</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <ToggleRow
              id="c2j-header"
              label="First row is a header"
              hint="Use row 1 as the JSON keys."
              checked={hasHeader}
              onCheckedChange={setHasHeader}
            />
            <ToggleRow
              id="c2j-types"
              label="Infer value types"
              hint="Turn 42, true and empty cells into numbers, booleans and null."
              checked={inferTypes}
              onCheckedChange={setInferTypes}
            />
            <ToggleRow
              id="c2j-expand"
              label="Expand dotted keys"
              hint="profile.city becomes a nested { profile: { city } } object."
              checked={expandDots}
              onCheckedChange={setExpandDots}
            />
            <ToggleRow
              id="c2j-trim"
              label="Trim whitespace"
              hint="Removes spaces around every value."
              checked={trimValues}
              onCheckedChange={setTrimValues}
            />
          </div>
        </ToolPanel>
      }
    />
  )
}
