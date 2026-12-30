import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'merge-pdf',
    title: 'Merge PDF',
    h1: 'Merge PDF files into one',
    description:
      'Merge PDF files into one document. Drag the files into order and set a page range for each file, such as 1-3, 8, 12-.',
    keywords: [
      'combine pdf',
      'join pdf files',
      'pdf merger',
      'merge pdf offline',
      'append pdf',
      'concatenate pdf',
    ],
    category: 'pdf',
    icon: 'FileStack',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Is there a file size or file count limit?',
        a: 'Each PDF can have up to 500 MB. How many you can add depends on the memory of your device: a few hundred megabytes in total are fine on a laptop, less on an older phone.',
      },
      {
        q: 'Can I merge only some pages from a file?',
        a: 'Yes. Type a range such as 1-3, 8, 12- next to the file. Leave it empty to use the whole file.',
      },
      {
        q: 'Does merging change the quality of my PDFs?',
        a: 'No. Pages are copied unchanged, so text stays searchable and images are not compressed again.',
      },
      {
        q: 'What happens to bookmarks, forms and links?',
        a: 'Links, comments and filled form fields are kept. Bookmarks are lost.',
      },
      {
        q: 'Can I merge password-protected PDFs?',
        a: 'Remove the password first with Unlock PDF, then merge the new file.',
      },
    ],
    related: ['split-pdf', 'organize-pdf', 'compress-pdf', 'extract-pdf-pages', 'jpg-to-pdf', 'add-page-numbers-to-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'split-pdf',
    title: 'Split PDF',
    h1: 'Split a PDF into separate files',
    description:
      'Split a PDF every N pages, by ranges such as 1-3, 7, 10-, or into one file per page. Several files download as one ZIP.',
    keywords: [
      'separate pdf',
      'divide pdf',
      'pdf splitter',
      'split pdf by pages',
      'cut pdf',
      'break pdf into pages',
    ],
    category: 'pdf',
    icon: 'Scissors',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How do I write a custom range?',
        a: 'Separate the ranges with commas. 1-3, 7, 10- makes three files: pages 1 to 3, page 7, and page 10 to the end.',
      },
      {
        q: 'Why do I get a ZIP file?',
        a: 'You get a ZIP when the split makes more than one PDF. A single PDF downloads directly.',
      },
      {
        q: 'Are the split files smaller than the original?',
        a: 'Yes, but together they can be larger, because every file needs its own copy of the fonts it uses.',
      },
    ],
    related: ['merge-pdf', 'extract-pdf-pages', 'delete-pages-from-pdf', 'organize-pdf', 'pdf-to-jpg', 'pdf-page-counter'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-pdf',
    title: 'Compress PDF',
    h1: 'Compress a PDF and reduce its file size',
    description:
      'Compress a PDF to make it smaller. Clean it up without loss, or use one of three quality presets at 72, 110 or 150 DPI for scanned pages.',
    keywords: [
      'reduce pdf size',
      'pdf compressor',
      'shrink pdf',
      'make pdf smaller',
      'optimize pdf',
      'compress pdf offline',
    ],
    category: 'pdf',
    icon: 'Shrink',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What is the difference between the two modes?',
        a: 'Lossless clean-up keeps the text and saves a little. Quality presets turn each page into an image, which makes scans much smaller, but you cannot select the text.',
      },
      {
        q: 'Which preset should I pick?',
        a: 'Recommended (110 DPI) for email and the web, Strong (72 DPI) for reading on screen, and Light (150 DPI) for print.',
      },
      {
        q: 'Why did my file barely get smaller?',
        a: 'It is mostly text, which is already small. Scans and files with many images get much smaller.',
      },
      {
        q: 'Will text still be searchable after compressing?',
        a: 'Only with lossless clean-up. With the quality presets, text, links and form fields become part of an image.',
      },
      {
        q: 'Is anything uploaded to a server?',
        a: 'No. The pages are compressed in this browser tab.',
      },
    ],
    related: ['merge-pdf', 'split-pdf', 'pdf-to-jpg', 'compress-image', 'organize-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'rotate-pdf',
    title: 'Rotate PDF',
    h1: 'Rotate PDF pages',
    description:
      'Rotate PDF pages by 90, 180 or 270 degrees. Turn all pages or select some in a grid of thumbnails, then save the corrected document.',
    keywords: [
      'turn pdf pages',
      'rotate pdf pages permanently',
      'fix sideways pdf',
      'landscape to portrait pdf',
      'flip pdf page',
    ],
    category: 'pdf',
    icon: 'RotateCw',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Is the rotation saved?',
        a: 'Yes. It is saved in the PDF, so every reader and printer shows the page that way.',
      },
      {
        q: 'Can I rotate only some pages?',
        a: 'Yes. Click a page, or use the odd, even and range buttons. The rotate buttons then apply only to the selected pages.',
      },
      {
        q: 'Why are some pages already rotated?',
        a: 'Scanners often add a rotation to a page. The grid shows each page as a PDF reader does.',
      },
      {
        q: 'Does rotating re-compress the page content?',
        a: 'No. Only the rotation value changes, so images and text stay the same.',
      },
    ],
    related: ['organize-pdf', 'merge-pdf', 'split-pdf', 'delete-pages-from-pdf', 'compress-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'organize-pdf',
    title: 'Organize PDF',
    h1: 'Organize and reorder PDF pages',
    description:
      'Organize PDF pages in a grid of thumbnails. Drag pages into a new order, rotate, duplicate or delete them, then save the new document.',
    keywords: [
      'reorder pdf pages',
      'rearrange pdf',
      'pdf page organizer',
      'move pdf pages',
      'sort pdf pages',
      'pdf page editor',
    ],
    category: 'pdf',
    icon: 'LayoutGrid',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How do I move a page without a mouse?',
        a: 'Press Tab to reach a page, then use its move-left and move-right buttons.',
      },
      {
        q: 'Can I duplicate a page?',
        a: 'Yes. The duplicate button adds a copy after the page.',
      },
      {
        q: 'Can I undo a deletion?',
        a: 'Yes. Deleted pages go to a strip below the grid, where you can restore them. Reset brings back the original order.',
      },
      {
        q: 'Does the export keep the original quality?',
        a: 'Yes. Pages are copied unchanged.',
      },
    ],
    related: ['rotate-pdf', 'delete-pages-from-pdf', 'merge-pdf', 'split-pdf', 'extract-pdf-pages'],
    updated: '2026-12-28',
  },
  {
    slug: 'delete-pages-from-pdf',
    title: 'Delete PDF Pages',
    h1: 'Delete pages from a PDF',
    description:
      'Delete pages from a PDF. Click the thumbnails or type ranges such as 2, 5-9, 20-, check the pages that stay, then download the new file.',
    keywords: [
      'remove pdf pages',
      'delete page from pdf',
      'erase pdf pages',
      'remove blank pages pdf',
      'trim pdf',
    ],
    category: 'pdf',
    icon: 'FileMinus2',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How do I delete a range of pages?',
        a: 'Type it in the range box. 2, 5-9, 20- deletes page 2, pages 5 to 9, and page 20 to the end.',
      },
      {
        q: 'Can I delete all the even or odd pages?',
        a: 'Yes. Use the odd and even buttons, for example to remove the blank backs of a double-sided scan.',
      },
      {
        q: 'Does deleting pages shrink the file?',
        a: 'Usually yes, because the images on those pages are gone.',
      },
      {
        q: 'Is my original file changed?',
        a: 'No. You get a new PDF, and your file does not change.',
      },
    ],
    related: ['extract-pdf-pages', 'organize-pdf', 'split-pdf', 'rotate-pdf', 'merge-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'extract-pdf-pages',
    title: 'Extract PDF Pages',
    h1: 'Extract pages from a PDF',
    description:
      'Extract pages from a PDF. Pick them in a grid of thumbnails or type a range, then save one PDF or a ZIP with one file per page.',
    keywords: [
      'get pages from pdf',
      'pdf page extractor',
      'save pdf page separately',
      'copy pages from pdf',
      'select pdf pages',
    ],
    category: 'pdf',
    icon: 'FileOutput',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Does the extraction keep my page order?',
        a: 'Yes. 5, 1, 3 gives a PDF with those pages in that order.',
      },
      {
        q: 'Should I choose one PDF or one file per page?',
        a: 'One PDF when the pages belong together. One file per page for separate documents, such as invoices or certificates.',
      },
      {
        q: 'How is this different from splitting?',
        a: 'Splitting cuts a document into parts. Extracting takes any pages in any order and drops the rest.',
      },
      {
        q: 'Will the extracted pages look identical?',
        a: 'Yes. The pages are copied unchanged.',
      },
    ],
    related: ['delete-pages-from-pdf', 'split-pdf', 'organize-pdf', 'merge-pdf', 'pdf-to-jpg'],
    updated: '2026-12-28',
  },
  {
    slug: 'add-page-numbers-to-pdf',
    title: 'Add Page Numbers to PDF',
    h1: 'Add page numbers to a PDF',
    description:
      'Add page numbers to a PDF. Set the position, first number, page range, font and format, such as 7, 7/24 or Page 7 of 24.',
    keywords: [
      'number pdf pages',
      'pdf page numbering',
      'insert page numbers pdf',
      'bates numbering',
      'add folio to pdf',
    ],
    category: 'pdf',
    icon: 'ListOrdered',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Can I start numbering at a page other than the first?',
        a: 'Yes. To skip a cover, set the pages to 2- and the first number to 1. Page 2 of the file then shows "1".',
      },
      {
        q: 'What number formats are available?',
        a: '7, 7/24, Page 7 of 24, or your own pattern with {n} for the number, {total} for the last number and {p} for the page of the file.',
      },
      {
        q: 'Will the numbers overlap my content?',
        a: 'The preview shows where the number will be. Increase the margin if your text is close to the edge.',
      },
      {
        q: 'Can the numbers be removed later?',
        a: 'No. They become part of the page, so keep your original.',
      },
    ],
    related: ['watermark-pdf', 'merge-pdf', 'organize-pdf', 'rotate-pdf', 'pdf-page-counter'],
    updated: '2026-12-28',
  },
  {
    slug: 'watermark-pdf',
    title: 'Watermark PDF',
    h1: 'Add a watermark to a PDF',
    description:
      'Watermark a PDF with text or an image. Set opacity, rotation, size and tiling, choose one of nine positions, and check the preview.',
    keywords: [
      'add watermark to pdf',
      'stamp pdf',
      'draft watermark pdf',
      'confidential pdf',
      'image watermark pdf',
      'logo on pdf',
    ],
    category: 'pdf',
    icon: 'Droplets',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Can I use my logo instead of text?',
        a: 'Yes. Switch to image mode and add a PNG or JPEG. Transparent PNGs work.',
      },
      {
        q: 'Is the watermark behind or in front of the content?',
        a: 'You choose. Over the content is always visible. Behind the content does not show on scanned pages.',
      },
      {
        q: 'Can a watermark be removed by someone else?',
        a: 'A person with a PDF editor can try. A watermark discourages copying but does not lock the file.',
      },
      {
        q: 'Why is my text rejected?',
        a: 'The built-in PDF fonts have only Western European characters. For Chinese, Cyrillic or other text, use an image watermark.',
      },
      {
        q: 'Can I watermark only some pages?',
        a: 'Yes. Type a range such as 1, 4-8, 12-.',
      },
    ],
    related: ['add-page-numbers-to-pdf', 'compress-pdf', 'merge-pdf', 'organize-pdf', 'jpg-to-pdf', 'signature-generator'],
    updated: '2026-12-28',
  },
  {
    slug: 'pdf-page-counter',
    title: 'PDF Page Counter',
    h1: 'Count PDF pages and inspect a PDF',
    description:
      'Count the pages of one or many PDFs and get a total. See page sizes such as A4 or Letter, the PDF version, metadata and the largest pages.',
    keywords: [
      'count pdf pages',
      'how many pages in pdf',
      'pdf page count',
      'pdf metadata viewer',
      'pdf properties',
      'bulk pdf page count',
    ],
    category: 'pdf',
    icon: 'FileSearch',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Can I count pages across many files at once?',
        a: 'Yes. You get a count for each file and a total, which you can copy or export as CSV.',
      },
      {
        q: 'What does the page weight show?',
        a: 'How much space each page takes, so you can find the pages with large images. Shared fonts count for every page.',
      },
      {
        q: 'Which paper size names are detected?',
        a: 'A0 to A6, Letter, Legal, Tabloid, Executive and the common B sizes, in points, millimeters and inches.',
      },
      {
        q: 'Does it work on password-protected PDFs?',
        a: 'The page count usually works. Other details may be missing, and the tool tells you when a file is encrypted.',
      },
    ],
    related: ['compress-pdf', 'split-pdf', 'merge-pdf', 'extract-pdf-pages', 'organize-pdf'],
    updated: '2026-12-28',
  },
]
