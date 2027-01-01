/** Runs one tool on files: checks the input, does the work and writes the results. */
import path from 'node:path'
import { openOne, openSources, writeResults, type Access, type Source, type Target, type Written } from './files'
import { readOptions } from './options'
import { InputError, plural, textBlob, type Disk, type FileTool, type Progress, type Result } from './tool'

export interface Job {
  tool: FileTool
  files: readonly string[]
  options: Readonly<Record<string, unknown>>
  target: Target
  access: Access
  progress?: Progress
}

export interface Done {
  /** The input of this result, for a tool that takes one file at a time. */
  input: string | null
  summary: string
  notes: string[]
  /** A text result that went into no file. */
  text?: string
  files: Written[]
}

async function finish(work: (disk: Disk) => Promise<Result>, job: Job, sources: readonly Source[], input: string | null): Promise<Done> {
  const result = await work({ paths: sources.map((s) => s.path), open: (name) => openOne(name, job.access) })
  try {
    return await write(result, job, sources, input)
  } finally {
    result.cleanup?.()
  }
}

async function write(result: Result, job: Job, sources: readonly Source[], input: string | null): Promise<Done> {
  const files = [...(result.files ?? [])]
  const intoFile = result.text !== undefined && job.target.output !== undefined
  if (result.text && intoFile) files.push({ name: result.text.name, data: textBlob(result.text.value) })
  return {
    input,
    summary: result.summary,
    notes: result.notes ?? [],
    ...(result.text && !intoFile ? { text: result.text.value } : {}),
    files: files.length > 0 ? await writeResults(files, job.target, sources, job.access) : [],
  }
}

export async function runTool(job: Job): Promise<Done[]> {
  const { tool, progress = () => {} } = job
  const options = readOptions(tool.options, job.options)
  const sources = await openSources(tool, job.files, job.access)
  const min = tool.min ?? 1
  if (sources.length < min) throw new InputError(`${tool.name} needs ${min === 1 ? 'a file' : `at least ${min} files`}.`)
  if (tool.max !== undefined && sources.length > tool.max) throw new InputError(`${tool.name} takes at most ${plural(tool.max, 'file')}, and you gave ${sources.length}.`)

  if (tool.takes === 'all') {
    return [await finish((disk) => tool.run(sources.map((s) => s.file), options, progress, disk), job, sources, null)]
  }
  if (sources.length > 1 && job.target.output !== undefined && path.extname(job.target.output) !== '') {
    throw new InputError(`You gave ${sources.length} files, so the output must be a folder.`)
  }
  // With several inputs, a named output is a folder, also before it exists.
  const target = sources.length > 1 && job.target.output !== undefined ? { ...job.target, output: path.join(job.target.output, path.sep) } : job.target
  const done: Done[] = []
  for (const [i, source] of sources.entries()) {
    const share: Progress = (fraction, note) => progress((i + fraction) / sources.length, note)
    done.push(await finish((disk) => tool.run([source.file], options, share, disk), { ...job, target }, [source], source.path))
  }
  return done
}
