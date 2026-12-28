import type { Tool } from '@/lib/tools/types'

export const tools: Tool[] = [
  {
    slug: 'encrypt-file',
    title: 'Encrypt File',
    h1: 'Encrypt a file with a password',
    description: 'Lock any file with a password, and unlock it on the same page. AES-256 encryption with an Argon2id key, for files of 1 GB and more.',
    keywords: ['password protect a file', 'encrypt file online', 'decrypt file online', 'lock file with password', 'aes 256 file encryption', 'encrypt folder with password', 'file encryption tool', 'secure file sharing password', 'encrypt photo', 'encrypt video file'],
    category: 'security',
    icon: 'FileLock',
    popular: true,
    faqs: [
      { q: 'What happens if I forget the password?', a: 'The file cannot be opened. There is no reset and no copy of the password. Save it in a password manager before you delete the original file.' },
      { q: 'How does the other person open the file?', a: 'They open this page, drop the .locked file and type the password. A short Python script on this page does the same without the site.' },
      { q: 'How large can a file be?', a: 'The page works through the file in pieces of 1 MB, so 1 GB is fine on a normal laptop. The browser needs free disk space for the result.' },
      { q: 'Can I encrypt a folder?', a: 'Make a ZIP of the folder first with the ZIP Files tool, then lock the ZIP. The names of the files inside are then hidden too.' },
      { q: 'Can I open files that other programs encrypted?', a: 'No. The page opens files in its own format only. It cannot open ZIP, 7z, GPG or VeraCrypt files.' },
    ],
    related: ['encrypt-decrypt-text', 'password-generator', 'zip-files', 'password-protect-pdf', 'file-hash-checker'],
    updated: '2026-12-28',
  },
]
