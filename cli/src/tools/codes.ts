/** QR codes and barcodes. */
import { readContent } from '@/lib/files/codes/content'
import { openPicture, scan } from '@/lib/files/codes/scan'
import QRCode from 'qrcode'
import { InputError, extensionOf, plural, stem, tool } from '../tool'
import { toRaster } from './images'

const LEVELS = { l: 'L', m: 'M', q: 'Q', h: 'H' } as const

export const codeTools = [
  tool({
    name: 'qr-code-scanner',
    group: 'code',
    about: 'Read the QR codes and barcodes in an image.',
    accepts: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'heic', 'heif', 'tiff', 'tif', 'svg'],
    takes: 'each',
    options: { details: { type: 'flag', about: 'JSON with the type, the fields and the place of each code.' } },
    async run([file], { details }) {
      const [picture] = /^(heic|heif|tiff?|svg)$/.test(extensionOf(file.name)) ? await toRaster(file) : [file]
      const { codes } = await scan(await openPicture(picture), false)
      if (codes.length === 0) throw new InputError(`There is no readable code in ${file.name}.`)
      const value = details ? JSON.stringify(codes.map((c) => ({ text: c.text, format: c.formatLabel, content: readContent(c.text, c.format, c.binary), corners: c.corners })), null, 2) : codes.map((c) => c.text).join('\n')
      return { text: { name: `${stem(file.name)}-codes.${details ? 'json' : 'txt'}`, value: `${value}\n` }, summary: `Found ${plural(codes.length, 'code')}: ${codes.map((c) => c.formatLabel).join(', ')}.` }
    },
  }),
  tool({
    name: 'qr-code-generator',
    group: 'code',
    about: 'Make a QR code from a text or a link, as PNG or SVG.',
    accepts: [],
    takes: 'all',
    min: 0,
    max: 0,
    options: {
      text: { type: 'text', required: true, example: 'https://example.com', about: 'What the code contains.' },
      format: { type: 'choice', values: ['png', 'svg'], default: 'png', about: 'Type of the image.' },
      size: { type: 'number', default: 512, min: 64, max: 4096, whole: true, about: 'Width in pixels.' },
      level: { type: 'choice', values: ['l', 'm', 'q', 'h'], default: 'm', about: 'How much damage the code survives: 7, 15, 25 or 30 percent.' },
    },
    async run(_files, { text, format, size, level }) {
      const options = { errorCorrectionLevel: LEVELS[level], width: size, margin: 4 }
      let data: Blob
      try {
        data = format === 'svg' ? new Blob([await QRCode.toString(text, { ...options, type: 'svg' })]) : new Blob([new Uint8Array(await QRCode.toBuffer(text, options))])
      } catch {
        throw new InputError('This text is too long for a QR code. The most is about 2,900 bytes at level l.')
      }
      return { files: [{ name: `qr-code.${format}`, data }], summary: 'Made the QR code.' }
    },
  }),
]
