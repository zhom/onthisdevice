import type { Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'

export const tools: Tool[] = [
  {
    slug: 'qr-code-scanner',
    title: 'QR Code Scanner',
    h1: 'Scan a QR code from an image or camera',
    description: 'Read a QR code from a screenshot, a photo or your camera. See the full link, Wi-Fi password or contact before you open anything.',
    keywords: ['scan qr code online', 'qr code reader', 'read qr code from image', 'qr code scanner for pc', 'scan qr code from screenshot', 'qr decoder', 'qr code to text', 'webcam qr scanner', 'scan wifi qr code to get password'],
    category: 'generators',
    icon: 'ScanQrCode',
    popular: true,
    accepts: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'],
    faqs: [
      { q: 'How do I scan a QR code that is on my own screen?', a: 'Take a screenshot of it and paste the screenshot into this page with Ctrl+V or Cmd+V. You can also save the picture and drop the file.' },
      { q: 'Does the page open the link by itself?', a: 'No. It shows the site name and the full address, and the link opens only when you press the button.' },
      { q: 'Can I get a Wi-Fi password out of a QR code?', a: 'Yes. A Wi-Fi code holds the network name, the password and the security type as plain text. The page hides the password until you press Show.' },
      { q: 'Can it read several QR codes in one picture?', a: 'Yes, up to 64. Each code gets a number in the preview, and you can copy all of them or download a CSV file.' },
      { q: 'Does it work without a connection?', a: 'Yes, while the page is open. The reader is a 1 MB file that loads with the first scan.' },
    ],
    related: ['qr-code-generator', 'barcode-scanner', 'wifi-qr-code-generator', 'vcard-qr-code-generator', 'url-parser'],
    updated: UPDATED,
  },
  {
    slug: 'barcode-scanner',
    title: 'Barcode Scanner',
    h1: 'Scan a barcode with your camera or a photo',
    description: 'Scan EAN, UPC, Code 128, Data Matrix, PDF417 and other barcodes with a camera or from a photo, and save the whole list as a CSV file.',
    keywords: ['barcode reader online', 'scan barcode from image', 'upc scanner', 'ean scanner', 'read barcode from photo', 'code 128 reader', 'data matrix scanner', 'pdf417 reader', 'webcam barcode scanner', 'isbn scanner'],
    category: 'generators',
    icon: 'ScanBarcode',
    accepts: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'],
    faqs: [
      { q: 'Can I look up a product with its barcode here?', a: 'No. The barcode holds only a number, and this page does not contact a product database. Copy the number and search for it in a shop or a search engine.' },
      { q: 'Can I scan a stack of items into a spreadsheet?', a: 'Yes. Turn on Keep scanning, show each item to the camera, then download the CSV file. A code that is already in the list is not added again.' },
      { q: 'Why does my webcam not read a small barcode?', a: 'Most webcams cannot focus closer than about 15 cm. Take a photo with a phone and drop the file on the page.' },
      { q: 'Does it check the check digit?', a: 'Yes for the formats that have a required one, such as EAN, UPC and Code 128. A damaged code gives no result instead of a wrong number.' },
    ],
    related: ['barcode-generator', 'qr-code-scanner', 'qr-code-generator', 'luhn-checker', 'anonymize-csv'],
    updated: UPDATED,
  },
]
