import type { Tool } from './types'

/**
 * Redaction tools. Detection models (faces, plates, text entities, OCR, speech)
 * are static files on this site and run in the browser; see src/lib/ml/.
 * Upgraded older tools in this category live in their own modules:
 * blur-face-in-photo, blur-license-plate, censor-image (extra-photo.ts) and
 * redact-pdf (extra-pdf-edit.ts).
 */
export const tools: Tool[] = [
  {
    slug: 'redact-text',
    title: 'Text Redactor',
    h1: 'Redact personal data in text',
    description:
      'Redact text: names, emails, phone numbers, addresses and ID numbers are found and masked. Pattern rules and a language model run in your browser.',
    keywords: ['text redactor', 'anonymize text', 'remove personal information from text', 'pii redaction', 'mask names in text', 'redact document text'],
    category: 'redact',
    icon: 'TextSelect',
    popular: true,
    accepts: ['txt', 'md', 'csv', 'json', 'log', 'eml'],
    faqs: [
      {
        q: 'What does the tool find?',
        a: 'Names of people, organizations and places, emails, phone numbers, card numbers, IBANs, IP addresses, dates and ID numbers. You choose which types to hide.',
      },
      {
        q: 'Is my text sent anywhere?',
        a: 'No. The language model downloads once from this site and runs in your browser.',
      },
      {
        q: 'Can I hide a word the model missed?',
        a: 'Yes. Add it to the always-hide list, and every match is masked. To keep an item visible, press its mark.',
      },
      {
        q: 'How is the text masked?',
        a: 'With a label such as [NAME], a numbered label such as [NAME 1], a row of black squares, or a realistic fake value that stays the same for each person.',
      },
    ],
    related: ['secrets-scrubber', 'anonymize-csv', 'redact-pdf', 'redact-screenshot'],
    updated: '2026-12-28',
  },
  {
    slug: 'blur-faces-in-video',
    title: 'Video Face Blur',
    h1: 'Blur faces in a video',
    description:
      'Find and blur every face in a video and export an MP4 with the sound kept. You can keep chosen people visible. Runs in your browser.',
    keywords: ['blur faces in video', 'video face blur', 'anonymize video', 'blur people in video', 'face blur online'],
    category: 'redact',
    icon: 'Video',
    popular: true,
    accepts: ['mp4', 'mov', 'webm', 'mkv'],
    faqs: [
      {
        q: 'How does it find the faces?',
        a: 'A small face detection model checks 8 frames per second, and a tracker follows each face between those frames, so the blur does not flicker.',
      },
      {
        q: 'Can I keep one face visible?',
        a: 'Yes. After the scan, each person is listed with a picture. Click a person to keep their face visible in the whole video.',
      },
      {
        q: 'How long does it take?',
        a: 'On a recent laptop, a one-minute 1080p video takes about 30 to 60 seconds to scan and less than that to export. Phones and older computers take longer.',
      },
      {
        q: 'What file do I get?',
        a: 'An MP4 file (H.264) with sound, at up to 1080p. If your browser cannot encode H.264, you get a WebM file. Location and device data are not copied.',
      },
      {
        q: 'Is the video uploaded?',
        a: 'No. Your browser scans, blurs and encodes the video. The face model downloads once from this site.',
      },
    ],
    related: ['blur-face-in-photo', 'face-blur-camera', 'redact-screen-recording', 'compress-video'],
    updated: '2026-12-28',
  },
  {
    slug: 'face-blur-camera',
    title: 'Face Blur Camera',
    h1: 'Blur faces on your webcam live',
    description:
      'Turn on your camera, and each face in view is blurred live. Keep your own face visible, record a clip, or share the window in a video call.',
    keywords: ['blur background people webcam', 'face blur camera', 'webcam face blur', 'hide faces on video call', 'live face blur'],
    category: 'redact',
    icon: 'Webcam',
    faqs: [
      {
        q: 'Can I use it in a video call?',
        a: 'Yes, by sharing a window. Press "Open in a window" and share that window in the call. A web page cannot add a camera to your system.',
      },
      {
        q: 'How do I keep my own face visible?',
        a: 'Turn on "Keep the largest face". The face nearest the camera stays sharp and every other face is blurred.',
      },
      {
        q: 'Can I record a clip?',
        a: 'Yes. Press Record to save the blurred picture as MP4 or WebM, with sound if you turn it on.',
      },
      {
        q: 'Does the video go to a server?',
        a: 'No. The camera picture is processed and recorded inside your browser.',
      },
    ],
    related: ['blur-faces-in-video', 'blur-face-in-photo', 'webcam-test', 'screen-recorder'],
    updated: '2026-12-28',
  },
  {
    slug: 'secrets-scrubber',
    title: 'Secrets Scrubber',
    h1: 'Remove API keys and passwords from logs',
    description:
      'Remove API keys, tokens, passwords, private keys, IP addresses and internal host names from logs, code and config files before you share them.',
    keywords: ['remove api keys from logs', 'redact secrets', 'scrub logs', 'mask tokens in code', 'sanitize log file', 'secret scanner'],
    category: 'redact',
    icon: 'KeyRound',
    popular: true,
    accepts: ['log', 'txt', 'json', 'yaml', 'yml', 'env', 'ini', 'toml', 'conf'],
    faqs: [
      {
        q: 'Which secrets does it detect?',
        a: 'Keys and tokens from more than 60 providers, private key blocks, JWTs, passwords in URLs and config lines, IP addresses, email addresses, internal host names, and long random strings.',
      },
      {
        q: 'Does it keep the structure of the log?',
        a: 'Yes. Only the secret value is replaced, so line numbers, keys and timestamps stay as they were.',
      },
      {
        q: 'Should I rotate a key that I scrubbed?',
        a: 'Yes, if the key was ever shared, committed or pasted into a chat. Scrubbing protects only the copy you share next.',
      },
    ],
    related: ['redact-text', 'jwt-decoder', 'redact-screenshot', 'anonymize-csv'],
    updated: '2026-12-28',
  },
  {
    slug: 'anonymize-chat-screenshot',
    title: 'Chat Screenshot Anonymizer',
    h1: 'Anonymize a chat screenshot',
    description:
      'Hide names, phone numbers, profile pictures and links in WhatsApp, Telegram, iMessage or Slack screenshots. You can write fake names over the real ones.',
    keywords: ['anonymize chat screenshot', 'hide names in screenshot', 'blur whatsapp screenshot', 'censor chat', 'hide profile picture'],
    category: 'redact',
    icon: 'MessagesSquare',
    accepts: ['png', 'jpg', 'jpeg', 'webp'],
    faqs: [
      {
        q: 'Which chat apps does it work with?',
        a: 'Any app that shows text and round profile pictures, such as WhatsApp, Telegram, iMessage, Signal, Messenger, Slack and Discord, in light and dark themes.',
      },
      {
        q: 'Can I keep the message text and hide only the names?',
        a: 'Yes. Choose which types to hide: names, phone numbers, emails, links, profile pictures.',
      },
      {
        q: 'Can someone undo the blur?',
        a: 'A solid fill cannot be undone, because it replaces the pixels. Blur and pixelation can sometimes be reversed for short text such as a phone number.',
      },
    ],
    related: ['redact-screenshot', 'censor-image', 'blur-face-in-photo', 'remove-metadata'],
    updated: '2026-12-28',
  },
  {
    slug: 'anonymize-chat-text',
    title: 'Chat Text Anonymizer',
    h1: 'Anonymize a chat with fake names',
    description:
      'Replace each person in a chat with the same fake name every time. Works with chat exports from WhatsApp, Telegram, Slack, Teams and Discord.',
    keywords: ['anonymize chat', 'anonymize whatsapp chat', 'replace names in chat', 'chat export anonymizer', 'pseudonymize conversation'],
    category: 'redact',
    icon: 'MessageSquareDashed',
    accepts: ['txt', 'json', 'csv', 'html'],
    faqs: [
      {
        q: 'Does the same person always get the same fake name?',
        a: 'Yes. Each sender and each person named in the messages gets one fake name in every line.',
      },
      {
        q: 'How do I anonymize a WhatsApp chat?',
        a: 'In WhatsApp, open the chat, choose Export chat without media, and drop the .txt file here.',
      },
      {
        q: 'Can I use it before I paste a chat into an AI chatbot?',
        a: 'Yes. Names, numbers, emails and addresses are replaced on your device before you copy the text.',
      },
      {
        q: 'Is it always correct?',
        a: 'No. Nicknames and names written in lower case can be missed. Read the result, and add missed words to the always-hide list.',
      },
    ],
    related: ['anonymize-chat-screenshot', 'redact-text', 'anonymize-csv', 'secrets-scrubber'],
    updated: '2026-12-28',
  },
  {
    slug: 'redact-screenshot',
    title: 'Screenshot Redactor',
    h1: 'Redact a screenshot',
    description:
      'Redact a screenshot: the tool reads the text and covers emails, phone numbers, usernames, keys and faces. Check the boxes, then save a PNG.',
    keywords: ['redact screenshot', 'blur text in screenshot', 'hide email in screenshot', 'censor screenshot', 'screenshot privacy'],
    category: 'redact',
    icon: 'ScanText',
    popular: true,
    accepts: ['png', 'jpg', 'jpeg', 'webp'],
    faqs: [
      {
        q: 'How does it read the screenshot?',
        a: 'A text reader (OCR) finds each word and its position. Pattern rules and a language model mark the words that hold personal data.',
      },
      {
        q: 'Can I add or remove boxes?',
        a: 'Yes. Click a box to keep that part visible, or drag on the image to add a box.',
      },
      {
        q: 'Can I paste a screenshot?',
        a: 'Yes. Press Ctrl+V or Cmd+V on the page.',
      },
    ],
    related: ['anonymize-chat-screenshot', 'censor-image', 'secrets-scrubber', 'redact-screen-recording'],
    updated: '2026-12-28',
  },
  {
    slug: 'redact-screen-recording',
    title: 'Screencast Redactor',
    h1: 'Redact a screen recording',
    description:
      'Hide emails, API keys, names and faces in a screen recording or product demo. The tool reads the text on the screen and covers it. Export as MP4.',
    keywords: ['redact screen recording', 'blur sensitive info in video', 'blur email in video', 'screencast redaction', 'hide api key in video'],
    category: 'redact',
    icon: 'MonitorPlay',
    accepts: ['mp4', 'mov', 'webm', 'mkv'],
    faqs: [
      {
        q: 'Does it read every frame?',
        a: 'It looks at three frames a second and reads each one in which the screen changed. A box stays until a later reading no longer finds the text there.',
      },
      {
        q: 'Can I add a box by hand?',
        a: 'Yes. Pause on a frame, press Add a box, draw it, and set its start and end time.',
      },
      {
        q: 'Blur or black box?',
        a: 'A solid fill is the safest for text, because blurred text can sometimes be read.',
      },
      {
        q: 'Is the recording uploaded?',
        a: 'No. Your browser reads, covers and encodes the video.',
      },
    ],
    related: ['redact-screenshot', 'blur-faces-in-video', 'screen-recorder', 'secrets-scrubber'],
    updated: '2026-12-28',
  },
  {
    slug: 'pdf-redaction-checker',
    title: 'PDF Redaction Checker',
    h1: 'Check a redacted PDF for leaks',
    description:
      'Check a redacted PDF for text under black boxes, earlier versions, hidden layers and metadata. You get a report for each page.',
    keywords: ['check pdf redaction', 'redaction checker', 'find text under black box pdf', 'bad redaction', 'pdf redaction test'],
    category: 'redact',
    icon: 'FileSearch',
    accepts: ['pdf'],
    faqs: [
      {
        q: 'What does a failed redaction look like?',
        a: 'A black rectangle is drawn over text that is still in the file. Anyone can select and copy that text.',
      },
      {
        q: 'What else does it check?',
        a: 'Earlier versions saved in the same file, document properties and XMP metadata, comments, form field values, attachments, bookmarks, and text that is white or too small to see.',
      },
      {
        q: 'How do I fix a leak?',
        a: 'Open the original in Redact PDF on this site. It removes the text under each box. Then check the new file here.',
      },
    ],
    related: ['redact-pdf', 'remove-metadata', 'pdf-metadata-editor', 'flatten-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'remove-metadata',
    title: 'Metadata Remover',
    h1: 'Remove metadata from photos and documents',
    description:
      'Remove metadata from JPG, PNG, WebP, HEIC, PDF, Word, Excel, PowerPoint, MP4 and MOV files: GPS location, camera details, author names and dates.',
    keywords: ['remove metadata', 'metadata stripper', 'remove exif', 'remove author from word document', 'remove pdf metadata', 'strip gps from photo'],
    category: 'redact',
    icon: 'FileX2',
    popular: true,
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'pdf', 'docx', 'xlsx', 'pptx', 'mp4', 'mov'],
    faqs: [
      {
        q: 'What metadata is removed?',
        a: 'Photos: EXIF, GPS, camera and lens, XMP and the embedded thumbnail. PDFs: document properties and XMP. Word, Excel and PowerPoint: author, last editor, company, comments, revision count and custom properties. Videos: location, title, author and device.',
      },
      {
        q: 'Does it change the quality of my photo?',
        a: 'No. The tool removes the metadata and copies the image data unchanged.',
      },
      {
        q: 'Can I see the metadata first?',
        a: 'Yes. The tool lists every field it finds in each file.',
      },
    ],
    related: ['remove-exif-data', 'image-metadata-viewer', 'pdf-metadata-editor', 'pdf-redaction-checker'],
    updated: '2026-12-28',
  },
  {
    slug: 'redact-id-card',
    title: 'ID Redactor',
    h1: 'Redact a passport or ID card',
    description:
      "Cover document numbers, birth dates, signatures and the machine-readable zone on a passport, driver's license or ID card before you send a copy.",
    keywords: ['redact passport', 'hide id number', 'mask id card copy', 'redact driving licence', 'passport copy watermark'],
    category: 'redact',
    icon: 'IdCard',
    accepts: ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
    faqs: [
      {
        q: 'Which fields does it find?',
        a: "The machine-readable zone, document number, personal number, the dates of birth, issue and expiry, the address on EU driver's licenses, the signature and the photo. You choose which to hide.",
      },
      {
        q: 'What is the machine-readable zone?',
        a: 'The two or three lines of letters, numbers and < signs at the bottom of a passport or ID card. They repeat your name, document number and dates.',
      },
      {
        q: 'Can I add a watermark too?',
        a: 'Yes. Add a line such as "Copy for Acme Ltd, 30 Oct 2026", which is drawn across the whole image. A copy marked for one purpose is less useful to a thief.',
      },
      {
        q: 'Is my ID sent to a server?',
        a: 'No. The image is read and edited in your browser.',
      },
    ],
    related: ['redact-signature', 'redact-scanned-document', 'passport-photo-maker', 'watermark-image'],
    updated: '2026-12-28',
  },
  {
    slug: 'bleep-audio',
    title: 'Audio Bleeper',
    h1: 'Bleep out names and numbers in audio',
    description:
      'Transcribe a recording, find names, numbers and words you choose, and bleep them. Export WAV, MP3 or the video. The speech model runs on your device.',
    keywords: ['audio bleeper', 'bleep out words', 'censor audio', 'bleep names in podcast', 'remove personal info from audio'],
    category: 'redact',
    icon: 'AudioLines',
    accepts: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'webm', 'mp4', 'mov'],
    faqs: [
      {
        q: 'How does it know where each word is?',
        a: 'A speech recognition model writes down each word with its start and end time. Press words in the transcript to bleep them.',
      },
      {
        q: 'Which languages are supported?',
        a: 'English works best. The model also transcribes about 90 other languages with less accuracy.',
      },
      {
        q: 'Bleep or silence?',
        a: 'Choose a 1 kHz tone, silence or noise. Each bleep starts 150 ms before the word and ends 150 ms after it. You can change that margin.',
      },
      {
        q: 'Can I bleep the sound of a video?',
        a: 'Yes. The picture stays unchanged, and you get an MP4 or WebM file with the new sound.',
      },
      {
        q: 'Is the recording uploaded?',
        a: 'No. The speech model and the name finder download once from this site and run in your browser.',
      },
    ],
    related: ['trim-audio', 'redact-text', 'voice-recorder', 'audio-converter'],
    updated: '2026-12-28',
  },
  {
    slug: 'anonymize-csv',
    title: 'CSV Anonymizer',
    h1: 'Anonymize a CSV file',
    description:
      'Find the columns with names, emails, phone numbers and IDs in a CSV file, then mask, hash or replace them with fake values of the same type.',
    keywords: ['anonymize csv', 'mask data in csv', 'fake data from csv', 'pseudonymize spreadsheet', 'test data anonymization'],
    category: 'redact',
    icon: 'Sheet',
    accepts: ['csv', 'tsv', 'xlsx', 'json'],
    faqs: [
      {
        q: 'How are personal data columns found?',
        a: 'The tool checks the header and a sample of the values in each column. You can change any column before you export.',
      },
      {
        q: 'Hash, mask or fake?',
        a: 'Hash gives equal outputs for equal inputs, so you can still join tables. Mask keeps the format, such as j***@e***.com. Fake writes a realistic value of the same type.',
      },
      {
        q: 'Is a hashed email anonymous?',
        a: 'A plain hash is not: anyone with a list of emails can hash it and compare. The tool uses a secret key that stays in your browser, which prevents this.',
      },
    ],
    related: ['redact-text', 'csv-to-json', 'excel-to-csv', 'secrets-scrubber'],
    updated: '2026-12-28',
  },
  {
    slug: 'redact-signature',
    title: 'Signature Redactor',
    h1: 'Hide signatures on scanned documents',
    description:
      'Find handwritten signatures and stamps on scanned pages and cover them with a black box. Works with PDF, JPG and PNG scans in your browser.',
    keywords: ['redact signature', 'hide signature on document', 'remove signature from pdf', 'blur signature', 'cover stamp'],
    category: 'redact',
    icon: 'Signature',
    accepts: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'How does it find a signature?',
        a: 'A small model trained on handwritten signatures looks at each page. Stamps are found by colored ink in a ring or a frame.',
      },
      {
        q: 'Does it mark other handwriting?',
        a: 'Sometimes, for example notes in the margin and initials. Click a box to keep that area visible.',
      },
      {
        q: 'Why hide a signature?',
        a: 'A clear copy of a signature makes forgery easier. Cover it when you share a contract or a letter as an example.',
      },
      {
        q: 'What happens to a PDF?',
        a: 'Pages with a covered signature become images, so nothing is left under the box. The other pages keep their text.',
      },
    ],
    related: ['redact-scanned-document', 'redact-id-card', 'redact-pdf', 'sign-pdf'],
    updated: '2026-12-28',
  },
  {
    slug: 'redact-scanned-document',
    title: 'Document Redactor',
    h1: 'Redact a scanned document',
    description:
      'Redact scanned letters, invoices and forms: OCR reads each page, finds personal data and covers it with black boxes. Export PDF, PNG or JPG.',
    keywords: ['redact scanned pdf', 'redact scanned document', 'ocr redaction', 'black out text in scan', 'redact image of document'],
    category: 'redact',
    icon: 'FileScan',
    accepts: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
    faqs: [
      {
        q: 'My PDF has no text layer. Does it work?',
        a: 'Yes. The tool reads each page with OCR, so scans and photos of pages work.',
      },
      {
        q: 'What does it find?',
        a: 'Names, addresses, emails, phone numbers, account and card numbers, dates and ID numbers, plus any words you add.',
      },
      {
        q: 'Is the output searchable?',
        a: 'No. The pages are saved as images, so no hidden text is left under a box.',
      },
      {
        q: 'Which languages can it read?',
        a: 'English works best. Other languages in Latin script are read with more mistakes, so check each page.',
      },
    ],
    related: ['redact-pdf', 'redact-signature', 'redact-id-card', 'pdf-redaction-checker'],
    updated: '2026-12-28',
  },
]
