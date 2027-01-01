/** What the PDF engines tell a visitor. They stand here because the engines themselves are not translated (i18n/strings.mjs). */
import { UserError } from '../jobs'

export const problems = {
  archiveLocked: () => new UserError('This PDF has a password or a print or copy lock. An archive file cannot have one. Use Unlock PDF first.'),
  archiveUnreadable: () => new UserError('This PDF cannot be read. Use Repair PDF first.'),
  noPages: () => new UserError('This PDF has no pages.'),
  noParts: () => new UserError('This file has no parts of a PDF in it. It is empty, was overwritten, or is another kind of file.'),
  repairLocked: () => new UserError('This PDF has a password. Open it with Unlock PDF first, then repair the result.'),
  noPageLeft: () => new UserError('No page is left in this file. Its parts are damaged too much to build a PDF from them.'),
  bookletMargins: () => new UserError('The margins leave no space for the pages. Make them smaller.'),
}
