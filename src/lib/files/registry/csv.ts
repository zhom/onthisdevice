import type { Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'

export const tools: Tool[] = [
  {
    slug: 'csv-viewer',
    title: 'CSV Viewer',
    h1: 'CSV viewer for files of any size',
    description: 'Open a CSV or TSV file as a table and search, sort and filter it. Files with millions of rows work, and no cell is changed as in Excel.',
    keywords: ['open csv file online', 'csv file viewer', 'csv reader', 'view csv without excel', 'large csv viewer', 'tsv viewer', 'csv table viewer', 'open large csv file', 'search csv file', 'sort csv online'],
    category: 'data',
    icon: 'Table',
    popular: true,
    accepts: ['csv', 'tsv', 'txt'],
    faqs: [
      { q: 'How large can the file be?', a: 'The page needs about 8 bytes of memory for each row, so ten million rows take 80 MB. The file itself is read from the disk in small pieces.' },
      { q: 'Does it change my file?', a: 'No. It only reads. Leading zeros, long numbers and dates appear as they are in the file.' },
      { q: 'Can I edit cells?', a: 'No. You can search, sort and save the visible rows as a new CSV. To edit, open the file in a spreadsheet or a text editor.' },
      { q: 'Why is everything in one column?', a: 'The page took the wrong delimiter. Open Delimiter and characters and choose semicolon, tab or comma.' },
    ],
    related: ['split-csv', 'merge-csv-files', 'csv-to-excel', 'csv-to-json', 'anonymize-csv'],
    updated: UPDATED,
  },
  {
    slug: 'split-csv',
    title: 'Split CSV',
    h1: 'Split a CSV file',
    description: 'Split a large CSV into smaller files by rows, size, number of files or the values in a column. Every part keeps the column names.',
    keywords: ['csv splitter', 'split large csv file', 'split csv by rows', 'divide csv into multiple files', 'split csv by column value', 'break up csv file', 'csv file too large for excel', 'split csv with header', 'split csv into chunks', 'csv cutter'],
    category: 'data',
    icon: 'Split',
    accepts: ['csv', 'tsv', 'txt'],
    faqs: [
      { q: 'Does each file get the header?', a: 'Yes, when the first row has the column names. Turn the switch off for a file without them, and no row is repeated.' },
      { q: 'Can a row be cut in the middle?', a: 'No. The page knows quoted cells with line breaks inside and cuts only after a complete row.' },
      { q: 'How do I split a file for Excel?', a: 'Choose Rows in each file and enter 1,000,000. Excel opens at most 1,048,576 rows in one sheet.' },
      { q: 'Can I get one file for each customer or country?', a: 'Yes. Choose The values in a column and pick the column. Up to 2,000 different values are possible.' },
    ],
    related: ['merge-csv-files', 'csv-viewer', 'csv-to-excel', 'zip-files', 'split-text'],
    updated: UPDATED,
  },
  {
    slug: 'merge-csv-files',
    title: 'Merge CSV Files',
    h1: 'Merge CSV files into one',
    description: 'Combine CSV files into one, even when their columns, delimiters and encodings differ. Columns are matched by name and repeated rows can go.',
    keywords: ['combine csv files', 'join csv files', 'csv merger', 'merge multiple csv into one', 'append csv files', 'csv joiner online', 'concatenate csv', 'merge csv with different columns', 'combine excel csv files'],
    category: 'data',
    icon: 'Merge',
    accepts: ['csv', 'tsv', 'txt'],
    faqs: [
      { q: 'What if the columns are in a different order?', a: 'The page matches them by name, so every value lands in the right column. The order of the first file is used.' },
      { q: 'What if a file has extra columns?', a: 'They are added at the end. Rows from files without that column have an empty cell there.' },
      { q: 'Does it join rows by an ID, like a lookup?', a: 'No. It puts the rows of all files under each other. To look up values by an ID, use XLOOKUP in a spreadsheet or a database.' },
      { q: 'Can I merge Excel files?', a: 'Convert each one with Excel to CSV first, then merge the results here.' },
    ],
    related: ['split-csv', 'csv-viewer', 'excel-to-csv', 'csv-to-excel', 'csv-to-sql'],
    updated: UPDATED,
  },
]
