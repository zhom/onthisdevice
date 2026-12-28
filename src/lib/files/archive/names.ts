/** File names inside archives. An archive may hold names such as "../../.ssh/config" or "C:\x". */

export interface CleanName {
  /** Relative path with "/" between folders and no way out of the target folder. */
  path: string
  /** True when the stored name tried to leave the folder or had characters a disk cannot take. */
  changed: boolean
}

const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i

export function cleanName(raw: string): CleanName {
  const slashed = raw.replace(/\\/g, '/')
  const isDir = slashed.endsWith('/')
  let changed = /^\//.test(slashed) || /^[a-z]:/i.test(slashed)
  const parts: string[] = []
  for (const part of slashed.replace(/^[a-z]:/i, '').split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      changed = true
      continue
    }
    // Control characters, characters Windows refuses, and marks that reverse the text direction.
    let safe = part.replace(/[\u0000-\u001f\u007f<>:"|?*\u202a-\u202e\u2066-\u2069]/g, '_').replace(/[. ]+$/, (m) => '_'.repeat(m.length))
    if (RESERVED.test(safe)) safe = `_${safe}`
    if (safe !== part) changed = true
    parts.push(safe)
  }
  if (parts.length === 0) return { path: isDir ? '' : 'unnamed', changed: true }
  return { path: parts.join('/') + (isDir ? '/' : ''), changed }
}

/** Adds " (2)", " (3)" to names that are already taken. Letter case does not count as a difference. */
export function uniqueNames(paths: readonly string[]): string[] {
  const taken = new Set<string>()
  return paths.map((path) => {
    let name = path
    const slash = path.lastIndexOf('/')
    const dot = path.lastIndexOf('.')
    const at = dot > slash + 1 ? dot : path.length
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${path.slice(0, at)} (${n})${path.slice(at)}`
    taken.add(name.toLowerCase())
    return name
  })
}

/** Helper files that macOS puts into archives. They hold icons and tags, not content. */
export const isMacExtra = (path: string): boolean => /(^|\/)(__MACOSX\/|\._|\.DS_Store$)/.test(path)
