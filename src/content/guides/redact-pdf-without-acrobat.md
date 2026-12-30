---
title: "How to redact a PDF without Acrobat, for free"
heading: "How to redact a PDF without Acrobat"
description: "Redact a PDF for free without Acrobat Pro: find names and numbers, remove the text under each box, and check the file before you send it."
lead: "Open the PDF in Redact PDF, check the boxes that it proposes, add your own, and save. The tool removes the text under each box. A black rectangle from a normal PDF editor does not do that, and anyone can copy the text under it."
updated: "2026-12-30"
tools: [redact-pdf, pdf-redaction-checker, redact-scanned-document, redact-text, remove-metadata, redact-signature]
faqs:
  - q: "Can redacted text be recovered?"
    a: "If somebody only drew a black box, yes: select the area, copy, and paste. If the text was removed from the file or the page was turned into an image, no."
  - q: "Can I redact a PDF in Word or Preview?"
    a: "Preview on a Mac has a Redact tool that removes the text. Word has none: black highlighting keeps the words in the file."
  - q: "Can I use a marker on paper?"
    a: "Yes, if you scan the page after that and the ink covers the text completely. Hold the page to the light first. Thin ink lets the letters show."
  - q: "Does the redacted PDF stay searchable?"
    a: "The pages without a box do. A page with a box becomes an image, so its text can no longer be searched."
---

## Steps

1. Open [Redact PDF](/redact-pdf) and drop in the file.
2. The tool marks emails, phone numbers, card and bank numbers, ID numbers, dates of birth, addresses and keys. Switch on the language model to find names, organizations and places too.
3. Read each page. Click a box to keep that text visible, or drag to add a box.
4. Save the file. Document properties, comments, bookmarks, attachments and form data are removed too.
5. Drop the new file in the [PDF Redaction Checker](/pdf-redaction-checker). It looks for text under boxes, earlier versions and hidden layers.

![Redact PDF with a demo tenancy agreement: the street address and the postal code are covered, and a list shows what was found.](./redact-pdf.webp)

## Why a black box is not enough

A PDF stores text and drawings as separate objects. A rectangle on top of a sentence hides it from your eyes, and the sentence stays in the file. A search, a copy or a screen reader still finds it. Real redaction deletes the text object or replaces the page with a picture of it.

## What people forget

- The file properties hold the author, the title and the name of the program.
- The same name often stands in a header or a footnote. Search the finished PDF for it.
- Scans have signatures and stamps. [Signature Redactor](/redact-signature) finds them.
- A file name such as "Dismissal-J-Smith.pdf" gives the name away.

## Scans

A scan has no text object, only a picture. Use [Document Redactor](/redact-scanned-document): it reads the picture, finds the personal data and covers it. Here a solid box in the picture is safe, because no text lies under it. If the scan already has a text layer from OCR, treat it as a normal PDF.
