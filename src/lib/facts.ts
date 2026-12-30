/** The key facts, in the same words on the home page, /pricing, llms.txt and in the README. */
export const KEY_FACTS: { label: string; text: string }[] = [
  { label: 'What this is', text: 'Online tools for PDFs, images, video, audio, text, data and calculations. They run in your browser.' },
  { label: 'Price', text: 'Free, also for work. There is no paid plan, no account, no daily quota and no watermark.' },
  { label: 'How to start', text: 'Open a tool and choose a file or type a value. There is nothing to install.' },
  { label: 'Main difference', text: 'Your files are never uploaded. Your device does the work, also for the AI tools.' },
]

/** Largest file for each kind of tool; a tool shows its own limit where it takes the file. */
export const FILE_LIMITS: { files: string; limit: string }[] = [
  { files: 'Images', limit: '200 to 250 MB in most tools' },
  { files: 'Photos in AI tools', limit: '60 MB' },
  { files: 'PDFs', limit: '300 to 800 MB in most tools' },
  { files: 'Audio', limit: '1 to 2 GB' },
  { files: 'Video', limit: '1 to 4 GB' },
]
