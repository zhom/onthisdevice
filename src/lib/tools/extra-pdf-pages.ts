import type { Tool } from './types'

/**
 * Round-2 batch `pdf-pages` — lossless page geometry.
 *
 * Crop, resize, margin, split-in-half, N-up, interleave, reverse, Bates
 * numbering, embedded-image extraction, metadata editing and word counting.
 * Every one of these runs on pdf-lib and pdf.js inside the visitor's tab.
 */
export const tools: Tool[] = [
  {
    slug: 'crop-pdf',
    title: 'Crop PDF',
    h1: 'Crop a PDF',
    description:
      'Crop a PDF: drag a box over a page or detect the white margins, then trim every page at once. The text stays searchable.',
    keywords: [
      'crop pdf pages',
      'trim pdf margins',
      'remove white space pdf',
      'pdf cropper',
      'cut pdf edges',
    ],
    category: 'pdf',
    icon: 'Crop',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Does cropping delete the content outside the box?',
        a: 'No. The content is only hidden and stays in the file. To remove it, use Redact PDF.',
      },
      {
        q: 'What is the difference between the CropBox and the MediaBox?',
        a: 'The MediaBox is the full sheet, and the CropBox is the part a reader shows. Some printers read only the MediaBox, so this tool changes both by default.',
      },
      {
        q: 'Can I crop every page at once when the pages are different sizes?',
        a: 'Yes. The crop is a proportion of the page, so A4 and A3 pages are trimmed by the same share.',
      },
      {
        q: 'How does auto-detect margins work?',
        a: 'The tool finds the content that is not white on the preview page and adds 2 mm of space around it.',
      },
      {
        q: 'Will the text still be searchable afterward?',
        a: 'Yes. Text, images, links and bookmarks stay as they were.',
      },
    ],
    related: [
      'resize-pdf-pages',
      'add-margins-to-pdf',
      'pdf-to-a4',
      'split-pdf-pages-in-half',
      'rotate-pdf',
      'split-pdf',
    ],
    updated: '2026-12-28',
  },

  {
    slug: 'resize-pdf-pages',
    title: 'Resize PDF Pages',
    h1: 'Resize PDF pages to any paper size',
    description:
      'Resize PDF pages to A4, Letter, Legal or A3. The content is scaled to fit and centered, and documents with mixed page sizes work.',
    keywords: [
      'change pdf page size',
      'resize pdf',
      'letter to a4 pdf',
      'a4 to letter pdf',
      'scale pdf pages',
    ],
    category: 'pdf',
    icon: 'Scaling',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Does resizing make the text blurry?',
        a: 'No. Text stays sharp at any size. Photos keep their pixels.',
      },
      {
        q: 'Why does A4 to Letter leave a strip of white space?',
        a: 'Letter is wider and shorter than A4. Scale to fit keeps the whole page, so white bands stay at the sides.',
      },
      {
        q: 'What happens to links, bookmarks and form fields?',
        a: 'They are lost. To add only white space and keep them, use Add Margins to PDF in lossless mode.',
      },
      {
        q: 'Can I keep the original size and center the content?',
        a: 'Yes. Choose “keep original size and center”. Content larger than the new sheet is cut off in print.',
      },
    ],
    related: ['pdf-to-a4', 'add-margins-to-pdf', 'crop-pdf', 'pdf-multiple-pages-per-sheet', 'rotate-pdf'],
    updated: '2026-12-28',
  },

  {
    slug: 'add-margins-to-pdf',
    title: 'Add Margins to PDF',
    h1: 'Add margins to a PDF',
    description:
      'Add margins to a PDF for binding, hole punching or notes, with mirror margins for double-sided print. Lossless mode keeps links and form fields.',
    keywords: [
      'add margin pdf',
      'add white space to pdf',
      'binding margin pdf',
      'pdf padding',
      'expand pdf page',
    ],
    category: 'pdf',
    icon: 'Frame',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why is only “grow the sheet” lossless?',
        a: 'It only makes the page larger. Keeping the paper size means that the content must be drawn again, smaller, and links and form fields are lost.',
      },
      {
        q: 'What are mirror margins for?',
        a: 'In double-sided, bound documents, the binding edge changes from left to right. Mirror margins keep the wide margin on the inside.',
      },
      {
        q: 'How much margin does a three-hole punch need?',
        a: 'About 25 mm (1 inch). For a two-hole punch or a staple, 20 mm is enough.',
      },
      {
        q: 'Will the printed page be bigger than A4 now?',
        a: 'With “grow the sheet”, yes: an A4 page with 20 mm on each side becomes 250 × 337 mm. Print it with “fit to page”, or keep the paper size.',
      },
    ],
    related: ['crop-pdf', 'resize-pdf-pages', 'pdf-to-a4', 'add-page-numbers-to-pdf', 'watermark-pdf'],
    updated: '2026-12-28',
  },

  {
    slug: 'pdf-to-a4',
    title: 'PDF to A4',
    h1: 'Convert a PDF to A4',
    description:
      'Convert a PDF to A4 (210 × 297 mm). Letter, Legal and other page sizes are scaled to fit, in portrait or landscape orientation.',
    keywords: [
      'convert pdf to a4',
      'letter to a4',
      'resize pdf to a4',
      'a4 pdf converter',
      'make pdf a4 size',
    ],
    category: 'pdf',
    icon: 'RectangleVertical',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How large is A4 in points?',
        a: '595.28 × 841.89 points, at 72 points per inch.',
      },
      {
        q: 'Why does my printer still say “scale to fit”?',
        a: 'Printers cannot print to the edge of the paper. Accept the message, or print at 100% and lose a thin strip at each edge.',
      },
      {
        q: 'Does it rotate landscape pages to fit portrait A4?',
        a: 'No. With “match each page”, a landscape page stays landscape. Choose “always portrait” if all sheets must be the same way up.',
      },
      {
        q: 'Why do some upload forms need A4?',
        a: 'Their print and archive systems use one paper size. A Letter page can be cut off or rejected.',
      },
    ],
    related: ['resize-pdf-pages', 'crop-pdf', 'add-margins-to-pdf', 'compress-pdf', 'pdf-multiple-pages-per-sheet'],
    updated: '2026-12-28',
  },

  {
    slug: 'split-pdf-pages-in-half',
    title: 'Split PDF Pages in Half',
    h1: 'Split PDF pages in half',
    description:
      'Split PDF pages in half to turn scanned book pages and handouts into single pages. The tool finds the spine and can trim the dark edge.',
    keywords: [
      'split pdf pages in half',
      'split scanned book pdf',
      'two page spread to single pages',
      'de-spread pdf',
      'cut pdf page in two',
    ],
    category: 'pdf',
    icon: 'Columns2',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How does spine detection work?',
        a: 'The tool looks for the emptiest column near the middle of the page, which is usually the space between the two printed pages.',
      },
      {
        q: 'My scan is crooked and the split cuts through text. What can I do?',
        a: 'Straighten the scan first, or move the cut by hand and trim a few millimeters.',
      },
      {
        q: 'Does splitting reduce the scan quality?',
        a: 'No. A 600 DPI scan gives two 600 DPI halves, and the file size stays about the same.',
      },
      {
        q: 'How do I handle Arabic, Hebrew or manga scans?',
        a: 'Choose “right half first”.',
      },
      {
        q: 'Why was the cover not split?',
        a: '“Only split wide pages” is on by default, so single pages stay whole. Turn it off to split every page.',
      },
    ],
    related: [
      'crop-pdf',
      'merge-alternate-pdf-pages',
      'reverse-pdf-page-order',
      'split-pdf',
      'organize-pdf',
      'rotate-pdf',
    ],
    updated: '2026-12-28',
  },

  {
    slug: 'pdf-multiple-pages-per-sheet',
    title: 'Multiple Pages Per Sheet',
    h1: 'Put several PDF pages on one sheet (N-up)',
    description:
      'Print several pages per sheet: put 2, 4, 6, 9 or 16 PDF pages on one sheet and set gaps, borders and order. Text stays sharp.',
    keywords: [
      'n-up pdf',
      '2 pages per sheet pdf',
      '4 pages per sheet',
      'pdf booklet layout',
      'print multiple pages on one page',
    ],
    category: 'pdf',
    icon: 'LayoutGrid',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why not use the printer setting?',
        a: 'You can check the result before you print, email it, or print it from a phone or a copy shop.',
      },
      {
        q: 'Will the small pages be blurry?',
        a: 'No. Text is scaled as text, so it stays sharp and searchable.',
      },
      {
        q: 'What does “auto” orientation choose?',
        a: 'The direction in which the pages are largest. For 2 pages this is usually landscape, and for 4 pages portrait.',
      },
      {
        q: 'How small does 9-up or 16-up text get?',
        a: 'On A4, 16 pages per sheet turn 11 pt text into about 2.3 pt. Use 2 or 4 pages for reading.',
      },
      {
        q: 'Should I print it at 100%?',
        a: 'Yes. Choose “actual size”, or the printer makes the text smaller again.',
      },
    ],
    related: ['resize-pdf-pages', 'pdf-to-a4', 'crop-pdf', 'merge-pdf', 'organize-pdf'],
    updated: '2026-12-28',
  },

  {
    slug: 'merge-alternate-pdf-pages',
    title: 'Merge Alternate Pages',
    h1: 'Merge alternate pages to fix a duplex scan',
    description:
      'Merge a scan of the fronts and a scan of the backs into one PDF in the right order. The second file can be reversed for you.',
    keywords: [
      'merge alternate pages pdf',
      'interleave pdf pages',
      'collate pdf scans',
      'fix duplex scan',
      'combine odd and even pages',
    ],
    category: 'pdf',
    icon: 'Combine',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why does the second file need reversing?',
        a: 'When you turn the stack over for the second scan, the last sheet goes in first. The backs then come out as page 10, 8, 6, 4, 2.',
      },
      {
        q: 'The two files have different page counts. Is that a problem?',
        a: 'Usually not. The last sheet often has print on one side only. Keep “keep the extra pages at the end” and check the preview.',
      },
      {
        q: 'Does the scan quality change?',
        a: 'No. Pages are copied unchanged, with any searchable text.',
      },
      {
        q: 'Can I do this with one file that has all the fronts then all the backs?',
        a: 'Yes. Split the file into fronts and backs with Split PDF first, then add both files here.',
      },
    ],
    related: [
      'reverse-pdf-page-order',
      'split-pdf-pages-in-half',
      'merge-pdf',
      'organize-pdf',
      'split-pdf',
      'rotate-pdf',
    ],
    updated: '2026-12-28',
  },

  {
    slug: 'reverse-pdf-page-order',
    title: 'Reverse PDF Page Order',
    h1: 'Reverse the page order of a PDF',
    description:
      'Reverse the page order of a PDF, of one page range, or of the sheets with fronts and backs kept together. The pages stay unchanged.',
    keywords: [
      'reverse pdf pages',
      'flip pdf page order',
      'invert page order pdf',
      'last page first pdf',
      'reorder pdf backwards',
    ],
    category: 'pdf',
    icon: 'ArrowDownUp',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'When would I need to reverse a PDF?',
        a: 'After a stack was scanned face down, or when a printer put the last page on top.',
      },
      {
        q: 'What does the sheet mode do differently?',
        a: 'It reverses the sheets and keeps each front with its back: 1,2,3,4,5,6 becomes 5,6,3,4,1,2.',
      },
      {
        q: 'Can I reverse only part of the document?',
        a: 'Yes. Choose “only a page range” and type a range such as 3-12.',
      },
      {
        q: 'Does reversing change the file size or quality?',
        a: 'No. The pages are copied unchanged.',
      },
    ],
    related: [
      'merge-alternate-pdf-pages',
      'organize-pdf',
      'split-pdf-pages-in-half',
      'delete-pages-from-pdf',
      'merge-pdf',
    ],
    updated: '2026-12-28',
  },

  {
    slug: 'bates-numbering-pdf',
    title: 'Bates Numbering',
    h1: 'Add Bates numbering to PDFs',
    description:
      'Add Bates numbers to one or more PDFs with a prefix, leading zeros and numbers that continue across files. Export the ranges as a CSV log.',
    keywords: [
      'bates numbering',
      'bates stamp pdf',
      'legal document numbering',
      'add bates numbers free',
      'discovery production numbering',
    ],
    category: 'pdf',
    icon: 'Hash',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What is a Bates number?',
        a: 'A sequential identifier such as ABC000123 on each page of a document set, so that every page can be cited. It is standard in litigation.',
      },
      {
        q: 'Does numbering continue across several files?',
        a: 'Yes, by default. File two continues where file one ended. You can turn this off.',
      },
      {
        q: 'How many digits should I use?',
        a: 'Six is the usual choice and covers a million pages. Keep the same number for the whole production, or the numbers do not sort correctly.',
      },
      {
        q: 'Is the stamp real text or an image?',
        a: 'Text. You can search and copy it. A white box behind it keeps it readable.',
      },
    ],
    related: [
      'add-page-numbers-to-pdf',
      'watermark-pdf',
      'pdf-metadata-editor',
      'merge-pdf',
      'crop-pdf',
    ],
    updated: '2026-12-28',
  },

  {
    slug: 'extract-images-from-pdf',
    title: 'Extract Images from PDF',
    h1: 'Extract images from a PDF',
    description:
      'Extract images from a PDF at their original resolution. JPEG images are copied unchanged. Preview and filter them, then download a ZIP.',
    keywords: [
      'extract images from pdf',
      'pdf image extractor',
      'save pictures from pdf',
      'get photos out of pdf',
      'pdf to images original quality',
    ],
    category: 'pdf',
    icon: 'ImageDown',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How is this different from PDF to JPG?',
        a: 'PDF to JPG makes a picture of the whole page. This tool takes out the photos inside the file, at their stored size.',
      },
      {
        q: 'What does “Original” mean?',
        a: 'The tool copied the JPEG out of the PDF without changes.',
      },
      {
        q: 'Why did it find no photos in my document?',
        a: 'Charts and logos are often drawings and not images. A scan has one image per page, which is the whole page.',
      },
      {
        q: 'Why were some images skipped?',
        a: 'They are smaller than the size filter, or they use CCITT or JBIG2, two scanner formats that browsers cannot read. The list shows the reason.',
      },
      {
        q: 'Is transparency kept?',
        a: 'Yes, for images saved as PNG. JPEG images are saved as they are.',
      },
    ],
    related: ['pdf-to-jpg', 'pdf-to-png', 'pdf-metadata-editor', 'compress-pdf', 'crop-pdf'],
    updated: '2026-12-28',
  },

  {
    slug: 'pdf-metadata-editor',
    title: 'Edit PDF Metadata',
    h1: 'View and edit PDF metadata',
    description:
      'View and change the title, author, subject, keywords, producer and dates of a PDF, or remove all of them, including the XMP data.',
    keywords: [
      'pdf metadata editor',
      'remove pdf metadata',
      'change pdf author',
      'pdf properties editor',
      'strip pdf xmp',
    ],
    category: 'pdf',
    icon: 'FileCog',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What can a PDF give away about me?',
        a: 'The name of the author, the software, and the exact time it was made and changed. It can also hold original file names and the editing history.',
      },
      {
        q: 'What is XMP?',
        a: 'A second place for metadata in the file. If you clear only the document properties, XMP can still hold the old values. “Strip everything” removes both.',
      },
      {
        q: 'Does clearing a field really remove it?',
        a: 'Yes. The entry is deleted from the file.',
      },
      {
        q: 'Why do the dates matter?',
        a: 'They can contradict the document, for example a contract that was created after the signing date.',
      },
      {
        q: 'Does saving change the pages?',
        a: 'No. Only the metadata changes.',
      },
    ],
    related: [
      'extract-images-from-pdf',
      'bates-numbering-pdf',
      'pdf-word-counter',
      'compress-pdf',
      'merge-pdf',
    ],
    updated: '2026-12-28',
  },

  {
    slug: 'pdf-word-counter',
    title: 'PDF Word Count',
    h1: 'Count the words in a PDF',
    description:
      'Count the words and characters in a PDF, in total and for each page, with the reading time and a price estimate per word.',
    keywords: [
      'pdf word count',
      'count words in pdf',
      'pdf character count',
      'translation word count',
      'pdf reading time',
    ],
    category: 'pdf',
    icon: 'WholeWord',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why does the count differ slightly from Word?',
        a: 'Headers, footers, page numbers and hyphens at line ends change the count by one or two percent. For an official count, use the source document.',
      },
      {
        q: 'How are Chinese, Japanese and Korean counted?',
        a: 'By character. Latin text in the same document is counted by words.',
      },
      {
        q: 'What is a standard page?',
        a: 'A unit for translation prices: 250 words in English-speaking countries, or 1,800 characters with spaces in Poland and other countries.',
      },
      {
        q: 'Why does it say my PDF has almost no words?',
        a: 'It is probably a scan. Run OCR PDF on this site first, then count the words in the new file.',
      },
      {
        q: 'Where does 238 words per minute come from?',
        a: 'From a 2019 meta-analysis of 190 studies by Brysbaert: the mean silent reading speed of adults for English non-fiction.',
      },
    ],
    related: [
      'pdf-to-text',
      'pdf-page-counter',
      'pdf-metadata-editor',
      'extract-images-from-pdf',
      'word-counter',
    ],
    updated: '2026-12-28',
  },
]
