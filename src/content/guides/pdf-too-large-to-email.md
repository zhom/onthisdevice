---
title: "PDF too large to email? Four ways to fix it"
heading: "What to do when a PDF is too large to email"
description: "Gmail takes 25 MB in total and iCloud Mail 20 MB, and encoding adds a third. Find what makes the PDF large, then shrink, split or crop it."
lead: "Aim for a PDF of 18 MB or less. Gmail accepts 25 MB for a message, but email encoding makes each attachment about a third larger. Compress a scan, split a long document, or remove the pages that nobody needs."
updated: "2026-12-31"
tools: [compress-pdf, compress-pdf-to-size, split-pdf, delete-pages-from-pdf, grayscale-pdf, extract-images-from-pdf]
faqs:
  - q: "Why does a 20 MB file not fit in a 25 MB message?"
    a: "Email carries files as text. This encoding adds about a third, so 20 MB becomes about 27 MB."
  - q: "Does compressing hurt the quality?"
    a: "The clean-up without loss does not. The quality levels make pages into images at 150, 110 or 72 DPI. At 150 DPI, printed text still looks sharp."
  - q: "How small can a scan get?"
    a: "A phone scan of ten pages often fits in 1 MB. Compress PDF to 1MB shows the JPEG quality of each page, so you can judge the result."
  - q: "Should I put the PDF in a ZIP file?"
    a: "It seldom helps. The images in a PDF are already compressed. Some mail systems also block ZIP files."
---

## Find out what makes the file large

Text takes almost no space: a book of 300 pages can be under 2 MB. Large PDFs contain scans or photos. A phone scan app can store 3 to 5 MB for each page. Embedded fonts add a few hundred KB each.

## Choose the fix

| The PDF is | Do this |
| --- | --- |
| A scan | [Compress PDF](/compress-pdf) at 110 or 150 DPI |
| Limited to an exact size by a form | [Compress PDF to a Size](/compress-pdf-to-size) and type the limit |
| Long, and the reader needs a part | [Split PDF](/split-pdf) by page ranges |
| Full of blank or extra pages | [Delete Pages from PDF](/delete-pages-from-pdf) |
| A color scan of black text | [Grayscale PDF](/grayscale-pdf), then compress |
| Text only, and still large | The clean-up without loss in [Compress PDF](/compress-pdf) |

## Before you send it

Open the smaller file and zoom in on the smallest print, for example a footnote or a serial number. If you cannot read it, go up one quality level. Keep the original, because each compression removes detail for good. If the PDF is in Nextcloud, [an app](/integrations/nextcloud) opens it in the tools from the file menu.

If the text must stay searchable, do not use a quality level. Split the file in two messages, or run [OCR PDF](/ocr-pdf) on the small version to add a text layer again.
