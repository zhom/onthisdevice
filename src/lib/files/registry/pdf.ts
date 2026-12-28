import type { Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'

export const tools: Tool[] = [
  {
    slug: 'compare-pdf',
    title: 'Compare PDF',
    h1: 'Compare two PDF files',
    description: 'Find what changed between two versions of a PDF. See added and removed words for each page, and frames around every area that looks different.',
    keywords: ['pdf compare online', 'compare two pdf files', 'pdf diff', 'find differences between two pdfs', 'pdf comparison tool', 'compare pdf versions', 'check pdf for changes', 'compare contracts pdf', 'side by side pdf compare'],
    category: 'pdf',
    icon: 'FileDiff',
    accepts: ['pdf'],
    faqs: [
      { q: 'Does it work with scanned PDFs?', a: 'The picture comparison works, because it looks at pixels. The word list needs a text layer. Two scans of the same paper always differ a little in position and grain, so expect many frames.' },
      { q: 'What happens when a page was added in the middle?', a: 'The page pairs pages by their content. The added page is listed as new, and the pages after it are still compared with the right partner.' },
      { q: 'Why is a whole paragraph marked when one word changed?', a: 'A longer word moves every word after it, so the picture of those lines is different. The word list shows only the words that changed.' },
      { q: 'Can I save the result?', a: 'Yes. The report is a PDF with the old page on the left, the new page on the right and frames around the changes.' },
    ],
    related: ['text-diff-checker', 'merge-pdf', 'split-pdf', 'redact-pdf', 'pdf-to-text'],
    updated: UPDATED,
  },
  {
    slug: 'pdf-to-powerpoint',
    title: 'PDF to PowerPoint',
    h1: 'Convert PDF to PowerPoint (.pptx)',
    description: 'Turn each PDF page into a PowerPoint slide with text boxes you can edit. Photos, charts and shapes come along as a picture behind the text.',
    keywords: ['pdf to ppt', 'pdf to pptx', 'convert pdf to powerpoint', 'pdf to powerpoint editable', 'pdf to slides', 'pdf to presentation', 'pdf to google slides', 'pdf to keynote', 'open pdf in powerpoint'],
    category: 'pdf-convert',
    icon: 'Presentation',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      { q: 'Can I edit the text in PowerPoint?', a: 'Yes, when the PDF has a text layer. Each paragraph is a text box with its size, color, bold and italic. A scanned page has no text layer and becomes a picture.' },
      { q: 'Can I edit the charts and tables?', a: 'No. A PDF stores them as lines and shapes without the data, so they are part of the picture. Only their text is editable.' },
      { q: 'Does the file open in Google Slides and Keynote?', a: 'Yes. It is a standard .pptx file, which PowerPoint, Google Slides, Keynote and LibreOffice Impress open.' },
      { q: 'Why does the text look a little different?', a: 'The file names the fonts of the PDF but does not contain them. If a font is not installed on your computer, PowerPoint shows another one.' },
      { q: 'What size are the slides?', a: 'The size of the first page. Pages with another shape are scaled to fit and centered.' },
    ],
    related: ['pdf-to-word', 'pdf-to-jpg', 'keynote-to-pdf', 'pdf-to-excel', 'ocr-pdf'],
    updated: UPDATED,
  },
]
