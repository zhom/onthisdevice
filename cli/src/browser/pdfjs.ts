/** pdf.js for Node, in place of `pdfjs-dist`: its worker runs in this process, and its fonts come from this package. */
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.mjs'
import { fileURLToPath } from 'node:url'

Object.assign(globalThis, { pdfjsWorker: worker })

/** pdf.js wants a slash at the end, also on Windows. */
const folder = (name: string): string => fileURLToPath(new URL(`./pdfjs/${name}/`, import.meta.url)).replaceAll('\\', '/')

export * from 'pdfjs-dist/legacy/build/pdf.mjs'

export const getDocument: typeof pdfjs.getDocument = (source) =>
  pdfjs.getDocument({
    ...(source as object),
    cMapUrl: folder('cmaps'),
    standardFontDataUrl: folder('standard_fonts'),
    wasmUrl: folder('wasm'),
    iccUrl: folder('iccs'),
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  })
