import type { Tool } from '../types'

const updated = '2026-12-28'
const images = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tif', 'tiff']
const upload = {
  q: 'Is my image uploaded?',
  a: 'No. The text is read in this browser tab. The reader and its language data download once from this site.',
}
const langs = {
  q: 'Which languages can it read?',
  a: '19: English, Spanish, French, German, Italian, Portuguese, Dutch, Polish, Turkish, Vietnamese, Indonesian, Russian, Ukrainian, Arabic, Hindi, Chinese, Japanese and Korean. Choose up to two at once.',
}
const accuracy = {
  q: 'How accurate is it?',
  a: 'Printed text in good light reads almost without mistakes. Handwriting, curved pages, very small text and text on busy pictures read worse. You can correct the text before you copy it.',
}

export const tools: Tool[] = [
  {
    slug: 'image-to-text',
    title: 'Image to Text',
    h1: 'Image to text (OCR)',
    description: 'Copy text from photos, scans and screenshots with OCR in 19 languages. You can edit, copy or download the text. The image is read on your device.',
    keywords: ['ocr', 'extract text from image', 'picture to text', 'photo to text', 'text recognition', 'copy text from image', 'ocr online'],
    category: 'ai',
    icon: 'ScanText',
    popular: true,
    accepts: images,
    faqs: [langs, accuracy, { q: 'Can I read several images at once?', a: 'Yes. Drop them together. Download all puts their text in one file.' }, upload],
    related: ['screenshot-to-text', 'ocr-pdf', 'remove-text-from-image', 'pdf-to-text'],
    updated,
  },
  {
    slug: 'screenshot-to-text',
    title: 'Screenshot to Text',
    h1: 'Screenshot to text',
    description: 'Paste a screenshot and copy its text: chats, error messages, slides and apps, also in dark mode. OCR runs in your browser.',
    keywords: ['copy text from screenshot', 'screenshot ocr', 'extract text from screenshot', 'screenshot text extractor', 'paste image get text'],
    category: 'ai',
    icon: 'ScanText',
    accepts: images,
    faqs: [
      { q: 'How do I paste a screenshot?', a: 'Take the screenshot to the clipboard, then press Ctrl+V (Cmd+V on a Mac) on this page.' },
      { q: 'Does it work with dark mode?', a: 'Yes. Light text on a dark background is inverted first.' },
      langs,
      upload,
    ],
    related: ['image-to-text', 'redact-screenshot', 'anonymize-chat-screenshot', 'remove-text-from-image'],
    updated,
  },
  {
    slug: 'jpg-to-text',
    title: 'JPG to Text',
    h1: 'JPG to text',
    description: 'Convert a JPG photo or scan to editable text with OCR in 19 languages. Add several images at once and download the text as TXT. Runs on your device.',
    keywords: ['jpg to txt', 'jpeg to text', 'convert jpg to text', 'jpg ocr', 'jpg to word text'],
    category: 'ai',
    icon: 'FileText',
    accepts: images,
    faqs: [langs, accuracy, upload],
    related: ['image-to-text', 'png-to-text', 'jpg-to-pdf', 'ocr-pdf'],
    updated,
  },
  {
    slug: 'png-to-text',
    title: 'PNG to Text',
    h1: 'PNG to text',
    description: 'Get the text out of a PNG image or screenshot with OCR in 19 languages. Edit the result, copy it or download it as TXT. Runs in your browser.',
    keywords: ['png to txt', 'convert png to text', 'png ocr', 'extract text from png'],
    category: 'ai',
    icon: 'FileText',
    accepts: images,
    faqs: [langs, accuracy, upload],
    related: ['image-to-text', 'jpg-to-text', 'screenshot-to-text', 'png-to-pdf'],
    updated,
  },
  {
    slug: 'ocr-pdf',
    title: 'OCR PDF',
    h1: 'OCR a PDF: make a scanned PDF searchable',
    description: 'Make a scanned PDF searchable: OCR adds an invisible text layer, so you can search, select and copy the text. The pages look the same. Runs on your device.',
    keywords: ['searchable pdf', 'ocr pdf online', 'make pdf searchable', 'scanned pdf to searchable pdf', 'pdf text recognition'],
    category: 'ai',
    icon: 'FileSearch',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      { q: 'Does the PDF look different?', a: 'No. The pages stay as they are. The words are added in invisible text on top, so search and selection find them.' },
      { q: 'Which languages work?', a: 'Languages in the Latin alphabet, such as English, Spanish, French, German, Italian, Portuguese, Dutch, Polish and Turkish. For other scripts, extract the text instead.' },
      { q: 'What about pages that already have text?', a: 'They stay as they are.' },
      { q: 'Is my PDF uploaded?', a: 'No. The pages are read and the new PDF is made in this browser tab.' },
    ],
    related: ['extract-text-from-scanned-pdf', 'image-to-text', 'pdf-to-text', 'compress-pdf'],
    updated,
  },
  {
    slug: 'extract-text-from-scanned-pdf',
    title: 'Extract Text from Scanned PDF',
    h1: 'Extract text from a scanned PDF',
    description: 'Get the text out of a scanned PDF with OCR in 19 languages, page by page. Copy it or download a TXT file. The PDF is read on your device.',
    keywords: ['scanned pdf to text', 'pdf ocr to text', 'copy text from scanned pdf', 'image pdf to text', 'convert scanned pdf to word'],
    category: 'ai',
    icon: 'FileText',
    accepts: ['pdf'],
    faqs: [
      langs,
      { q: 'How long does it take?', a: 'About 2 to 5 seconds per page on a laptop.' },
      { q: 'Why is my text in the wrong order?', a: 'Pages with several columns, tables or text boxes can be read in another order. Correct the text, or read parts of the page as separate images.' },
      upload,
    ],
    related: ['ocr-pdf', 'pdf-to-text', 'image-to-text', 'pdf-to-word'],
    updated,
  },
]
