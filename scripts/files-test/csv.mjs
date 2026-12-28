import { RecordScanner, detectDelimiter, looksLikeHeader, parseRows, writeRow } from '../../src/lib/files/csv/records.ts'
import { exportRows, openCsv, readRows, viewRows } from '../../src/lib/files/csv/table.ts'
import { splitCsv } from '../../src/lib/files/csv/split.ts'
import { matchColumns, mergeCsv } from '../../src/lib/files/csv/merge.ts'

const enc = (s) => new TextEncoder().encode(s)
const ends = (s, delimiter = ',', step = 1000) => {
  const scanner = new RecordScanner(delimiter)
  const out = []
  const b = enc(s)
  for (let i = 0; i < b.length; i += step) scanner.push(b.subarray(i, i + step), (p) => out.push(p))
  const closed = scanner.finish((p) => out.push(p))
  return [out, closed]
}

export async function run(t) {
  t.eq('rows', parseRows('a,b\r\n"x, ""q""\ny",\n\n1,2', ','), [['a', 'b'], ['x, "q"\ny', ''], ['1', '2']])
  t.eq('stray quote', parseRows('5" pipe,ok\nb,c', ','), [['5" pipe', 'ok'], ['b', 'c']])
  t.eq('last cell empty', parseRows('a,b,', ','), [['a', 'b', '']])
  t.eq('old mac lines', parseRows('a,b\rc,d', ','), [['a', 'b'], ['c', 'd']])
  t.eq('write', writeRow(['a', 'b,c', 'say "x"', ' pad'], ','), 'a,"b,c","say ""x"""," pad"\r\n')

  const tricky = 'a,b\r\n"x\n""y""\r\n",2\r5" pipe,z\nlast,row'
  for (const step of [1000, 1, 3]) t.eq(`record ends in steps of ${step}`, ends(tricky, ',', step), [[5, 19, 29], true])
  t.eq('open quote', ends('a,"b\nc,d\n')[1], false)

  t.eq('delimiters', ['a,b\n1,2', 'a;b\n1,5;2,5\n3,1;4,2', 'a\tb\n1\t2', 'a|b\n1|2', 'single\ncolumn'].map(detectDelimiter), [',', ';', '\t', '|', ','])
  t.eq('header', [looksLikeHeader([['id', 'name'], ['1', 'x']]), looksLikeHeader([['1', 'x'], ['2', 'y']]), looksLikeHeader([['a', 'a'], ['b', 'c']])], [true, false, false])

  const text = 'id,name,city\r\n1,Ada,London\r\n\r\n2,"Alan, M.",Wilmslow\r\n10,Grace,"New\nYork"\r\n3,Zoë,London'
  const table = await openCsv(new Blob([text]))
  t.eq('open', [table.info.records, table.info.columns, table.info.hasHeader, table.info.delimiter, table.info.encoding], [5, 3, true, ',', 'utf-8'])
  t.eq('read rows', await readRows(table, [3, 1, 2]), [['10', 'Grace', 'New\nYork'], ['1', 'Ada', 'London'], ['2', 'Alan, M.', 'Wilmslow']])
  const view = async (w) => [...(await viewRows(table, { header: true, search: '', column: -1, sort: null, ...w }))]
  t.eq('view all', await view({}), [1, 2, 3, 4])
  t.eq('search', await view({ search: 'LONDON' }), [1, 4])
  t.eq('search in one column', await view({ search: 'a', column: 1 }), [1, 2, 3])
  t.eq('sort numbers', await view({ sort: { column: 0, descending: true } }), [3, 4, 2, 1])
  t.eq('sort text', await view({ sort: { column: 1, descending: false } }), [1, 2, 3, 4])
  t.eq('export', await (await exportRows(table, true, Uint32Array.of(4, 1))).text(), 'id,name,city\r\n3,Zoë,London\r\n1,Ada,London\r\n')

  const latin = await openCsv(new Blob([Uint8Array.from([0x6e, 0x3b, 0x78, 10, 0xe9, 0x3b, 0x31])]))
  t.eq('windows-1252', [latin.info.encoding, latin.info.delimiter, await readRows(latin, [1])], ['windows-1252', ';', [['é', '1']]])
  const utf16 = await openCsv(new Blob([Uint8Array.from([0xff, 0xfe, ...[...'a,b\n1,ü'].flatMap((c) => [c.charCodeAt(0), 0])])]))
  t.eq('utf-16', await readRows(utf16, [0, 1]), [['a', 'b'], ['1', 'ü']])
  t.eq('utf-8 mark', (await openCsv(new Blob([Uint8Array.from([0xef, 0xbb, 0xbf]), 'a,b\n1,2']))).info.firstRow, ['a', 'b'])
  await t.fails('excel file', () => openCsv(new Blob(['PK\u0003\u0004'])), /Excel/)
  await t.fails('empty file', () => openCsv(new Blob(['\n\n'])), /no rows/)

  const parts = async (wish, header = true) => Promise.all((await splitCsv(table, 'x', header, wish)).map(async (p) => [p.name, p.rows, await p.blob.text()]))
  t.eq('split in 2', await parts({ type: 'files', count: 2 }), [
    ['x-01.csv', 2, 'id,name,city\r\n1,Ada,London\r\n\r\n2,"Alan, M.",Wilmslow\r\n'],
    ['x-02.csv', 2, 'id,name,city\r\n10,Grace,"New\nYork"\r\n3,Zoë,London'],
  ])
  t.eq('split by rows', (await parts({ type: 'rows', rows: 3 })).map((p) => p[1]), [3, 1])
  t.eq('split without header', (await parts({ type: 'files', count: 5 }, false)).map((p) => p[1]), [1, 1, 1, 1, 1])
  const bySize = await parts({ type: 'size', bytes: 45 })
  t.check('split by size', bySize.every((p) => enc(p[2]).length <= 45) && bySize.reduce((n, p) => n + p[1], 0) === 4, JSON.stringify(bySize))
  t.eq('split by column', await parts({ type: 'column', column: 2 }), [
    ['x-London.csv', 2, 'id,name,city\r\n1,Ada,London\r\n3,Zoë,London\r\n'],
    ['x-Wilmslow.csv', 1, 'id,name,city\r\n2,"Alan, M.",Wilmslow\r\n'],
    ['x-New_York.csv', 1, 'id,name,city\r\n10,Grace,"New\nYork"\r\n'],
  ])

  t.eq('match columns', matchColumns([['ID', 'Name'], ['name ', 'Mail', 'id'], ['x', 'x']]), { columns: ['ID', 'Name', 'Mail', 'x', 'x'], places: [[0, 1], [1, 2, 0], [3, 4]] })
  const open = async (name, s) => ({ name, table: await openCsv(new Blob([s])) })
  const files = [await open('a.csv', 'id,name\n1,Ada\n2,Alan'), await open('b.csv', 'Name;id;city\nAlan;2;\n"Gr;ace";3;NY\n')]
  const wish = { header: true, source: false, skipDuplicates: false, delimiter: ',' }
  let m = await mergeCsv(files, wish)
  t.eq('merge', [await m.blob.text(), m.rows], ['id,name,city\r\n1,Ada,\r\n2,Alan,\r\n2,Alan,\r\n3,Gr;ace,NY\r\n', 4])
  m = await mergeCsv(files, { ...wish, source: true, skipDuplicates: true })
  t.eq('merge with source, no repeats', [await m.blob.text(), m.duplicates], ['Source file,id,name,city\r\na.csv,1,Ada,\r\na.csv,2,Alan,\r\nb.csv,3,Gr;ace,NY\r\n', 1])

  // A file larger than one read, with quotes and line ends across the borders.
  const row = (i) => `${i},"line ${i}\n""q""",${'x'.repeat(i % 50)}\r\n`
  const large = 'id,text,pad\r\n' + Array.from({ length: 120_000 }, (_, i) => row(i)).join('')
  const bigTable = await openCsv(new Blob([large]))
  t.eq('large file rows', bigTable.info.records, 120_001)
  t.eq('large file row', (await readRows(bigTable, [100_001]))[0], ['100000', 'line 100000\n"q"', ''])
  const pieces = await splitCsv(bigTable, 'x', false, { type: 'files', count: 7 })
  t.check('pieces join to the same file', (await new Blob(pieces.map((p) => p.blob)).text()) === large)
}
