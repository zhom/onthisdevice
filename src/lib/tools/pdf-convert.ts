import type { Tool } from './types'

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  {
    slug: 'pdf-to-jpg',
    title: 'PDF to JPG',
    h1: 'Convert PDF to JPG images',
    description:
      'Convert PDF to JPG at 72, 150 or 300 DPI. Each page becomes one JPG image, which you can download one by one or as a ZIP.',
    keywords: [
      'pdf to jpg',
      'pdf to jpeg',
      'convert pdf to image',
      'pdf page to picture',
      'extract pdf pages as images',
      'pdf to jpg converter',
    ],
    category: 'pdf-convert',
    icon: 'FileImage',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What DPI should I choose?',
        a: '150 DPI for screens and 300 DPI for print. 72 DPI gives the smallest files.',
      },
      {
        q: 'Are my pages uploaded anywhere?',
        a: 'No. The pages are converted in this browser tab, also without a network connection.',
      },
      {
        q: 'Why does my scanned PDF look soft at 300 DPI?',
        a: 'If the scan has 150 DPI, 300 DPI adds no detail. Pages with real text get sharper.',
      },
      {
        q: 'Is there a page or file-size limit?',
        a: 'The PDF can have up to 500 MB, and hundreds of pages work. For very large pages at 300 DPI, the tool lowers the size so the browser does not run out of memory.',
      },
      {
        q: 'Can I convert just one page?',
        a: 'Yes. Convert the document, then use the download button on that page.',
      },
    ],
    related: ['pdf-to-png', 'jpg-to-pdf', 'pdf-to-text', 'images-to-pdf', 'split-pdf', 'compress-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'pdf-to-png',
    title: 'PDF to PNG',
    h1: 'Convert PDF to PNG images',
    description:
      'Convert PDF to PNG images at up to 300 DPI. Each page becomes a lossless PNG, with a transparent background if you want.',
    keywords: [
      'pdf to png',
      'pdf to transparent png',
      'convert pdf page to png',
      'pdf to lossless image',
      'pdf screenshot',
    ],
    category: 'pdf-convert',
    icon: 'Images',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'When should I pick PNG over JPG?',
        a: 'For text, drawings and screenshots, because PNG keeps edges sharp and can be transparent. JPG suits photos and small files.',
      },
      {
        q: 'How does the transparent background option work?',
        a: 'Areas with nothing on them become transparent. Scanned pages stay white, because the white is part of the scan.',
      },
      {
        q: 'Why are PNG files so much bigger than JPG?',
        a: 'PNG stores every pixel. An A4 page at 300 DPI is a few megabytes as PNG and a few hundred kilobytes as JPG.',
      },
    ],
    related: ['pdf-to-jpg', 'png-to-pdf', 'images-to-pdf', 'pdf-to-text', 'png-to-jpg'],
    updated: UPDATED,
  },
  {
    slug: 'jpg-to-pdf',
    title: 'JPG to PDF',
    h1: 'Convert JPG images to PDF',
    description:
      'Convert JPG to PDF. Drag the photos into order and set page size, orientation, margin and fit. The photos keep their quality.',
    keywords: [
      'jpg to pdf',
      'jpeg to pdf',
      'photos to pdf',
      'combine images into pdf',
      'image to pdf converter',
      'multiple jpg to one pdf',
    ],
    category: 'pdf-convert',
    icon: 'ImagePlus',
    popular: true,
    accepts: ['jpg', 'jpeg'],
    faqs: [
      {
        q: 'Does it keep my photos at full quality?',
        a: 'Yes. The JPG data goes into the PDF unchanged. Only a photo that the camera stored sideways is saved again, at quality 94.',
      },
      {
        q: 'What is the difference between Fit, Fill and Stretch?',
        a: 'Fit shows the whole image with white space at the sides. Fill covers the page and cuts off the edges. Stretch changes the proportions.',
      },
      {
        q: 'How do I change the page order?',
        a: 'Drag a page, or use the arrow buttons on each card.',
      },
      {
        q: 'Should I use "Auto" page size?',
        a: 'Use Auto for screenshots and artwork: each page has the size of its image. Choose A4 or Letter for printing.',
      },
      {
        q: 'Are the photos uploaded?',
        a: 'No. The PDF is made in this browser tab.',
      },
    ],
    related: ['png-to-pdf', 'images-to-pdf', 'pdf-to-jpg', 'merge-pdf', 'compress-pdf', 'jpg-to-png'],
    updated: UPDATED,
  },
  {
    slug: 'png-to-pdf',
    title: 'PNG to PDF',
    h1: 'Convert PNG images to PDF',
    description:
      'Convert PNG to PDF: put screenshots and graphics in one file and set page size, orientation, margins and fit. Transparent areas show as white.',
    keywords: [
      'png to pdf',
      'screenshots to pdf',
      'convert png to pdf',
      'transparent png to pdf',
      'combine png files',
    ],
    category: 'pdf-convert',
    icon: 'FileUp',
    accepts: ['png'],
    faqs: [
      {
        q: 'What happens to transparent areas?',
        a: 'They show as white. For another color, add a background to the image first.',
      },
      {
        q: 'Does the image quality change?',
        a: 'No. The PNG goes into the PDF unchanged.',
      },
      {
        q: 'My screenshots are different sizes. Which page size should I pick?',
        a: 'Auto, if each page should match its screenshot. A fixed size with Fit, if all pages should have the same size.',
      },
      {
        q: 'Can I mix PNGs with JPGs?',
        a: 'Use Images to PDF, which accepts both and has the same options.',
      },
    ],
    related: ['jpg-to-pdf', 'images-to-pdf', 'pdf-to-png', 'merge-pdf', 'png-to-jpg'],
    updated: UPDATED,
  },
  {
    slug: 'images-to-pdf',
    title: 'Images to PDF',
    h1: 'Convert images to PDF',
    description:
      'Convert images to PDF from a mix of JPG, PNG, WebP, GIF, BMP and AVIF files. Drag the pages into order and set page size, margin and fit.',
    keywords: [
      'images to pdf',
      'webp to pdf',
      'mixed images to pdf',
      'picture to pdf',
      'photo album pdf',
      'convert images to one pdf',
    ],
    category: 'pdf-convert',
    icon: 'FileStack',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'],
    faqs: [
      {
        q: 'Which formats can I mix?',
        a: 'JPG, PNG, WebP, GIF, BMP and AVIF, in any order.',
      },
      {
        q: 'Why is WebP converted to PNG?',
        a: 'PDF does not support WebP. The PNG has the same quality.',
      },
      {
        q: 'How many images can I add at once?',
        a: 'There is no fixed limit. Very large batches need much memory.',
      },
      {
        q: 'Does it keep the file order I selected?',
        a: 'Files are added in the order you select them. You can then drag a card or use its arrow buttons.',
      },
    ],
    related: ['jpg-to-pdf', 'png-to-pdf', 'pdf-to-jpg', 'merge-pdf', 'webp-to-png', 'compress-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'pdf-to-text',
    title: 'PDF to Text',
    h1: 'Extract text from a PDF',
    description:
      'Extract the text of a PDF page by page, with paragraphs in reading order. Copy it or download it as a plain .txt file.',
    keywords: [
      'pdf to text',
      'extract text from pdf',
      'pdf to txt',
      'copy text from pdf',
      'pdf text extractor',
      'read pdf text',
    ],
    category: 'pdf-convert',
    icon: 'ScanText',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'The tool says my PDF has no text layer. What does that mean?',
        a: 'It is a scan or a photo, so it contains no characters. Use Extract Text from Scanned PDF, which reads the pages with OCR.',
      },
      {
        q: 'How are paragraphs found?',
        a: 'From larger gaps between lines, indents and list markers. Words split by a hyphen at the end of a line are joined.',
      },
      {
        q: 'Why is the text out of order on some pages?',
        a: 'The tool reads from top to bottom, so on pages with columns or sidebars, lines can mix.',
      },
      {
        q: 'Can I get one file per page?',
        a: 'No. The download has all pages in one file. Each page has its own copy button.',
      },
    ],
    related: ['pdf-to-word', 'pdf-to-jpg', 'text-to-pdf', 'word-counter', 'markdown-to-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'pdf-to-word',
    title: 'PDF to Word',
    h1: 'Convert PDF to Word (.docx)',
    description:
      'Convert PDF to Word (.docx) with paragraphs, detected headings and page breaks. The PDF must contain text, so run OCR on a scan first.',
    keywords: [
      'pdf to word',
      'pdf to docx',
      'convert pdf to editable document',
      'pdf to doc',
      'edit pdf in word',
    ],
    category: 'pdf-convert',
    icon: 'FileType2',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Will my layout, tables and images come across?',
        a: 'No. You get the text in editable paragraphs. Columns, tables, images, headers and footers are not rebuilt.',
      },
      {
        q: 'Does it work on scanned PDFs?',
        a: 'Not directly. Run OCR PDF on this site first, then convert the new file.',
      },
      {
        q: 'Which programs open the file?',
        a: 'Word, LibreOffice, Pages and Google Docs.',
      },
      {
        q: 'How are headings detected?',
        a: 'Short lines without a period, lines in capitals and numbered sections such as 2.1 become headings. You can turn this off.',
      },
      {
        q: 'Is the file uploaded?',
        a: 'No. The Word file is made in this browser tab.',
      },
    ],
    related: ['word-to-pdf', 'pdf-to-text', 'markdown-to-pdf', 'text-to-pdf', 'pdf-to-jpg'],
    updated: UPDATED,
  },
  {
    slug: 'word-to-pdf',
    title: 'Word to PDF',
    h1: 'Convert Word (.docx) to PDF',
    description:
      'Convert Word (.docx) to PDF with headings, bold and italic text, lists, quotes and simple tables. Set the page size, font and margins.',
    keywords: [
      'word to pdf',
      'docx to pdf',
      'convert doc to pdf',
      'document to pdf',
      'save word as pdf',
    ],
    category: 'pdf-convert',
    icon: 'FileText',
    accepts: ['docx'],
    faqs: [
      {
        q: 'Will the PDF look like my Word document?',
        a: 'Not exactly. Headings, text, lists, quotes and simple tables are kept. Images, columns, footnotes, headers, footers and your fonts are not.',
      },
      {
        q: 'Does it support .doc files?',
        a: 'No. Open the file in Word or LibreOffice, save it as .docx, and convert that copy.',
      },
      {
        q: 'What about non-Latin text?',
        a: 'The PDF fonts cover Western European characters. Greek, Cyrillic, Hebrew, Arabic, Chinese, Japanese and Korean are replaced, and the tool shows how many.',
      },
    ],
    related: ['pdf-to-word', 'markdown-to-pdf', 'text-to-pdf', 'pdf-to-text', 'merge-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'text-to-pdf',
    title: 'Text to PDF',
    h1: 'Convert text to PDF',
    description:
      'Convert text to PDF. Paste text or drop a .txt file, then set the font, size, line height, margins, page size and page numbers.',
    keywords: [
      'text to pdf',
      'txt to pdf',
      'paste text to pdf',
      'plain text to pdf',
      'notes to pdf',
      'make a pdf from text',
    ],
    category: 'pdf-convert',
    icon: 'Type',
    accepts: ['txt', 'log', 'csv', 'md'],
    faqs: [
      {
        q: 'Which fonts can I use?',
        a: 'Helvetica, Times and Courier. They are built into every PDF reader, so the file stays small.',
      },
      {
        q: 'Is long text wrapped or cut off?',
        a: 'Wrapped at spaces. A very long word, such as a URL, is split so no text is lost.',
      },
      {
        q: 'Does it keep my line breaks?',
        a: 'Yes. Choose Courier for code, logs and tables, where columns must line up.',
      },
      {
        q: 'Can I add page numbers?',
        a: 'Yes. They show as "3 / 12" at the bottom of each page.',
      },
    ],
    related: ['markdown-to-pdf', 'pdf-to-text', 'word-to-pdf', 'pdf-to-word', 'word-counter'],
    updated: UPDATED,
  },
  {
    slug: 'markdown-to-pdf',
    title: 'Markdown to PDF',
    h1: 'Convert Markdown to PDF',
    description:
      'Convert Markdown to PDF with headings, lists, tables, code blocks and quotes. Check the structure in the preview, then set the page layout.',
    keywords: [
      'markdown to pdf',
      'md to pdf',
      'readme to pdf',
      'convert markdown file',
      'markdown printer',
      'markdown export pdf',
    ],
    category: 'pdf-convert',
    icon: 'FileCode2',
    accepts: ['md', 'markdown', 'mdown', 'txt'],
    faqs: [
      {
        q: 'Which Markdown features are supported?',
        a: 'Headings, bold, italic, inline code, links, code blocks, nested lists, task lists, quotes, horizontal lines and simple tables.',
      },
      {
        q: 'What happens to images and raw HTML?',
        a: 'Images are skipped, because the page does not load files from links. Raw HTML becomes plain text.',
      },
      {
        q: 'How are code blocks styled?',
        a: 'In Courier with a border. Long lines wrap, and long blocks continue on the next page. There is no syntax highlighting.',
      },
      {
        q: 'Can I convert a README straight from disk?',
        a: 'Yes. Drop the .md file, and you can edit the text before you export.',
      },
    ],
    related: ['text-to-pdf', 'word-to-pdf', 'pdf-to-text', 'markdown-to-html', 'html-to-markdown'],
    updated: UPDATED,
  },
]
