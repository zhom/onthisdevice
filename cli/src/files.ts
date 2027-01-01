/** Reads input files and writes results. Nothing here replaces a file unless the user allows it. */
import fs from 'node:fs'
import path from 'node:path'
import { buffer } from 'node:stream/consumers'
import { pipeline } from 'node:stream/promises'
import { InputError, extensionOf, stem, type FileTool, type OutputFile } from './tool'

const MIME: Record<string, string> = {
  avif: 'image/avif', bmp: 'image/bmp', csv: 'text/csv', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif', html: 'text/html', ico: 'image/x-icon',
  jfif: 'image/jpeg', jpeg: 'image/jpeg', jpg: 'image/jpeg', json: 'application/json', md: 'text/markdown', pdf: 'application/pdf', png: 'image/png',
  svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff', tsv: 'text/tab-separated-values', txt: 'text/plain', webp: 'image/webp', zip: 'application/zip',
}

/** What a caller may use. An MCP client can be kept inside folders that the user names; no folders means no limit. */
export class Access {
  /** Standard input and output are free for files. They are not when they carry the MCP messages. */
  readonly pipes: boolean
  private readonly folders: string[]
  constructor(folders: readonly string[] = [], pipes = false) {
    this.pipes = pipes
    this.folders = folders.map((folder) => {
      const full = path.resolve(folder)
      if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) throw new InputError(`The folder ${folder} does not exist.`)
      return fs.realpathSync(full)
    })
  }

  check(file: string): string {
    const full = path.resolve(file)
    if (this.folders.length === 0) return full
    // A link can point out of the folder, so the nearest part that exists is resolved first.
    let known = full
    while (!fs.existsSync(known)) known = path.dirname(known)
    const real = path.join(fs.realpathSync(known), path.relative(known, full))
    if (!this.folders.some((folder) => real === folder || real.startsWith(folder.endsWith(path.sep) ? folder : folder + path.sep))) {
      throw new InputError(`${file} is outside the allowed folders: ${this.folders.join(', ')}.`)
    }
    return full
  }
}

export interface Source {
  file: File
  /** The full path, or null for standard input. */
  path: string | null
}

async function openFile(full: string, name: string): Promise<Source> {
  const { mtimeMs } = fs.statSync(full)
  const blob = await fs.openAsBlob(full)
  return { path: full, file: new File([blob], name, { type: MIME[extensionOf(full)] ?? '', lastModified: mtimeMs }) }
}

/** A file that an option names. */
export async function openOne(name: string, access: Access): Promise<File> {
  const full = access.check(name)
  if (!fs.statSync(full, { throwIfNoEntry: false })?.isFile()) throw new InputError(`There is no file ${name}.`)
  return (await openFile(full, path.basename(full))).file
}

async function openFolder(folder: string): Promise<Source[]> {
  const entries = fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name !== '.DS_Store')
  const root = path.dirname(folder)
  return Promise.all(entries.map((e) => openFile(path.join(e.parentPath, e.name), path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))))
}

/** Windows shells hand over "*.pdf" as it is. */
async function expand(argument: string): Promise<string[]> {
  if (!/[*?]/.test(argument) || fs.existsSync(argument)) return [argument]
  const found: string[] = []
  for await (const file of fs.promises.glob(argument)) found.push(file)
  if (found.length === 0) throw new InputError(`No file matches ${argument}.`)
  return found.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

export async function openSources(tool: FileTool, names: readonly string[], access: Access): Promise<Source[]> {
  const sources: Source[] = []
  for (const name of (await Promise.all(names.map(expand))).flat()) {
    if (name === '-' && access.pipes) {
      sources.push({ path: null, file: new File([new Uint8Array(await buffer(process.stdin))], `stdin.${tool.accepts[0] ?? 'txt'}`) })
      continue
    }
    const full = access.check(name)
    const info = fs.statSync(full, { throwIfNoEntry: false })
    if (!info) throw new InputError(`There is no file ${name}.`)
    if (info.isDirectory()) {
      if (tool.name !== 'zip-files') throw new InputError(`${name} is a folder. Name the files in it.`)
      sources.push(...(await openFolder(full)))
      continue
    }
    const extension = extensionOf(full)
    if (tool.accepts.length > 0 && !tool.accepts.includes(extension)) {
      throw new InputError(`${tool.name} does not take ${extension ? `.${extension} files` : 'a file without an extension'} (${name}). It takes ${tool.accepts.map((e) => `.${e}`).join(', ')}.`)
    }
    sources.push(await openFile(full, path.basename(full)))
  }
  return sources
}

export interface Target {
  /** A file, a folder, or nothing for the folder of the first input. */
  output?: string
  overwrite: boolean
}

export interface Written {
  path: string
  bytes: number
}

const isFolder = (name: string): boolean => /[/\\]$/.test(name) || (fs.statSync(name, { throwIfNoEntry: false })?.isDirectory() ?? false)

/** The path of each result. An output without an extension is a folder, unless the result has no extension either. */
function place(files: readonly OutputFile[], target: Target, home: string): string[] {
  if (target.output === undefined) return files.map((f) => path.join(home, f.name))
  const named = !isFolder(target.output) && (extensionOf(target.output) !== '' || extensionOf(files[0].name) === '')
  if (files.length === 1 && named) return [target.output]
  if (!isFolder(target.output) && extensionOf(target.output) !== '') {
    throw new InputError(`This gives ${files.length} files, so the output must be a folder: ${stem(target.output)}/`)
  }
  return files.map((f) => path.join(target.output as string, f.name))
}

export async function writeResults(files: readonly OutputFile[], target: Target, sources: readonly Source[], access: Access): Promise<Written[]> {
  if (target.output === '-' && access.pipes) {
    if (files.length !== 1) throw new InputError(`This gives ${files.length} files, and standard output takes one.`)
    await pipeline(files[0].data.stream(), process.stdout, { end: false })
    return []
  }
  const first = sources.find((s) => s.path !== null)?.path
  const places = place(files, target, first ? path.dirname(first) : process.cwd()).map((p) => access.check(p))
  const taken = target.overwrite ? [] : places.filter((p) => fs.existsSync(p))
  if (taken.length > 0) throw new InputError(`${taken[0]} already exists. Choose another output, or allow it to be replaced (--force on the command line, overwrite in MCP).`)
  const written: Written[] = []
  for (const [i, file] of files.entries()) {
    fs.mkdirSync(path.dirname(places[i]), { recursive: true })
    // The input can be the file that is replaced, so the result is complete before the name changes.
    const partial = path.join(path.dirname(places[i]), `.${path.basename(places[i])}.${process.pid}.part`)
    try {
      await fs.promises.writeFile(partial, file.data.stream())
      fs.renameSync(partial, places[i])
    } catch (error) {
      fs.rmSync(partial, { force: true })
      throw error
    }
    written.push({ path: places[i], bytes: file.data.size })
  }
  return written
}
