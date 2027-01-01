/** Writes the document properties of a PDF: title, author, dates and the programs that made it. */
import type { PDFDocument } from 'pdf-lib'
import type { PdfLib } from './pdf-shared'

export interface Details {
  title: string
  author: string
  subject: string
  /** With commas between them. */
  keywords: string
  creator: string
  producer: string
  created: Date | null
  modified: Date | null
}

/** Empty fields are removed from the file. */
export function writeDetails(lib: PdfLib, doc: PDFDocument, details: Details, stripXmp: boolean): void {
  doc.setTitle(details.title)
  doc.setAuthor(details.author)
  doc.setSubject(details.subject)
  doc.setCreator(details.creator)
  doc.setProducer(details.producer)
  doc.setKeywords(
    details.keywords
      .split(/[,\n]/)
      .map((k) => k.trim())
      .filter(Boolean),
  )
  if (details.created) doc.setCreationDate(details.created)
  if (details.modified) doc.setModificationDate(details.modified)

  // pdf-lib only ever writes entries, so a field that was cleared has to be deleted by hand.
  // Otherwise the old author name would silently survive in the saved file.
  const info = doc.context.lookupMaybe(doc.context.trailerInfo.Info, lib.PDFDict)
  if (info) {
    const drop = (key: string, value: string | Date | null) => {
      if (!value || (typeof value === 'string' && !value.trim())) info.delete(lib.PDFName.of(key))
    }
    drop('Title', details.title)
    drop('Author', details.author)
    drop('Subject', details.subject)
    drop('Keywords', details.keywords)
    drop('Creator', details.creator)
    drop('Producer', details.producer)
    drop('CreationDate', details.created)
    drop('ModDate', details.modified)
  }

  if (stripXmp) doc.catalog.delete(lib.PDFName.of('Metadata'))
}
