/** Tables and data: CSV, Excel, JSON and YAML. */
import { csvToJson } from '@/components/tools/data/csv-to-json'
import { coerceCell, rowsToWorkbook } from '@/components/tools/data/csv-to-sheet'
import { delimiterChar, parseJsonStrict } from '@/components/tools/data/datautil'
import { jsonToCsv } from '@/components/tools/data/json-to-csv'
import { sheetToJson } from '@/components/tools/data/sheet-to-json'
import type { ConversionResult } from '@/components/tools/data/ui'
import { loadSheetJs, readWorkbookFile, safeFileStem } from '@/components/tools/data/workbook'
import { parseYamlAll, stringifyYaml } from '@/components/tools/data/yaml'
import { mergeCsv } from '@/lib/files/csv/merge'
import { splitCsv, type SplitWish } from '@/lib/files/csv/split'
import { openCsv } from '@/lib/files/csv/table'
import Papa from 'papaparse'
import type { WorkBook } from 'xlsx'
import { InputError, parseSize, plural, stem, tool, type Result } from '../tool'

const DELIMITER_NAMES = ['comma', 'semicolon', 'tab', 'pipe'] as const
const IN_DELIMITER = { type: 'choice', values: ['auto', ...DELIMITER_NAMES], default: 'auto', about: 'What is between the cells.' } as const
const OUT_DELIMITER = { type: 'choice', values: DELIMITER_NAMES, default: 'comma', about: 'What goes between the cells.' } as const
const COMPACT = { type: 'flag', about: 'JSON on one line.' } as const
const SHEET = { type: 'text', example: 'name', about: 'One sheet by its name. Default: all sheets.' } as const
const NO_HEADER = { type: 'flag', about: 'The first row is data, not names.' } as const

function textResult(file: File, done: ConversionResult, extension: string): Result {
  if (done.issue) throw new InputError(`${file.name}: ${done.issue.message}${done.issue.line ? ` (line ${done.issue.line})` : ''}`)
  return { text: { name: `${stem(file.name)}.${extension}`, value: `${done.output}\n` }, summary: (done.stats ?? []).map((s) => `${s.label}: ${s.value}`).join(', '), notes: done.warnings ?? [] }
}

function sheetsOf(book: WorkBook, wanted: string | undefined): string[] {
  if (wanted === undefined) return book.SheetNames
  if (!book.SheetNames.includes(wanted)) throw new InputError(`There is no sheet "${wanted}". The sheets are ${book.SheetNames.join(', ')}.`)
  return [wanted]
}

export const dataTools = [
  tool({
    name: 'csv-to-json',
    group: 'data',
    about: 'Turn CSV into JSON with typed values. Column names with dots, such as address.city, become nested objects.',
    accepts: ['csv', 'tsv', 'txt'],
    takes: 'each',
    options: {
      delimiter: IN_DELIMITER,
      'no-header': NO_HEADER,
      strings: { type: 'flag', about: 'Keep every value as text.' },
      flat: { type: 'flag', about: 'Keep the dots in the names.' },
      shape: { type: 'choice', values: ['records', 'columns', 'arrays'], default: 'records', about: 'One object for each row, one list for each column, or lists only.' },
      compact: COMPACT,
    },
    async run([file], o) {
      return textResult(file, csvToJson(await file.text(), { delimiter: o.delimiter, hasHeader: !o['no-header'], inferTypes: !o.strings, expandDots: !o.flat, trimValues: true, shape: o.shape, pretty: !o.compact }), 'json')
    },
  }),
  tool({
    name: 'json-to-csv',
    group: 'data',
    about: 'Turn a JSON list of objects into CSV. Nested objects become columns such as address.city.',
    accepts: ['json', 'txt'],
    takes: 'each',
    options: {
      delimiter: OUT_DELIMITER,
      columns: { type: 'text', example: 'id,name', about: 'These columns first.' },
      arrays: { type: 'flag', about: 'One column for each item of a list.' },
      bom: { type: 'flag', about: 'Add the mark that lets Excel read accents.' },
    },
    async run([file], o) {
      return textResult(
        file,
        jsonToCsv(await file.text(), { delimiter: o.delimiter, flatten: true, expandArrays: o.arrays, includeHeader: true, quoteAll: false, crlf: false, bom: o.bom, order: o.columns ? 'custom' : 'source', customOrder: o.columns ?? '' }),
        o.delimiter === 'tab' ? 'tsv' : 'csv',
      )
    },
  }),
  tool({
    name: 'excel-to-csv',
    group: 'data',
    about: 'Turn the sheets of an Excel or ODS file into CSV.',
    accepts: ['xlsx', 'xls', 'xlsm', 'xlsb', 'ods'],
    takes: 'each',
    options: { sheet: SHEET, delimiter: OUT_DELIMITER },
    async run([file], { sheet, delimiter }) {
      const XLSX = await loadSheetJs()
      const book = await readWorkbookFile(file)
      const names = sheetsOf(book, sheet)
      const extension = delimiter === 'tab' ? 'tsv' : 'csv'
      const texts = names.map((name) => XLSX.utils.sheet_to_csv(book.Sheets[name], { FS: delimiterChar(delimiter), RS: '\n', blankrows: false }))
      if (names.length === 1) return { text: { name: `${stem(file.name)}.${extension}`, value: `${texts[0]}\n` }, summary: `Read the sheet ${names[0]}.` }
      return { files: names.map((name, i) => ({ name: `${stem(file.name)}-${safeFileStem(name)}.${extension}`, data: new Blob([`${texts[i]}\n`]) })), summary: `Wrote ${names.length} sheets: ${names.join(', ')}.` }
    },
  }),
  tool({
    name: 'excel-to-json',
    group: 'data',
    about: 'Turn the sheets of an Excel or ODS file into JSON.',
    accepts: ['xlsx', 'xls', 'xlsm', 'xlsb', 'ods'],
    takes: 'each',
    options: { sheet: SHEET, 'no-header': { ...NO_HEADER, about: 'The first row is data. The names are A, B, C.' }, compact: COMPACT },
    async run([file], o) {
      const XLSX = await loadSheetJs()
      const book = await readWorkbookFile(file)
      const names = sheetsOf(book, o.sheet)
      const read = (name: string) => sheetToJson(XLSX, book.Sheets[name], { headerMode: o['no-header'] ? 'letters' : 'first-row', dateMode: 'iso', typedValues: true, skipBlankRows: true, expandDots: false, nullForEmpty: true })
      const value = names.length === 1 ? read(names[0]) : Object.fromEntries(names.map((name) => [name, read(name)]))
      return { text: { name: `${stem(file.name)}.json`, value: `${JSON.stringify(value, null, o.compact ? undefined : 2)}\n` }, summary: `Read ${names.length === 1 ? `the sheet ${names[0]}` : `${names.length} sheets`}.` }
    },
  }),
  tool({
    name: 'csv-to-excel',
    group: 'data',
    about: 'Turn CSV into an Excel file with typed cells, column widths and a filter.',
    accepts: ['csv', 'tsv', 'txt'],
    takes: 'each',
    options: { delimiter: IN_DELIMITER, strings: { type: 'flag', about: 'Keep every cell as text.' }, sheet: { type: 'text', default: 'Sheet1', example: 'name', about: 'Name of the sheet.' } },
    async run([file], { delimiter, strings, sheet }) {
      const parsed = Papa.parse<string[]>((await file.text()).replace(/^\ufeff/, ''), { delimiter: delimiter === 'auto' ? '' : delimiterChar(delimiter), skipEmptyLines: 'greedy' })
      if (parsed.data.length === 0) throw new InputError(`${file.name} has no rows.`)
      const XLSX = await loadSheetJs()
      const book = rowsToWorkbook(XLSX, parsed.data.map((row) => row.map((cell) => coerceCell(cell.trim(), !strings))), { hasHeader: true, autoWidth: true, autoFilter: true, sheetName: sheet })
      return { files: [{ name: `${stem(file.name)}.xlsx`, data: new Blob([XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer]) }], summary: `Wrote ${plural(parsed.data.length, 'row')}.` }
    },
  }),
  tool({
    name: 'json-to-yaml',
    group: 'data',
    about: 'Turn JSON into YAML.',
    accepts: ['json', 'txt'],
    takes: 'each',
    options: { sort: { type: 'flag', about: 'Sort the keys by name.' } },
    async run([file], { sort }) {
      const parsed = parseJsonStrict(await file.text())
      if ('issue' in parsed) throw new InputError(`${file.name}: ${parsed.issue.message}${parsed.issue.line ? ` (line ${parsed.issue.line})` : ''}`)
      return { text: { name: `${stem(file.name)}.yaml`, value: `${stringifyYaml(parsed.value, { sortKeys: sort }).trimEnd()}\n` }, summary: `Converted ${file.name}.` }
    },
  }),
  tool({
    name: 'yaml-to-json',
    group: 'data',
    about: 'Turn YAML into JSON. Several documents in one file become a list.',
    accepts: ['yaml', 'yml', 'txt'],
    takes: 'each',
    options: { compact: COMPACT },
    async run([file], { compact }) {
      let documents: unknown[]
      try {
        documents = parseYamlAll(await file.text())
      } catch (error) {
        throw new InputError(`${file.name}: ${error instanceof Error ? error.message : String(error)}`)
      }
      return { text: { name: `${stem(file.name)}.json`, value: `${JSON.stringify(documents.length === 1 ? documents[0] : documents, null, compact ? undefined : 2)}\n` }, summary: `Read ${plural(documents.length, 'document')}.` }
    },
  }),
  tool({
    name: 'merge-csv-files',
    group: 'data',
    about: 'Join CSV files into one. Columns are matched by their names, also in another order.',
    accepts: ['csv', 'tsv', 'txt'],
    takes: 'all',
    min: 2,
    options: {
      source: { type: 'flag', about: 'Add a first column with the name of the file.' },
      unique: { type: 'flag', about: 'Leave out rows that are the same as an earlier row.' },
      'no-header': NO_HEADER,
    },
    async run(files, o, progress) {
      const inputs = []
      for (const file of files) inputs.push({ name: file.name, table: await openCsv(file) })
      const { delimiter } = inputs[0].table.info
      const done = await mergeCsv(inputs, { header: !o['no-header'], source: o.source, skipDuplicates: o.unique, delimiter }, progress)
      return {
        files: [{ name: `merged.${delimiter === '\t' ? 'tsv' : 'csv'}`, data: done.blob }],
        summary: `Merged ${files.length} files into ${plural(done.rows, 'row')} and ${plural(done.columns.length, 'column')}.`,
        notes: done.duplicates ? [`Left out ${plural(done.duplicates, 'repeated row')}.`] : [],
      }
    },
  }),
  tool({
    name: 'split-csv',
    group: 'data',
    about: 'Split a CSV file by rows, by size, into a number of files, or by the values of a column. Each part has the header.',
    accepts: ['csv', 'tsv', 'txt'],
    takes: 'each',
    options: {
      rows: { type: 'number', min: 1, whole: true, about: 'Rows in each file.' },
      parts: { type: 'number', min: 2, whole: true, about: 'Number of files.' },
      size: { type: 'text', example: '10mb', about: 'Largest size of each file.' },
      column: { type: 'text', example: 'country', about: 'One file for each value of this column.' },
      'no-header': NO_HEADER,
    },
    async run([file], o, progress) {
      if ([o.rows, o.parts, o.size, o.column].filter((v) => v !== undefined).length !== 1) throw new InputError('Give one of --rows, --parts, --size or --column.')
      const table = await openCsv(file)
      let wish: SplitWish
      if (o.column !== undefined) {
        const column = table.info.firstRow.findIndex((name) => name.trim().toLowerCase() === o.column?.trim().toLowerCase())
        if (column < 0) throw new InputError(`There is no column "${o.column}". The columns are ${table.info.firstRow.join(', ')}.`)
        wish = { type: 'column', column }
      } else if (o.rows !== undefined) wish = { type: 'rows', rows: o.rows }
      else if (o.parts !== undefined) wish = { type: 'files', count: o.parts }
      else wish = { type: 'size', bytes: parseSize(o.size ?? '') }
      const parts = await splitCsv(table, stem(file.name), !o['no-header'], wish, progress)
      return { files: parts.map((p) => ({ name: p.name, data: p.blob })), summary: `Split ${plural(parts.reduce((n, p) => n + p.rows, 0), 'row')} into ${plural(parts.length, 'file')}.` }
    },
  }),
]
