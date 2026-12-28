import type { Tool } from './types'

/**
 * Round-2 batch `pdf-edit` — the overlay editor family plus the page-rebuild
 * tools that share its geometry code.
 *
 * Every slug here has its own page, its own copy and its own FAQ set; the
 * siblings share a React island but never share body text.
 */
export const tools: Tool[] = [
  {
    slug: 'edit-pdf',
    title: 'Edit PDF',
    h1: 'Edit a PDF in your browser',
    description:
      'Edit PDF pages: add text, images, freehand drawings, highlights and white-out boxes, undo up to 50 steps, then download the edited file.',
    keywords: ['pdf editor', 'edit pdf online', 'free pdf editor', 'modify pdf', 'change pdf text'],
    category: 'pdf',
    icon: 'FilePen',
    popular: true,
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Can I edit the text that is already in the PDF?',
        a: 'Not directly, because a PDF has no editable paragraphs. Cover the old text with a white-out box and type the new text on top.',
      },
      {
        q: 'Does editing change the rest of the document?',
        a: 'No. The original text stays searchable, graphics stay sharp, and only the pages you edit change.',
      },
      {
        q: 'What fonts can I use?',
        a: 'Helvetica, Times and Courier in several styles. They cover Western European characters. For Greek, Cyrillic, Arabic or Chinese, make a transparent PNG of the text and add it as an image.',
      },
      {
        q: 'Is there a page or file size limit?',
        a: 'Only the memory of your device. A few hundred pages work on a laptop. Open very large scans on a computer and not on a phone.',
      },
      {
        q: 'Can I undo a mistake?',
        a: 'Yes, up to 50 steps. Your original file does not change.',
      },
    ],
    related: ['add-text-to-pdf', 'sign-pdf', 'annotate-pdf', 'whiteout-pdf', 'fill-pdf-form', 'merge-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'annotate-pdf',
    title: 'Annotate PDF',
    h1: 'Annotate a PDF',
    description:
      'Annotate a PDF with highlights, freehand drawing, boxes and margin notes. The marks are drawn into the page, so every PDF reader shows them.',
    keywords: ['pdf annotator', 'markup pdf', 'comment on pdf', 'draw on pdf', 'review pdf'],
    category: 'pdf',
    icon: 'MessageSquareText',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Are these real PDF comments or drawn marks?',
        a: 'Drawn marks. They are part of the page, so they show and print in every reader. PDF comments are separate objects that some readers hide.',
      },
      {
        q: 'Can the person I send it to remove my markup?',
        a: 'Not with an ordinary PDF reader. A person with a PDF editor can still paint over them.',
      },
      {
        q: 'Can I reply to comments other people left?',
        a: 'No. If you got a PDF with comments, Flatten PDF draws them into the page.',
      },
      {
        q: 'Does marking up a legal document leave a trace?',
        a: 'No. The tool adds no author name, time or history to the file.',
      },
      {
        q: 'Can I annotate on a tablet with a stylus?',
        a: 'Yes. An Apple Pencil, an S Pen and a Surface Pen all work. Zoom in first for fine control.',
      },
    ],
    related: ['highlight-pdf', 'edit-pdf', 'flatten-pdf', 'sign-pdf', 'add-text-to-pdf', 'watermark-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'whiteout-pdf',
    title: 'White Out PDF',
    h1: 'White out text in a PDF',
    description:
      'White out text in a PDF: cover a mistake, an old date or an old address with an opaque box, then type the correction on top.',
    keywords: ['whiteout pdf', 'erase pdf text', 'cover text in pdf', 'delete text from pdf', 'pdf correction'],
    category: 'pdf',
    icon: 'Eraser',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Is white-out the same as redaction?',
        a: 'No. The text under the box stays in the file, and anyone can copy it. To hide a name or an account number, use Redact PDF, which removes the text.',
      },
      {
        q: 'Why does the tool not delete the text?',
        a: 'A PDF stores single characters at fixed positions, and removing some of them can break the page. A box with new text on top looks and prints correctly.',
      },
      {
        q: 'The page has a colored or scanned background. Will a white box show?',
        a: 'On scanned paper, yes. Pick a cream or gray that matches the page with the custom color.',
      },
      {
        q: 'Does the correction print properly?',
        a: 'Yes. Draw the box first and then type on top. If the order is wrong, use "Bring to front".',
      },
    ],
    related: ['redact-pdf', 'edit-pdf', 'add-text-to-pdf', 'annotate-pdf', 'flatten-pdf', 'watermark-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'highlight-pdf',
    title: 'Highlight PDF',
    h1: 'Highlight text in a PDF',
    description:
      'Highlight text in a PDF: drag a marker across the words. The text stays dark and readable, and you can still select and search it.',
    keywords: ['highlight pdf', 'pdf highlighter', 'mark up pdf', 'highlight text in pdf online'],
    category: 'pdf',
    icon: 'Highlighter',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why is my text still readable under the highlight?',
        a: 'The highlight colors the white paper and leaves the black letters black, like a real marker.',
      },
      {
        q: 'Which colors work best?',
        a: 'Yellow, because it prints as a light gray. Green and blue print as a darker gray. Keep the opacity around 40%.',
      },
      {
        q: 'Can I highlight several lines at once?',
        a: 'Drag one rectangle for each line. One tall rectangle is faster but also covers the empty ends of the lines.',
      },
      {
        q: 'Will the highlights show up in other PDF readers?',
        a: 'Yes. The highlights are part of the page, so every reader and printer shows them.',
      },
    ],
    related: ['annotate-pdf', 'edit-pdf', 'whiteout-pdf', 'flatten-pdf', 'pdf-to-text', 'add-text-to-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'add-image-to-pdf',
    title: 'Add Image to PDF',
    h1: 'Add an image to a PDF',
    description:
      'Add an image to a PDF: place a logo, stamp, photo or chart on any page, then drag and resize it. PNG transparency is kept.',
    keywords: ['insert image into pdf', 'add logo to pdf', 'put picture in pdf', 'stamp pdf', 'add photo to pdf'],
    category: 'pdf',
    icon: 'ImagePlus',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Which image formats can I place?',
        a: 'PNG and JPEG go into the PDF unchanged. GIF, BMP, WebP and SVG are saved as PNG first. For iPhone photos, use HEIC to JPG first.',
      },
      {
        q: 'Is transparency kept?',
        a: 'Yes, for PNG. If your logo has a white rectangle around it, make the background transparent first.',
      },
      {
        q: 'How large should the image be?',
        a: 'For sharp print, use about 300 pixels per inch: a logo 2 inches wide needs about 600 pixels.',
      },
      {
        q: 'Can I put the same image on every page?',
        a: 'Place it on each page you need, or use Watermark PDF to add it to all pages at once.',
      },
    ],
    related: ['watermark-pdf', 'edit-pdf', 'sign-pdf', 'images-to-pdf', 'jpg-to-pdf', 'add-text-to-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'add-text-to-pdf',
    title: 'Add Text to PDF',
    h1: 'Add text to a PDF',
    description:
      'Add text to a PDF: click anywhere on the page and type. Works on scanned forms without fields, with eight built-in fonts in any size and color.',
    keywords: ['type on pdf', 'write on pdf', 'fill in pdf by hand', 'add text to scanned pdf', 'pdf typewriter'],
    category: 'pdf',
    icon: 'TextCursorInput',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'My form is a scan with no fields. Will this work?',
        a: 'Yes. Click on the line and type. Zoom in to line up the text with the form.',
      },
      {
        q: 'How do I get the text to sit on the line?',
        a: 'Click near the line, then use the arrow keys: one point per press, ten points with Shift. One point is 1/72 inch.',
      },
      {
        q: 'Why can I not type an accented or non-Latin character?',
        a: 'The built-in PDF fonts have only Western European characters. Polish ł, Greek, Cyrillic, Hebrew, Arabic, Chinese, Japanese and Korean do not work.',
      },
      {
        q: 'Can I match the font of the printed form?',
        a: 'Nearly. Use Helvetica for forms in Arial or Helvetica, Times Roman for Times New Roman, and Courier for typewritten forms.',
      },
      {
        q: 'Can I select the typed text afterward?',
        a: 'Yes. You can select, copy and search it.',
      },
    ],
    related: ['fill-pdf-form', 'edit-pdf', 'sign-pdf', 'whiteout-pdf', 'flatten-pdf', 'pdf-to-text'],
    updated: '2026-12-28',
  },
  {
    slug: 'sign-pdf',
    title: 'Sign PDF',
    h1: 'Sign a PDF',
    description:
      'Sign a PDF: draw, type or upload your signature, drag it onto any page and download the signed file. Form fields stay fillable after you sign.',
    keywords: ['esign pdf', 'electronic signature pdf', 'sign document online', 'add signature to pdf', 'free pdf signature'],
    category: 'pdf',
    icon: 'Signature',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Is this a legally valid signature?',
        a: 'In most jurisdictions, a drawn or typed signature is valid when it shows the intent to sign. It is not a digital signature with a certificate (PAdES, eIDAS qualified, DSC). If the other party asks for one, use a signing service that issues certificates.',
      },
      {
        q: 'What is stored in the file?',
        a: 'An image of your signature on the page. The file does not record who signed or when, unless you type a date.',
      },
      {
        q: 'Where does my signature image go?',
        a: 'It stays in the memory of this browser tab and is gone when you close it.',
      },
      {
        q: 'How do I get a good-looking drawn signature?',
        a: 'Use a finger or a stylus and sign large, because the signature is scaled down. With only a mouse, the typed option usually looks better.',
      },
      {
        q: 'Can I sign a form and keep it fillable?',
        a: 'Yes. To lock the answers, use Flatten PDF afterward.',
      },
    ],
    related: ['fill-pdf-form', 'flatten-pdf', 'add-text-to-pdf', 'edit-pdf', 'signature-generator', 'watermark-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'fill-pdf-form',
    title: 'Fill Out PDF Forms',
    h1: 'Fill out a PDF form',
    description:
      'Fill out PDF forms on the page and save an editable or a flattened copy. The tool lists every field with its name, type and page.',
    keywords: ['fill pdf form', 'pdf form filler', 'complete pdf form online', 'acroform', 'editable pdf'],
    category: 'pdf',
    icon: 'ClipboardPen',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'How do I know whether my PDF has real form fields?',
        a: 'Drop it in. If the tool finds no fields, the file is a scan or a flat design. Use Add Text to PDF for that.',
      },
      {
        q: 'What is the difference between saving editable and flattened?',
        a: 'In an editable file, the next person can change the answers. In a flattened file, the answers are part of the page. Send back the flattened one.',
      },
      {
        q: 'My form says it needs Adobe Acrobat to open. What is that?',
        a: 'It is an XFA form, an older Adobe format that browsers cannot fill. The tool tells you when a file is one.',
      },
      {
        q: 'Why does a field look empty after I fill it?',
        a: 'Some forms store fields in a way that readers show differently. Save the flattened version, where the text is part of the page.',
      },
      {
        q: 'Are my answers saved anywhere?',
        a: 'No. They stay in the memory of this tab until you download the file. A page refresh deletes them.',
      },
    ],
    related: ['add-text-to-pdf', 'flatten-pdf', 'sign-pdf', 'edit-pdf', 'pdf-to-text', 'merge-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'flatten-pdf',
    title: 'Flatten PDF',
    h1: 'Flatten a PDF',
    description:
      'Flatten a PDF: merge form answers, highlights, stamps and comments into the page, so they do not disappear when the file is printed or emailed.',
    keywords: ['flatten pdf', 'flatten pdf form', 'merge annotations into pdf', 'lock pdf form fields'],
    category: 'pdf',
    icon: 'Layers2',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why do my form answers disappear in print?',
        a: 'Form fields sit on top of the page, and some printers, phones and upload portals ignore them. Flattening makes them part of the page.',
      },
      {
        q: 'What happens to highlights and sticky notes?',
        a: 'They are drawn into the page as they look in your reader, and stay visible everywhere.',
      },
      {
        q: 'Can flattening be undone?',
        a: 'No. Keep the original file.',
      },
      {
        q: 'Does flattening make the PDF smaller?',
        a: 'Usually a little. For a much smaller file, use Compress PDF.',
      },
      {
        q: 'Should I keep the links clickable?',
        a: 'Almost always. They do not change how the page looks, and the table of contents still works.',
      },
    ],
    related: ['fill-pdf-form', 'sign-pdf', 'annotate-pdf', 'redact-pdf', 'compress-pdf', 'edit-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'redact-pdf',
    title: 'Redact PDF',
    h1: 'Redact a PDF properly',
    description:
      'Redact a PDF: find names, emails, phone numbers and ID numbers, add your own boxes, and remove the text under them from the file.',
    keywords: ['redact pdf', 'black out text in pdf', 'remove sensitive information pdf', 'pdf redaction tool', 'auto redact pdf'],
    category: 'redact',
    icon: 'ShieldOff',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why is a black rectangle not enough?',
        a: 'The text under it stays in the file, and anyone can copy it. This tool turns each page with a box into an image, so the text is gone.',
      },
      {
        q: 'What does it find by itself?',
        a: 'Emails, phone numbers, card and bank numbers, ID numbers, dates of birth, addresses and keys. An optional language model finds names, organizations and places. You can keep any of them visible.',
      },
      {
        q: 'Does the whole PDF become images?',
        a: 'No, only pages with a box, and you cannot search their text any more. The other pages stay as they were.',
      },
      {
        q: 'What else is removed?',
        a: 'Document properties such as title and author, XMP metadata, bookmarks, comments, form data, attachments and scripts.',
      },
      {
        q: 'How do I check the result?',
        a: 'The tool reads the new file and tells you if a hidden value is still in it. You can also use the PDF Redaction Checker.',
      },
    ],
    related: ['pdf-redaction-checker', 'redact-scanned-document', 'remove-metadata', 'redact-text', 'flatten-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'grayscale-pdf',
    title: 'PDF to Grayscale',
    h1: 'Convert a PDF to grayscale',
    description:
      'Convert a PDF to grayscale or black and white for cheaper printing. Choose from four methods, check the preview, and set the resolution.',
    keywords: ['pdf to grayscale', 'black and white pdf', 'remove colour from pdf', 'greyscale pdf converter'],
    category: 'pdf',
    icon: 'Contrast',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'Why would I convert a PDF to grayscale?',
        a: 'Print shops often charge five to ten times more for a color page, and one colored logo is enough. A gray file prints as mono.',
      },
      {
        q: 'Which grayscale method should I choose?',
        a: 'Perceptual gray for photos and most documents. Flat average keeps similar colors apart. Black and white suits text scans. Dithered black and white keeps photos readable.',
      },
      {
        q: 'Does the text stay selectable?',
        a: 'No. Each page becomes an image, so keep the color original for searching.',
      },
      {
        q: 'What resolution should I pick?',
        a: '150 DPI for screens, 200 DPI for office printing, and 300 DPI for the best print quality, with a much larger file.',
      },
      {
        q: 'Will this make the file smaller?',
        a: 'A color scan in black and white is often 80% smaller or more. A PDF that is mostly text usually gets larger.',
      },
    ],
    related: ['invert-pdf-colors', 'compress-pdf', 'pdf-to-jpg', 'redact-pdf', 'grayscale-image', 'pdf-to-png'],
    updated: '2026-12-28',
  },
  {
    slug: 'invert-pdf-colors',
    title: 'Invert PDF Colors',
    h1: 'Invert the colors of a PDF',
    description:
      'Invert PDF colors in one of two modes. Dark mode makes the page black and the text white and keeps hues. True negative inverts every color.',
    keywords: ['invert pdf colors', 'dark mode pdf', 'negative pdf', 'night mode pdf', 'white to black pdf'],
    category: 'pdf',
    icon: 'SunMoon',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What is the difference between dark mode and a true negative?',
        a: 'Dark mode makes the paper black and the text white, and a red stamp stays red. A true negative also turns red into cyan. Use dark mode for reading and the negative for scanned film.',
      },
      {
        q: 'Why not use the night mode of my reader?',
        a: 'Night mode works only in that reader. An inverted file is dark on every device.',
      },
      {
        q: 'Does this save battery?',
        a: 'On an OLED screen, yes, because black pixels are off. On an LCD screen, no.',
      },
      {
        q: 'Will the text still be selectable?',
        a: 'No. Each page becomes an image, so keep the original for searching.',
      },
      {
        q: 'Should I invert a document that contains photographs?',
        a: 'Usually not, because the photos become negatives too. They look less strange in dark mode.',
      },
    ],
    related: ['grayscale-pdf', 'pdf-to-png', 'compress-pdf', 'pdf-to-jpg', 'redact-pdf', 'edit-pdf'],
    updated: '2026-12-28',
  },
]
