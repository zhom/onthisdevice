import type { Tool } from './types'

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  {
    slug: 'csv-to-json',
    title: 'CSV to JSON',
    h1: 'Convert CSV to JSON online',
    description:
      'Convert CSV or TSV to JSON. The delimiter is detected, and dotted headers such as profile.city can become nested objects. Copy or download the JSON.',
    keywords: [
      'csv to json converter',
      'tsv to json',
      'convert csv file to json',
      'csv parser online',
      'csv to json array',
      'csv to nested json',
    ],
    category: 'data',
    icon: 'FileJson',
    popular: true,
    accepts: ['csv', 'tsv', 'txt'],
    faqs: [
      {
        q: 'Does my CSV get uploaded anywhere?',
        a: 'No. The file is parsed in this browser tab.',
      },
      {
        q: 'How does the delimiter auto-detection work?',
        a: 'The parser reads the first rows and picks the separator that gives a consistent column count. If it is wrong, choose another in the delimiter list.',
      },
      {
        q: 'Why is my ID column a string instead of a number?',
        a: 'Values with leading zeros or more than 15 digits stay text, so no digits are lost. Turn off “Infer value types” to keep every column as text.',
      },
      {
        q: 'Can I build nested JSON from flat columns?',
        a: 'Yes. Turn on “Expand dotted keys”. A header called profile.city becomes { "profile": { "city": … } }, and tags.0 becomes an array item.',
      },
      {
        q: 'What is the difference between the three output shapes?',
        a: '“Array of objects” gives one object per row, “Column arrays” gives one list per column, and “Array of arrays” gives the grid without keys.',
      },
    ],
    related: ['json-to-csv', 'csv-to-excel', 'excel-to-json', 'json-viewer', 'json-to-yaml'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-csv',
    title: 'JSON to CSV',
    h1: 'Convert JSON to CSV online',
    description:
      'Convert JSON to CSV or TSV for a spreadsheet. Nested objects become dotted columns such as contact.email, and you set the column order and quoting.',
    keywords: [
      'json to csv converter',
      'json to excel csv',
      'flatten json to csv',
      'json array to csv',
      'nested json to spreadsheet',
      'json to tsv',
    ],
    category: 'data',
    icon: 'Table2',
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'What JSON shapes are supported?',
        a: 'An array of objects is the usual input. A single object, an array of arrays, and an object of arrays (one per column) also work.',
      },
      {
        q: 'How are nested objects turned into columns?',
        a: 'By their path: { "contact": { "email": "a@b.c" } } becomes a column named contact.email. With flattening off, the nested value stays as JSON in one cell.',
      },
      {
        q: 'What happens to arrays inside a record?',
        a: 'By default an array becomes one JSON-encoded cell such as ["a","b"]. Turn on “Split arrays into columns” to get skills.0, skills.1 and so on.',
      },
      {
        q: 'Why does Excel mangle my accented characters?',
        a: 'Excel expects a UTF-8 byte order mark at the start of the file. Turn on “Add UTF-8 BOM”.',
      },
      {
        q: 'Can I control the column order?',
        a: 'Yes. Keep the source order, sort alphabetically, or type a list. Columns you leave out go at the end.',
      },
    ],
    related: ['csv-to-json', 'json-viewer', 'csv-to-excel', 'excel-to-csv', 'yaml-to-json'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-yaml',
    title: 'JSON to YAML',
    h1: 'Convert JSON to YAML online',
    description:
      'Convert JSON to readable YAML with correct quotes, block text for multi-line strings, optional key sorting and 2 or 4 space indentation.',
    keywords: [
      'json to yaml converter',
      'json to yml',
      'convert json config to yaml',
      'kubernetes yaml from json',
      'json to yaml online',
    ],
    category: 'data',
    icon: 'FileCode2',
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'Will strings that look like numbers stay strings?',
        a: 'Yes. Values such as "007", "1.10", "yes" and "2026-08-16" are quoted, because YAML would read them as a number, boolean or date.',
      },
      {
        q: 'How are multi-line strings written?',
        a: 'As block text with the | sign, which keeps the line breaks. You can switch that off to get quoted strings.',
      },
      {
        q: 'Is the output valid for Kubernetes, Docker Compose and GitHub Actions?',
        a: 'Yes. The output is plain YAML 1.2 with two-space indentation. Add the --- document marker if your pipeline needs one.',
      },
      {
        q: 'Are comments preserved?',
        a: 'JSON has no comments, so the YAML has none.',
      },
    ],
    related: ['yaml-to-json', 'json-viewer', 'json-to-csv', 'csv-to-json', 'markdown-to-html'],
    updated: UPDATED,
  },
  {
    slug: 'yaml-to-json',
    title: 'YAML to JSON',
    h1: 'Convert YAML to JSON online',
    description:
      'Convert YAML to JSON, with support for comments, block text and files with several documents. Errors show the exact line and column.',
    keywords: [
      'yaml to json converter',
      'yml to json',
      'yaml parser online',
      'yaml validator',
      'convert yaml config to json',
    ],
    category: 'data',
    icon: 'Braces',
    accepts: ['yaml', 'yml', 'txt'],
    faqs: [
      {
        q: 'Does it validate my YAML?',
        a: 'Yes. Errors show the line, the column and the text of the line, such as tab indentation or a missing quote.',
      },
      {
        q: 'Are yes and no treated as booleans?',
        a: 'Not by default, because YAML 1.2 has only true and false. Turn on the switch for the older YAML 1.1 rules.',
      },
      {
        q: 'What about a file with several --- documents?',
        a: 'Choose whether to convert only the first document or all of them into one JSON array.',
      },
      {
        q: 'Are anchors and aliases supported?',
        a: 'No. The tool shows an error for &anchor and *alias, so no data is lost without notice. Write the values out in the source first.',
      },
      {
        q: 'What happens to .inf and .nan values?',
        a: 'JSON has neither, so they become null, and the tool shows a notice.',
      },
    ],
    related: ['json-to-yaml', 'json-viewer', 'json-to-csv', 'csv-to-json', 'excel-to-json'],
    updated: UPDATED,
  },
  {
    slug: 'excel-to-csv',
    title: 'Excel to CSV',
    h1: 'Convert Excel to CSV online',
    description:
      'Convert Excel to CSV from XLSX, XLS, XLSM or ODS files. Pick a sheet and a delimiter, or download every sheet as a CSV file in one ZIP.',
    keywords: [
      'xlsx to csv',
      'excel to csv converter',
      'xls to csv',
      'ods to csv',
      'convert spreadsheet to csv',
      'excel sheets to csv zip',
    ],
    category: 'data',
    icon: 'FileSpreadsheet',
    popular: true,
    accepts: ['xlsx', 'xls', 'xlsm', 'xlsb', 'ods', 'csv'],
    faqs: [
      {
        q: 'Is my spreadsheet uploaded to a server?',
        a: 'No. The workbook is read in this browser tab.',
      },
      {
        q: 'Can I export every worksheet at once?',
        a: 'Yes. “Download every sheet as a ZIP” writes one CSV per sheet, numbered in workbook order.',
      },
      {
        q: 'What happens to formulas?',
        a: 'You get the calculated result of each formula. Charts, images and formatting are not part of CSV.',
      },
      {
        q: 'How are dates handled?',
        a: 'Each date keeps the format shown in Excel. You can also choose ISO 8601 (2026-08-16), day/month/year or month/day/year.',
      },
      {
        q: 'Can a password-protected file be converted?',
        a: 'No. Remove the password in Excel with “Save as → Tools → General Options”, then convert that copy.',
      },
    ],
    related: ['excel-to-json', 'csv-to-excel', 'csv-to-json', 'json-to-csv', 'json-viewer'],
    updated: UPDATED,
  },
  {
    slug: 'excel-to-json',
    title: 'Excel to JSON',
    h1: 'Convert Excel to JSON online',
    description:
      'Convert Excel sheets to JSON with real numbers, booleans and ISO dates. Export one sheet, or all sheets keyed by sheet name. Reads XLSX, XLS and ODS.',
    keywords: [
      'xlsx to json',
      'excel to json converter',
      'spreadsheet to json',
      'xls to json',
      'excel sheet to json array',
    ],
    category: 'data',
    icon: 'Sheet',
    accepts: ['xlsx', 'xls', 'xlsm', 'xlsb', 'ods', 'csv'],
    faqs: [
      {
        q: 'Are numbers exported as numbers or strings?',
        a: 'As JSON numbers when “Typed values” is on, with true, false and null for empty cells. Switch it off to get the text that each cell shows.',
      },
      {
        q: 'How are Excel dates converted?',
        a: 'Choose ISO 8601, date only, the displayed text or the raw serial number.',
      },
      {
        q: 'Can I convert every worksheet in one go?',
        a: 'Yes. Pick “All sheets” to get one JSON object with a list of records for each sheet name.',
      },
      {
        q: 'What if two columns share the same header?',
        a: 'The tool adds a suffix to the second one (name, name_2), so no data is lost. Empty headers become column_1, column_2 and so on.',
      },
    ],
    related: ['excel-to-csv', 'csv-to-json', 'json-viewer', 'csv-to-excel', 'json-to-csv'],
    updated: UPDATED,
  },
  {
    slug: 'csv-to-excel',
    title: 'CSV to Excel',
    h1: 'Convert CSV to Excel (XLSX) online',
    description:
      'Convert CSV or TSV to a real .xlsx workbook with fitted column widths, a named sheet, an autofilter and number cells. Opens in Excel without a warning.',
    keywords: [
      'csv to xlsx',
      'csv to excel converter',
      'tsv to excel',
      'convert csv to spreadsheet',
      'csv to xls online',
    ],
    category: 'data',
    icon: 'TableProperties',
    accepts: ['csv', 'tsv', 'txt'],
    faqs: [
      {
        q: 'Is this a real .xlsx file or a renamed CSV?',
        a: 'A real workbook. Excel, LibreOffice, Numbers and Google Sheets open it without a format warning.',
      },
      {
        q: 'Will my leading zeros survive?',
        a: 'Yes. Values with a leading zero stay text. To keep every cell as text, turn off “Convert numbers and booleans”.',
      },
      {
        q: 'Why are my columns already the right width?',
        a: 'The converter measures the longest value in each column and writes the width into the file.',
      },
      {
        q: 'Can I name the worksheet?',
        a: 'Yes, with up to 31 characters. Excel forbids : \\ / ? * [ ], so the tool replaces them.',
      },
    ],
    related: ['excel-to-csv', 'csv-to-json', 'excel-to-json', 'json-to-csv', 'json-viewer'],
    updated: UPDATED,
  },
  {
    slug: 'docx-to-text',
    title: 'DOCX to text',
    h1: 'Convert Word DOCX to plain text',
    description:
      'Extract plain text from Word .docx files with the paragraph breaks kept. Convert many files at once and download them as one ZIP.',
    keywords: [
      'docx to txt',
      'word to text converter',
      'extract text from word document',
      'docx text extractor',
      'word to plain text',
    ],
    category: 'data',
    icon: 'FileType2',
    accepts: ['docx'],
    faqs: [
      {
        q: 'Can it read old .doc files?',
        a: 'No. Open the file in Word or LibreOffice, save it as .docx, and convert that copy.',
      },
      {
        q: 'Are headers, footers and footnotes included?',
        a: 'No. Only the main text and the text in tables are included.',
      },
      {
        q: 'Can I convert several documents at once?',
        a: 'Yes. Drop several .docx files and download the results as one ZIP.',
      },
      {
        q: 'What does “straighten smart quotes” do?',
        a: 'It changes curly quotes and long dashes back to plain ones, for code or a CSV.',
      },
    ],
    related: ['docx-to-markdown', 'markdown-to-html', 'html-to-markdown', 'pdf-to-text', 'word-counter'],
    updated: UPDATED,
  },
  {
    slug: 'docx-to-markdown',
    title: 'DOCX to Markdown',
    h1: 'Convert Word DOCX to Markdown',
    description:
      'Convert Word .docx files to Markdown with headings, lists, links, bold, italic and tables kept. Word tables become GitHub Markdown tables.',
    keywords: [
      'docx to markdown',
      'word to markdown converter',
      'doc to md',
      'word document to md file',
      'convert word to github markdown',
    ],
    category: 'data',
    icon: 'FileText',
    accepts: ['docx'],
    faqs: [
      {
        q: 'Which Word features survive the conversion?',
        a: 'Headings 1–6, nested lists, links, bold, italic, strikethrough, quotes, inline code and tables.',
      },
      {
        q: 'How are Word tables converted?',
        a: 'They become GitHub Markdown tables. The first row is the header, cell alignment is kept, and line breaks in a cell become <br>.',
      },
      {
        q: 'What happens to images in the document?',
        a: 'They are left out by default. Turn on image embedding to put each picture into the file as a base64 data URI, which makes it much larger.',
      },
      {
        q: 'Why does my styled text lose its formatting?',
        a: 'Markdown has no fonts, colors or sizes. If a heading is missing, give it a heading style in Word.',
      },
    ],
    related: ['docx-to-text', 'html-to-markdown', 'markdown-to-html', 'json-viewer', 'pdf-to-word'],
    updated: UPDATED,
  },
  {
    slug: 'markdown-to-html',
    title: 'Markdown to HTML',
    h1: 'Convert Markdown to HTML online',
    description:
      'Convert Markdown to HTML with a live preview, GitHub tables and task lists. Scripts, iframes and event handlers are removed from the output.',
    keywords: [
      'markdown to html converter',
      'md to html',
      'markdown preview online',
      'markdown renderer',
      'github flavored markdown to html',
    ],
    category: 'data',
    icon: 'Code2',
    popular: true,
    accepts: ['md', 'markdown', 'txt'],
    faqs: [
      {
        q: 'Is the HTML output safe to publish?',
        a: 'Scripts, styles, iframes, on* event handlers and javascript: links are removed, and the tool shows what it removed.',
      },
      {
        q: 'Which Markdown dialect is used?',
        a: 'CommonMark plus the GitHub extensions: tables, task lists, strikethrough and automatic links. Turn GFM off for plain CommonMark.',
      },
      {
        q: 'What does the “Full HTML document” toggle add?',
        a: 'A doctype, meta tags, a title and a stylesheet for light and dark mode, so you can open the file directly.',
      },
      {
        q: 'Why do my single line breaks disappear?',
        a: 'In standard Markdown, a single new line is a space. Turn on “Single newline = <br>” to get the behavior of GitHub comments and chat apps.',
      },
      {
        q: 'Can I link to individual headings?',
        a: 'Yes. By default every heading gets an id such as #getting-started.',
      },
    ],
    related: ['html-to-markdown', 'docx-to-markdown', 'json-viewer', 'json-to-yaml', 'docx-to-text'],
    updated: UPDATED,
  },
  {
    slug: 'html-to-markdown',
    title: 'HTML to Markdown',
    h1: 'Convert HTML to Markdown online',
    description:
      'Convert HTML to Markdown. You choose the heading style, bullet markers, code blocks, link style and GitHub tables. Paste a part of a page or all of it.',
    keywords: [
      'html to markdown converter',
      'html to md',
      'web page to markdown',
      'turndown online',
      'convert html table to markdown',
    ],
    category: 'data',
    icon: 'FileDown',
    accepts: ['html', 'htm', 'txt'],
    faqs: [
      {
        q: 'Can I paste a whole web page?',
        a: 'Yes. With “Body only” on, the tool ignores the <head> with its scripts and styles.',
      },
      {
        q: 'Are HTML tables converted?',
        a: 'Yes, into GitHub Markdown tables. The first row becomes the header, and align attributes are kept.',
      },
      {
        q: 'Why is some markup left as raw HTML?',
        a: 'Markdown has no syntax for some elements, so they stay as HTML, which Markdown allows.',
      },
      {
        q: 'What is the difference between inline and reference links?',
        a: 'Inline puts the URL next to the text as [text](url). Reference writes [text][1] and lists the URLs at the end.',
      },
    ],
    related: ['markdown-to-html', 'docx-to-markdown', 'docx-to-text', 'json-viewer', 'json-to-yaml'],
    updated: UPDATED,
  },
  {
    slug: 'json-viewer',
    title: 'JSON viewer',
    h1: 'JSON viewer, formatter and validator',
    description:
      'View JSON as a collapsible tree with search and the path of each value, such as $.store.books[2].title. Also formats, minifies and validates JSON.',
    keywords: [
      'json viewer online',
      'json tree viewer',
      'json beautifier',
      'json validator',
      'json pretty print',
      'json path finder',
    ],
    category: 'data',
    icon: 'ListTree',
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'How large a document can it handle?',
        a: 'A few megabytes on a normal laptop. A node with many children shows the first 300 and a note about the rest.',
      },
      {
        q: 'Where do I find the path to a value?',
        a: 'Click any row. Its path, for example $.store.books[2].title, shows above the tree with a copy button.',
      },
      {
        q: 'What does the search box match?',
        a: 'Keys and values, in upper or lower case. Matches stay visible with their parents open.',
      },
      {
        q: 'How exact is the error reporting?',
        a: 'It shows the line, the column and the wrong character.',
      },
    ],
    related: ['csv-to-json', 'json-to-csv', 'json-to-yaml', 'yaml-to-json', 'json-formatter'],
    updated: UPDATED,
  },
]
