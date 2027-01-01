/** ZIP and TAR archives, and files with a password. */
import { uniqueNames } from '@/lib/files/archive/names'
import { openArchive } from '@/lib/files/archive/open'
import { writeZip } from '@/lib/files/archive/zip-write'
import { EXTENSION, isLocked, lockFile, unlockFile } from '@/lib/files/crypt/format'
import { formatBytes } from '@/lib/utils'
import { InputError, plural, tool } from '../tool'

const BLOCKED = { encrypted: 'has a password', method: 'uses a compression that is not supported', link: 'is a link' } as const

const folderOf = (name: string): string => name.replace(/\.(zip|tar|tgz|gz|tar\.gz|jar|epub|docx|xlsx|pptx)$/i, '').replace(/\.tar$/i, '')

export const archiveTools = [
  tool({
    name: 'zip-files',
    group: 'archive',
    about: 'Pack files and folders into a ZIP file.',
    accepts: [],
    takes: 'all',
    options: { level: { type: 'choice', values: ['store', 'fast', 'normal', 'best'], default: 'normal', about: 'How much work goes into a small file.' } },
    async run(files, { level }, progress) {
      const names = uniqueNames(files.map((f) => f.name))
      const inputs = files.map((file, i) => ({ path: names[i], file, modified: file.lastModified }))
      const data = await writeZip(inputs, ({ store: 0, fast: 1, normal: 6, best: 9 } as const)[level], progress)
      const size = files.reduce((n, f) => n + f.size, 0)
      return { files: [{ name: 'files.zip', data }], summary: `Packed ${plural(files.length, 'file')}: ${formatBytes(size)} to ${formatBytes(data.size)}.` }
    },
  }),
  tool({
    name: 'unzip-files',
    group: 'archive',
    about: 'List or unpack ZIP, TAR, TGZ and GZ files.',
    accepts: ['zip', 'tar', 'tgz', 'gz', 'jar', 'epub', 'docx', 'xlsx', 'pptx'],
    takes: 'each',
    options: {
      list: { type: 'flag', about: 'Show what is inside and unpack nothing.' },
      only: { type: 'list', about: 'Unpack only paths that contain this text.' },
      large: { type: 'flag', about: 'Unpack also when the content is very large.' },
    },
    async run([file], { list, only, large }, progress) {
      const archive = await openArchive(file, file.name)
      const { entries, notices, totalSize } = archive.info
      if (list) return { text: { name: 'contents.txt', value: `${entries.map((e) => `${e.isDir ? '-' : e.size}\t${e.path}`).join('\n')}\n` }, summary: `${plural(entries.filter((e) => !e.isDir).length, 'file')}, ${formatBytes(totalSize)} when unpacked.` }
      const wanted = entries.filter((e) => !e.isDir && (only.length === 0 || only.some((text) => e.path.includes(text))))
      if (wanted.length === 0) throw new InputError(only.length ? `No path in ${file.name} contains ${only.join(' or ')}.` : `${file.name} has no files.`)
      if (notices.includes('large') && !large) throw new InputError(`${file.name} has ${formatBytes(totalSize)} of files. Add --large to unpack them.`)
      const free = wanted.filter((e) => e.blocked === null)
      const files = []
      for (const [i, entry] of free.entries()) {
        files.push({ name: `${folderOf(file.name)}/${entry.path}`, data: await archive.extract(entry.id) })
        progress((i + 1) / free.length, entry.path)
      }
      const notes = wanted.flatMap((e) => (e.blocked === null ? [] : [`Left out ${e.path}: it ${BLOCKED[e.blocked]}.`]))
      if (files.length === 0) throw new InputError(notes[0])
      if (notices.includes('truncated')) notes.push('The archive is cut off, so files can be missing.')
      return { files, summary: `Unpacked ${plural(files.length, 'file')}.`, notes }
    },
  }),
  tool({
    name: 'encrypt-file',
    group: 'archive',
    about: 'Lock any file with a password, or unlock a .locked file. Uses AES-256-GCM and Argon2id.',
    accepts: [],
    takes: 'each',
    options: { password: { type: 'text', required: true, env: 'ONTHISDEVICE_PASSWORD', example: 'password', about: 'The password. A lost password cannot be recovered.' } },
    async run([file], { password }, progress) {
      if (password === '') throw new InputError('The password is empty.')
      if (await isLocked(file)) {
        const { name, blob } = await unlockFile(file, password, progress)
        return { files: [{ name, data: blob }], summary: `Unlocked ${name}.` }
      }
      return { files: [{ name: `${file.name}${EXTENSION}`, data: await lockFile(file, file.name, password, progress) }], summary: `Locked ${file.name}. Run the same command on the .locked file to open it.` }
    },
  }),
]
