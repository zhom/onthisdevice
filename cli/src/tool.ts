/** What a tool is: its files, its options and the work. The command line and the MCP server read the same definition. */

export class InputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InputError'
  }
}

interface OptionBase {
  about: string
}

export interface TextOption extends OptionBase {
  type: 'text'
  default?: string
  required?: boolean
  /** Shown in place of the value in the help, such as "1-3,7". */
  example?: string
  /** Read from this environment variable when it is not given, so it stays out of the shell history. */
  env?: string
}
export interface NumberOption extends OptionBase {
  type: 'number'
  default?: number
  required?: boolean
  min?: number
  max?: number
  whole?: boolean
}
export interface FlagOption extends OptionBase {
  type: 'flag'
  default?: boolean
}
export interface ChoiceOption<V extends string = string> extends OptionBase {
  type: 'choice'
  values: readonly V[]
  default?: V
  required?: boolean
}
/** Several texts: the option is given more than once on the command line. */
export interface ListOption extends OptionBase {
  type: 'list'
}

export type Option = TextOption | NumberOption | FlagOption | ChoiceOption | ListOption
export type Options = Record<string, Option>

type Filled<O, V> = O extends { default: unknown } | { required: true } ? V : V | undefined
type ValueOf<O> = O extends FlagOption
  ? boolean
  : O extends ListOption
    ? string[]
    : O extends ChoiceOption<infer V>
      ? Filled<O, V>
      : O extends NumberOption
        ? Filled<O, number>
        : Filled<O, string>

export type Values<O extends Options> = { [K in keyof O]: ValueOf<O[K]> }

export interface OutputFile {
  /** A file name, or a relative path when a result has folders. */
  name: string
  data: Blob
}

export interface Result {
  files?: OutputFile[]
  /** A text result. It goes to the terminal, or into a file when the user names one. */
  text?: { name: string; value: string }
  /** What was done, in one line, such as "Merged 3 files into 12 pages." */
  summary: string
  /** Things that the user must know, such as skipped pages. */
  notes?: string[]
  /** Deletes temporary files, after the result is written. */
  cleanup?: () => void
}

/** The files behind the inputs, and other files that an option names. */
export interface Disk {
  /** The path of each input, or null when it came from standard input. */
  paths: readonly (string | null)[]
  open(path: string): Promise<File>
}

export type Progress = (fraction: number, note?: string) => void

export const GROUPS = ['pdf', 'image', 'document', 'data', 'privacy', 'archive', 'media', 'code'] as const
export type Group = (typeof GROUPS)[number]

export interface Definition<O extends Options> {
  /** The command, and the address of the page on onthisdevice.com. */
  name: string
  group: Group
  /** One sentence for the list, the help and the MCP description. */
  about: string
  /** Extensions without the dot. Empty accepts every file. */
  accepts: readonly string[]
  /** `each` runs the tool once for each file, `all` gives it all files at once. */
  takes: 'each' | 'all'
  min?: number
  /** 0 for a tool that makes a file from its options. */
  max?: number
  options: O
  run(files: File[], options: Values<O>, progress: Progress, disk: Disk): Promise<Result>
}

/** A tool in the list of all tools. `readOptions` has checked the values against `options`. */
export interface FileTool extends Omit<Definition<Options>, 'run'> {
  run(files: File[], options: Readonly<Record<string, unknown>>, progress: Progress, disk: Disk): Promise<Result>
}

/** Checks the types of one tool and hides them, so that all tools fit in one list. */
export const tool = <const O extends Options>(definition: Definition<O>): FileTool => definition as unknown as FileTool

export const pdfBlob = (bytes: Uint8Array): Blob => new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
export const textBlob = (text: string): Blob => new Blob([text], { type: 'text/plain;charset=utf-8' })
export const bytesOf = async (file: Blob): Promise<Uint8Array> => new Uint8Array(await file.arrayBuffer())
export const stem = (name: string): string => name.replace(/\.[^./\\]+$/, '')
export const extensionOf = (name: string): string => /\.([^./\\]+)$/.exec(name)?.[1].toLowerCase() ?? ''
export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

/** "2 MB", "500kb" or "300000" (bytes) to bytes. */
export function parseSize(text: string): number {
  const match = /^\s*(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?\s*$/i.exec(text)
  const units: Record<string, number> = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3 }
  const bytes = match ? Math.floor(Number(match[1]) * units[(match[2] ?? 'b').toLowerCase()]) : 0
  if (bytes < 1) throw new InputError(`"${text}" is not a size. Write it as 500kb or 2mb.`)
  return bytes
}

/** "90", "1:30" or "1:02:03.5" to seconds. */
export function parseSeconds(text: string): number {
  const match = /^(?:(?:(\d+):)?(\d{1,2}):)?(\d+(?:\.\d+)?)$/.exec(text.trim())
  if (!match) throw new InputError(`"${text}" is not a time. Write it as 90, 1:30 or 1:02:03.5.`)
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3])
}
