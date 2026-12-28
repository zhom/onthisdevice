import type { Tool } from './types'

/**
 * Round-2 batch `pdf-secure`: encryption, exact-size compression and document
 * conversion. Every entry here has its own page, its own copy and its own FAQs.
 */

const UPDATED = '2026-11-01'

/** The compress-to-a-size family: one component, seven distinct pages. */
interface TargetPage {
  slug: string
  title: string
  h1: string
  description: string
  keywords: string[]
  faqs: { q: string; a: string }[]
  related: string[]
  icon: string
  popular?: boolean
}

const TARGET_PAGES: TargetPage[] = [
  {
    slug: 'compress-pdf-to-100kb',
    title: 'Compress PDF to 100KB',
    h1: 'Compress a PDF to under 100 KB',
    description:
      'Compress a PDF to under 100 KB for government and university upload forms. The tool finds the best JPEG quality for each page that fits.',
    keywords: [
      'reduce pdf size to 100kb',
      'pdf 100kb converter',
      'compress pdf below 100kb',
      'pdf size reducer 100kb',
    ],
    icon: 'Gauge',
    faqs: [
      {
        q: 'Will my scanned ID still be readable at 100 KB?',
        a: 'One page usually stays readable. With more than about four pages, 100 KB starts to look rough. The result shows the quality of each page.',
      },
      {
        q: 'What if the file is already under 100 KB?',
        a: 'The tool tells you. Upload it unchanged.',
      },
      {
        q: 'Does the text stay searchable?',
        a: 'No. Each page becomes an image. To keep the text, use the lossless clean-up in Compress PDF.',
      },
      {
        q: 'Is there a page limit?',
        a: 'No, but each page gets less space. More than about 10 pages look bad at 100 KB.',
      },
    ],
    related: ['compress-pdf-to-200kb', 'compress-pdf-to-size', 'compress-pdf', 'compress-image'],
  },
  {
    slug: 'compress-pdf-to-200kb',
    title: 'Compress PDF to 200KB',
    h1: 'Compress a PDF to under 200 KB',
    description:
      'Compress a PDF to under 200 KB for job portals, exam boards and visa forms. The result shows the final size and the JPEG quality of each page.',
    keywords: [
      'reduce pdf to 200kb',
      'pdf compressor 200kb',
      '200kb pdf online',
      'compress pdf below 200kb',
    ],
    icon: 'Gauge',
    faqs: [
      {
        q: 'How much better is 200 KB than 100 KB?',
        a: 'A two-page document that shows blocks at 100 KB usually looks clean at 200 KB.',
      },
      {
        q: 'Which upload forms use a 200 KB limit?',
        a: 'Many Indian job portals and exam systems (SSC, UPSC, IBPS), and some university application systems.',
      },
      {
        q: 'Can I compress several documents to 200 KB one after another?',
        a: 'Yes. Drop the next file on the same page.',
      },
      {
        q: 'What decides how much quality I lose?',
        a: 'Mainly the number of pages, because they share the 200 KB. Simple pages leave more space for dense ones.',
      },
    ],
    related: ['compress-pdf-to-100kb', 'compress-pdf-to-300kb', 'compress-pdf-to-size', 'split-pdf'],
  },
  {
    slug: 'compress-pdf-to-300kb',
    title: 'Compress PDF to 300KB',
    h1: 'Compress a PDF to under 300 KB',
    description:
      'Compress a PDF to under 300 KB for an upload form. A scan of three to six pages gets about 50 KB a page, which stays readable at 100 DPI.',
    keywords: [
      'reduce pdf to 300kb',
      'pdf 300kb compressor',
      'compress pdf below 300kb',
      '300 kb pdf',
    ],
    icon: 'Gauge',
    faqs: [
      {
        q: 'Is 300 KB enough for a multi-page document?',
        a: 'For three to six pages of scanned text, yes. Pages with photos look softer.',
      },
      {
        q: 'Why is my result 291 KB when the target is 300 KB?',
        a: 'JPEG size changes in steps, and the next quality step would be over the limit.',
      },
      {
        q: 'Can I keep the color?',
        a: 'Yes, by default. Grayscale usually saves another 10 to 25 percent.',
      },
      {
        q: 'Does this work on a phone?',
        a: 'Yes, but it is slower, and a very large scan can use up the memory of a mobile browser.',
      },
    ],
    related: ['compress-pdf-to-200kb', 'compress-pdf-to-500kb', 'compress-pdf-to-size', 'compress-pdf'],
  },
  {
    slug: 'compress-pdf-to-500kb',
    title: 'Compress PDF to 500KB',
    h1: 'Compress a PDF to under 500 KB',
    description:
      'Compress a PDF to under 500 KB for email attachments and upload forms. The tool chooses 72 to 200 DPI and keeps as much detail as fits.',
    keywords: [
      'reduce pdf to 500kb',
      'compress pdf 500kb',
      'pdf under 500kb',
      '0.5 mb pdf compressor',
    ],
    icon: 'Gauge',
    faqs: [
      {
        q: 'Is 500 KB a sensible target for emailing?',
        a: 'Yes. It passes all common mail limits (5 to 25 MB) and opens fast on a phone.',
      },
      {
        q: 'Will 500 KB keep a photo-heavy brochure looking good?',
        a: 'Partly. A ten-page brochure at 500 KB shows bands in gradients. Try 1 MB or 2 MB first.',
      },
      {
        q: 'Can I choose the rendering resolution myself?',
        a: 'Yes: 72, 110, 150 or 200 DPI. A higher DPI keeps small print sharp but lowers the JPEG quality.',
      },
      {
        q: 'Does compressing remove metadata?',
        a: 'Yes. The new file has no author, dates or XMP data from the original.',
      },
    ],
    related: ['compress-pdf-to-300kb', 'compress-pdf-to-1mb', 'compress-pdf-to-size', 'merge-pdf'],
  },
  {
    slug: 'compress-pdf-to-1mb',
    title: 'Compress PDF to 1MB',
    h1: 'Compress a PDF to under 1 MB',
    description:
      'Compress a PDF to under 1 MB with the pages still easy to read. A document of ten pages or fewer usually shows little visible loss at this size.',
    keywords: [
      'compress pdf to 1mb',
      'reduce pdf under 1mb',
      'pdf 1 mb limit',
      'shrink pdf to 1mb',
    ],
    icon: 'Shrink',
    faqs: [
      {
        q: 'How much quality do I lose at 1 MB?',
        a: 'Usually very little with ten pages or fewer. The result shows the JPEG quality of each page. Above about 70, you hardly see a difference.',
      },
      {
        q: 'My scan is 40 MB. Can it really come down to 1 MB?',
        a: 'Almost always. Phone scanners save very large images. At 110 DPI, a page has about 90 percent fewer pixels.',
      },
      {
        q: 'Is there a size limit on the file I start with?',
        a: 'Only the memory of your device. A 500 MB scan can work in a desktop browser.',
      },
    ],
    related: ['compress-pdf-to-500kb', 'compress-pdf-to-2mb', 'compress-pdf-to-size', 'compress-pdf'],
  },
  {
    slug: 'compress-pdf-to-2mb',
    title: 'Compress PDF to 2MB',
    h1: 'Compress a PDF to under 2 MB',
    description:
      'Compress a PDF to under 2 MB with little visible loss. Twenty to sixty pages of scanned text fit at this size and stay readable.',
    keywords: [
      'compress pdf to 2mb',
      'reduce pdf under 2mb',
      'pdf 2 mb limit',
      'large pdf compressor',
    ],
    icon: 'Shrink',
    faqs: [
      {
        q: 'What kind of document suits a 2 MB target?',
        a: 'Long ones: twenty to sixty pages of scanned text.',
      },
      {
        q: 'Will a 300-page document work?',
        a: 'It runs, but each page gets only a few kilobytes and looks bad. Split the document first.',
      },
      {
        q: 'How long does a large document take?',
        a: 'About a third to half a second per page on a laptop.',
      },
      {
        q: 'Can I stop it halfway?',
        a: 'Yes. Your original file does not change.',
      },
    ],
    related: ['compress-pdf-to-1mb', 'compress-pdf-to-size', 'split-pdf', 'compress-pdf'],
  },
  {
    slug: 'compress-pdf-to-size',
    title: 'Compress PDF to a Size',
    h1: 'Compress a PDF to any size you choose',
    description:
      'Compress a PDF to the size you type in KB or MB. The tool finds the highest JPEG quality that fits under the limit of your upload form.',
    keywords: [
      'compress pdf to exact size',
      'pdf size reducer custom',
      'pdf to specific kb',
      'target size pdf compressor',
    ],
    icon: 'Gauge',
    faqs: [
      {
        q: 'How does the search work?',
        a: 'Each page is encoded up to nine times to find the best quality that fits its share of the limit. If the lowest quality is still too large, the page gets smaller in pixels.',
      },
      {
        q: 'Is there a smallest possible size?',
        a: 'Yes. Each page needs a few hundred bytes, even without an image. The tool tells you when it cannot reach your target.',
      },
      {
        q: 'Can I aim for a size in MB?',
        a: 'Yes. Change the unit next to the number.',
      },
      {
        q: 'Is the target the size of the whole file?',
        a: 'Yes. The result shows how the space was divided between the pages.',
      },
    ],
    related: [
      'compress-pdf-to-100kb',
      'compress-pdf-to-1mb',
      'compress-pdf',
      'compress-image',
      'pdf-page-counter',
    ],
  },
]

const TARGET_TOOLS: Tool[] = TARGET_PAGES.map((page) => ({
  slug: page.slug,
  title: page.title,
  h1: page.h1,
  description: page.description,
  keywords: page.keywords,
  category: 'pdf',
  icon: page.icon,
  ...(page.popular ? { popular: true } : {}),
  accepts: ['pdf'],
  faqs: page.faqs,
  related: page.related,
  updated: UPDATED,
}))

export const tools: Tool[] = [
  /* ---------------------------------------------------------------- *
   * Encryption
   * ---------------------------------------------------------------- */
  {
    slug: 'password-protect-pdf',
    title: 'Password Protect PDF',
    h1: 'Password protect a PDF with AES-256',
    description:
      'Set a password on a PDF with AES-256 encryption, and limit printing, copying and editing. The file and the password stay in this tab.',
    keywords: [
      'encrypt pdf',
      'add password to pdf',
      'lock pdf',
      'pdf password protection',
      'aes-256 pdf',
    ],
    category: 'pdf',
    icon: 'FileLock2',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What encryption is used?',
        a: 'AES-256 with the PDF 2.0 standard security handler (version 5, revision 6), the strongest in the PDF standard.',
      },
      {
        q: 'Can you recover my password if I lose it?',
        a: 'No, and nobody else can. Save it in a password manager before you download the file.',
      },
      {
        q: 'What is the difference between the open password and the owner password?',
        a: 'The open password is needed to read the document. The owner password removes the limits on printing, copying and editing.',
      },
      {
        q: 'Do the limits stop people from printing?',
        a: 'Only in readers that respect them, which common readers do. Some programs ignore them. Only the open password makes the content unreadable.',
      },
      {
        q: 'How do I know the encryption worked?',
        a: 'The tool opens the new file with your password and counts the pages. If that fails, it tells you.',
      },
    ],
    related: ['unlock-pdf', 'compress-pdf-to-size', 'merge-pdf', 'password-generator', 'watermark-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'unlock-pdf',
    title: 'Unlock PDF',
    h1: 'Unlock a PDF and remove its password',
    description:
      'Unlock a PDF with its password, or remove print and copy restrictions without one. Text, links, bookmarks and form fields stay where possible.',
    keywords: [
      'remove pdf password',
      'pdf password remover',
      'decrypt pdf',
      'remove pdf restrictions',
      'unlock secured pdf',
    ],
    category: 'pdf',
    icon: 'LockOpen',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Can it find a password I do not know?',
        a: 'No. The tool does not guess passwords.',
      },
      {
        q: 'My PDF opens but I cannot print or copy. Can I fix that?',
        a: 'Yes, and you do not need a password. Drop the file in and press Remove protection.',
      },
      {
        q: 'Does unlocking damage the file?',
        a: 'Normally not. Text, links, bookmarks and form fields stay. If a file cannot be decrypted that way, its pages are saved as images, and the tool tells you.',
      },
      {
        q: 'Which encryption schemes are supported?',
        a: 'All standard ones: RC4 40-bit and 128-bit, AES-128 and AES-256 (revisions 2 to 6). Rights management systems of other companies are not supported.',
      },
      {
        q: 'Is it legal to remove a password?',
        a: 'It depends on the document and the country. Remove protection only from files you are allowed to use.',
      },
    ],
    related: ['password-protect-pdf', 'compress-pdf', 'merge-pdf', 'pdf-to-text', 'split-pdf'],
    updated: UPDATED,
  },

  ...TARGET_TOOLS,

  /* ---------------------------------------------------------------- *
   * Document conversion
   * ---------------------------------------------------------------- */
  {
    slug: 'pdf-to-markdown',
    title: 'PDF to Markdown',
    h1: 'Convert a PDF to Markdown',
    description:
      'Convert a PDF to Markdown with headings, lists and tables found from the page layout. Paste the result into a chatbot, a wiki or a docs site.',
    keywords: [
      'pdf to md',
      'convert pdf to markdown',
      'pdf to markdown for chatgpt',
      'extract pdf structure',
    ],
    category: 'pdf-convert',
    icon: 'FileCode2',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How are headings found?',
        a: 'From the font size. The most common size is body text, and larger sizes become heading levels one to four.',
      },
      {
        q: 'What does Markdown give me over plain text?',
        a: 'Headings, lists and tables. This helps language models, and you can paste it into Obsidian, Notion or a static site.',
      },
      {
        q: 'Does it work on scanned documents?',
        a: 'Not directly. Run OCR PDF on this site first, then convert the new file.',
      },
      {
        q: 'What happens to tables?',
        a: 'Three or more lines with matching columns become a table. Tables with merged cells come out as ordinary lines. You can turn table detection off.',
      },
      {
        q: 'What does “Copy for ChatGPT” do?',
        a: 'It copies the text to your clipboard. When you paste it into a chatbot, it goes to that company, so check that you may share it.',
      },
    ],
    related: ['pdf-to-text', 'pdf-to-word', 'markdown-to-word', 'markdown-to-pdf', 'docx-to-markdown'],
    updated: UPDATED,
  },
  {
    slug: 'pdf-to-excel',
    title: 'PDF to Excel',
    h1: 'Convert PDF tables to Excel',
    description:
      'Convert the tables of a PDF to an .xlsx workbook with one sheet per page. Check the columns in a live preview and correct them with a slider.',
    keywords: [
      'pdf to xlsx',
      'extract table from pdf',
      'pdf table to excel',
      'convert pdf spreadsheet',
    ],
    category: 'pdf-convert',
    icon: 'Sheet',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How are columns detected?',
        a: 'From the positions of the text. Text that starts at about the same horizontal position becomes one column.',
      },
      {
        q: 'One column is being split into two. How do I fix it?',
        a: 'Raise the column snapping value. If two columns are joined, lower it.',
      },
      {
        q: 'Will this read a scanned bank statement?',
        a: 'Not directly, because a scan has no text. Run OCR PDF on this site first and check every number, or ask the bank for the original file.',
      },
      {
        q: 'Where does each page end up in the workbook?',
        a: 'On its own sheet, named “Page 1”, “Page 2” and so on.',
      },
      {
        q: 'Is my financial data uploaded to check the table?',
        a: 'No. The workbook is made in this browser tab.',
      },
    ],
    related: ['pdf-to-csv', 'excel-to-pdf', 'excel-to-csv', 'pdf-to-text', 'csv-to-excel'],
    updated: UPDATED,
  },
  {
    slug: 'pdf-to-csv',
    title: 'PDF to CSV',
    h1: 'Convert PDF tables to CSV',
    description:
      'Convert the tables of a PDF to one plain CSV file, with a blank line between pages. Copy the result or download it.',
    keywords: [
      'pdf table to csv',
      'convert pdf to csv',
      'pdf data extraction csv',
      'pdf to comma separated',
    ],
    category: 'pdf-convert',
    icon: 'Table2',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why choose CSV over Excel?',
        a: 'CSV suits scripts, databases and version control. Choose Excel if a person will edit the table.',
      },
      {
        q: 'How are pages separated in the output?',
        a: 'All pages go into one file, with a blank line between them.',
      },
      {
        q: 'What about commas and quotes inside a cell?',
        a: 'The cell is put in quotes, and quotes inside it are doubled (RFC 4180). Excel, Numbers and LibreOffice read this correctly.',
      },
      {
        q: 'Can I copy the result instead of downloading it?',
        a: 'Yes. Press Copy CSV.',
      },
    ],
    related: ['pdf-to-excel', 'csv-to-pdf', 'csv-to-json', 'json-to-csv', 'excel-to-csv'],
    updated: UPDATED,
  },
  {
    slug: 'excel-to-pdf',
    title: 'Excel to PDF',
    h1: 'Convert an Excel workbook to PDF',
    description:
      'Convert .xlsx sheets to a PDF table with a repeated header row, columns that fit the page width, and a landscape option for wide tables.',
    keywords: [
      'xlsx to pdf',
      'spreadsheet to pdf',
      'convert excel to pdf online',
      'xls to pdf converter',
    ],
    category: 'pdf-convert',
    icon: 'FileSpreadsheet',
    accepts: ['xlsx', 'xls', 'xlsm', 'ods', 'csv'],
    faqs: [
      {
        q: 'Are formulas recalculated?',
        a: 'No. The PDF shows the values that were saved in the file.',
      },
      {
        q: 'Does it keep my cell colors and fonts?',
        a: 'No. You get a plain table with optional stripes and grid lines. For the same look, print to PDF from Excel.',
      },
      {
        q: 'My table is very wide. What are my options?',
        a: 'Use landscape, A3 or a smaller font. Fit-to-width is on by default, so no column is cut off.',
      },
      {
        q: 'Can I export only one worksheet?',
        a: 'Yes. Choose one sheet or all of them.',
      },
      {
        q: 'Which characters might not survive?',
        a: 'Greek, Cyrillic, Arabic, Chinese, Japanese, Korean and other text outside Western European alphabets. It becomes question marks, and the tool shows how many.',
      },
    ],
    related: ['csv-to-pdf', 'pdf-to-excel', 'excel-to-csv', 'excel-to-json', 'word-to-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'csv-to-pdf',
    title: 'CSV to PDF',
    h1: 'Convert a CSV file to a PDF table',
    description:
      'Convert a CSV file to a printable PDF table with a repeated header row and automatic column widths. The delimiter is detected.',
    keywords: [
      'csv to pdf converter',
      'print csv as pdf',
      'comma separated to pdf',
      'tsv to pdf',
    ],
    category: 'pdf-convert',
    icon: 'FileType2',
    accepts: ['csv', 'tsv', 'txt'],
    faqs: [
      {
        q: 'Does it detect the delimiter automatically?',
        a: 'Yes: commas, semicolons, tabs and pipes.',
      },
      {
        q: 'What happens to a very long CSV?',
        a: 'It continues on as many pages as necessary, with the header row at the top of each page.',
      },
      {
        q: 'Can I control how the table looks?',
        a: 'Yes. Set the paper size, orientation, font size, grid lines, stripes, repeated header and fit-to-width. Long cells wrap to at most four lines.',
      },
      {
        q: 'Is a CSV containing personal data safe here?',
        a: 'Yes. The file is read in this browser tab and is not sent anywhere.',
      },
    ],
    related: ['excel-to-pdf', 'pdf-to-csv', 'csv-to-excel', 'csv-to-json', 'text-to-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'pages-to-pdf',
    title: 'Pages to PDF',
    h1: 'Open an Apple Pages file as a PDF',
    description:
      'Convert an Apple Pages file to PDF on Windows, Linux or a phone, without Pages or iCloud. Newer files give only the first page.',
    keywords: [
      'open pages file on windows',
      'apple pages to pdf',
      '.pages converter',
      'pages file viewer',
    ],
    category: 'pdf-convert',
    icon: 'Sparkles',
    accepts: ['pages', 'zip'],
    faqs: [
      {
        q: 'How can this work without Pages installed?',
        a: 'Pages saves a preview inside the file, and this tool takes it out. Older files hold a full PDF. Newer files hold only an image of the first page.',
      },
      {
        q: 'Do I get the whole document?',
        a: 'Only from older files. For a newer file, ask the sender for File → Export To → PDF in Pages.',
      },
      {
        q: 'It says there is no preview inside. What now?',
        a: 'Ask the sender to export a PDF from Pages (File → Export To → PDF).',
      },
      {
        q: 'My .pages file is a folder. What can I do?',
        a: 'Compress the folder to a .zip and drop that here.',
      },
      {
        q: 'Can I convert several at once?',
        a: 'Yes. Download them one by one or as one ZIP.',
      },
    ],
    related: ['keynote-to-pdf', 'numbers-to-pdf', 'word-to-pdf', 'pdf-to-jpg', 'merge-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'keynote-to-pdf',
    title: 'Keynote to PDF',
    h1: 'Open an Apple Keynote file as a PDF',
    description:
      'Convert a Keynote .key file to PDF on Windows, Linux or a phone, without Keynote. Newer files give only the first slide.',
    keywords: [
      'open keynote on windows',
      'key to pdf',
      'keynote converter',
      'apple presentation to pdf',
    ],
    category: 'pdf-convert',
    icon: 'Presentation',
    accepts: ['key', 'zip'],
    faqs: [
      {
        q: 'Do I get one page per slide?',
        a: 'Only from older files. Newer files hold only an image of the first slide. For every slide, use File → Export To → PDF in Keynote.',
      },
      {
        q: 'What happens to animations and presenter notes?',
        a: 'They are not in the PDF. Each slide shows its final state.',
      },
      {
        q: 'Are embedded videos included?',
        a: 'No. The PDF shows a still picture in place of the video.',
      },
    ],
    related: ['pages-to-pdf', 'numbers-to-pdf', 'pdf-to-jpg', 'merge-pdf', 'compress-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'numbers-to-pdf',
    title: 'Numbers to PDF',
    h1: 'Open an Apple Numbers file as a PDF',
    description:
      'Convert an Apple Numbers file to PDF on Windows, Linux or a phone, without Numbers. Newer files give only the first sheet.',
    keywords: [
      'open numbers file on windows',
      'numbers to pdf',
      'apple spreadsheet converter',
      '.numbers viewer',
    ],
    category: 'pdf-convert',
    icon: 'Table',
    accepts: ['numbers', 'zip'],
    faqs: [
      {
        q: 'Can I edit the numbers in the PDF?',
        a: 'No. For the data, ask the sender for File → Export To → Excel or CSV in Numbers.',
      },
      {
        q: 'Are charts included?',
        a: 'Yes, as they look in the preview.',
      },
      {
        q: 'Do all the sheets come through?',
        a: 'Only from older files. Newer files hold only an image of the first sheet. For every sheet, use File → Export To → PDF in Numbers.',
      },
      {
        q: 'Can I then convert that PDF to Excel?',
        a: 'From an older file, you can try PDF to Excel on the result. Merged cells and charts are lost.',
      },
    ],
    related: ['pages-to-pdf', 'keynote-to-pdf', 'pdf-to-excel', 'excel-to-pdf', 'pdf-to-csv'],
    updated: UPDATED,
  },

  /* ---------------------------------------------------------------- *
   * Word output
   * ---------------------------------------------------------------- */
  {
    slug: 'markdown-to-word',
    title: 'Markdown to Word',
    h1: 'Convert Markdown to a Word .docx file',
    description:
      'Convert Markdown to a Word .docx file, for example the answer of a chatbot. Headings, lists and tables use the built-in Word styles.',
    keywords: [
      'md to docx',
      'markdown to docx',
      'convert markdown to word',
      'chatgpt output to word',
    ],
    category: 'data',
    icon: 'FileType',
    accepts: ['md', 'markdown', 'txt'],
    faqs: [
      {
        q: 'Which programs open the file?',
        a: 'Word 2007 and later, LibreOffice, Pages and Google Docs.',
      },
      {
        q: 'Which Markdown features are supported?',
        a: 'Headings, bold, italic, strikethrough, code, links, nested lists, task lists, quotes, horizontal lines and tables.',
      },
      {
        q: 'Why do headings use Word styles?',
        a: 'With styles, the navigation pane, the table of contents and your company template work.',
      },
      {
        q: 'Are the bullets real Word lists?',
        a: 'Yes. The numbers update when you edit the list.',
      },
    ],
    related: ['html-to-word', 'text-to-word', 'markdown-to-pdf', 'markdown-to-html', 'docx-to-markdown'],
    updated: UPDATED,
  },
  {
    slug: 'html-to-word',
    title: 'HTML to Word',
    h1: 'Convert HTML to a Word .docx file',
    description:
      'Convert HTML to Word: paste HTML or drop an .html file and get a .docx file with real heading styles, working lists and tables.',
    keywords: [
      'html to docx',
      'webpage html to word',
      'convert html to word document',
      'html table to word',
    ],
    category: 'data',
    icon: 'CodeXml',
    accepts: ['html', 'htm'],
    faqs: [
      {
        q: 'What happens to the HTML?',
        a: 'The tool keeps headings, emphasis, lists, tables, links and code, and writes them with Word styles.',
      },
      {
        q: 'Are CSS styles kept?',
        a: 'No. Colors, fonts and layout are dropped, so the document follows your Word template.',
      },
      {
        q: 'What about images?',
        a: 'Each image becomes a short note in the text, because the page does not load files from other sites. Insert the pictures in Word.',
      },
      {
        q: 'Can I convert a whole saved web page?',
        a: 'Yes. Navigation and footer text come with it, so delete them in Word.',
      },
    ],
    related: ['markdown-to-word', 'text-to-word', 'html-to-markdown', 'markdown-to-html', 'html-entity-encoder'],
    updated: UPDATED,
  },
  {
    slug: 'text-to-word',
    title: 'Text to Word',
    h1: 'Convert plain text to a Word .docx file',
    description:
      'Convert a .txt file or pasted text to a Word .docx file. Blank lines start paragraphs, and bullets and headings in capitals are detected.',
    keywords: [
      'txt to docx',
      'text file to word',
      'convert txt to word online',
      'notepad to word',
    ],
    category: 'data',
    icon: 'Type',
    accepts: ['txt', 'text'],
    faqs: [
      {
        q: 'How does it decide where paragraphs end?',
        a: 'At blank lines. Single line breaks are joined into flowing text unless you turn on “Keep every line break”.',
      },
      {
        q: 'When should I keep every line break?',
        a: 'For poems, addresses, logs and song lyrics. Leave it off for text with fixed line lengths, such as old emails.',
      },
      {
        q: 'What does the heading option do?',
        a: 'A short line in capitals on its own, with no period at the end, becomes a Heading 2. Turn it off if your text uses capitals for other reasons.',
      },
      {
        q: 'Are bullets recognized?',
        a: 'Yes. Lines that start with -, * or • become a Word bulleted list.',
      },
    ],
    related: ['markdown-to-word', 'html-to-word', 'text-to-pdf', 'word-counter', 'case-converter'],
    updated: UPDATED,
  },
]
