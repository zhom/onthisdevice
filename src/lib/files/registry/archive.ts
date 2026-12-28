import type { Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'

export const tools: Tool[] = [
  {
    slug: 'unzip-files',
    title: 'Unzip Files',
    h1: 'Unzip files online',
    description: 'Open ZIP, TAR, TAR.GZ and GZ files in the browser. See the list, preview text and images, and extract one file or all of them.',
    keywords: ['unzip online', 'zip extractor', 'open zip file', 'extract zip files', 'tar gz extractor', 'untar online', 'open tar.gz file', 'gz file opener', 'zip viewer', 'view contents of zip file'],
    category: 'data',
    icon: 'PackageOpen',
    popular: true,
    accepts: ['zip', 'tar', 'gz', 'tgz', 'jar', 'apk', 'epub', 'cbz'],
    faqs: [
      { q: 'Can I take one file out of a large ZIP?', a: 'Yes. The page reads the list first and unpacks only the file you pick, so the rest of the archive stays packed.' },
      { q: 'Does it open password-protected ZIP files?', a: 'No. It lists the names and marks the locked files. Use 7-Zip, Keka or The Unarchiver to open them with the password.' },
      { q: 'Can I open RAR or 7z files?', a: 'No. The page opens ZIP, TAR, TAR.GZ and GZ. It recognizes RAR and 7z files and tells you which program can open them.' },
      { q: 'What happens to a ZIP bomb?', a: 'The page refuses archives whose entries share the same data, stops an entry that grows past its declared size, and warns you when the total is far larger than the file.' },
      { q: 'Why do my files arrive without folders?', a: 'Safari and Firefox do not let a page write into a folder, so each file is a normal download. Chrome and Edge can save the full folder structure.' },
    ],
    related: ['zip-files', 'file-hash-checker', 'docx-to-text', 'json-viewer', 'extract-images-from-pdf'],
    updated: UPDATED,
  },
  {
    slug: 'zip-files',
    title: 'ZIP Files',
    h1: 'Make a ZIP file online',
    description: 'Pack files and whole folders into one ZIP file in the browser. Set the name and the compression, and keep the folder structure.',
    keywords: ['create zip file', 'zip files online', 'compress files to zip', 'make a zip folder', 'zip a folder', 'file compressor', 'files to zip converter', 'zip maker', 'combine files into zip'],
    category: 'data',
    icon: 'FileArchive',
    faqs: [
      { q: 'Can I zip a whole folder?', a: 'Yes. Drop the folder on the page or press Add a folder. Subfolders keep their place in the ZIP.' },
      { q: 'Is there a size limit?', a: 'The page has none. It reads the files in small pieces, and the browser needs free disk space for the finished ZIP.' },
      { q: 'Why is my ZIP as large as the photos in it?', a: 'JPG, MP4 and similar files are already compressed, so ZIP cannot make them smaller. Reduce the photos or videos first.' },
      { q: 'Can I set a password?', a: 'Not on a ZIP. The Encrypt File tool on this site locks any file, also a ZIP, with a password.' },
    ],
    related: ['unzip-files', 'compress-image', 'compress-pdf', 'compress-video', 'file-hash-checker'],
    updated: UPDATED,
  },
]
