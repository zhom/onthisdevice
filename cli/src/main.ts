#!/usr/bin/env node
/** The command line. Paths and texts go to standard output, everything else to standard error. */
import fs from 'node:fs'
import { parseArgs, type ParseArgsConfig } from 'node:util'
import { formatBytes } from '@/lib/utils'
import { installBrowser } from './browser/globals'
import { TOOLS, findTool, searchTools } from './catalog'
import { Access } from './files'
import { SITE, listText, mainHelp, toolHelp } from './help'
import { runTool, type Done } from './run'
import { GROUPS, InputError, type FileTool, type Group, type Progress } from './tool'

declare const __VERSION__: string

const say = (text: string): void => void process.stderr.write(`${text}\n`)

/** The addresses of all tools on the site, written by the build. */
const sitePages = (): ReadonlySet<string> => new Set(JSON.parse(fs.readFileSync(new URL('./site-tools.json', import.meta.url), 'utf8')) as string[])

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

function unknownTool(name: string, pages: ReadonlySet<string>): InputError {
  if (pages.has(name)) return new InputError(`${name} runs in the browser only: ${SITE}/${name}`)
  const words = searchTools(name.split('-').filter((w) => w.length > 2 && w !== 'pdf'))
  const near = [...TOOLS].map((t) => ({ t, d: distance(name, t.name) })).sort((a, b) => a.d - b.d).filter(({ d }) => d <= 4).map(({ t }) => t)
  const ideas = [...new Set([...near, ...words])].slice(0, 4).map((t) => t.name)
  return new InputError(`There is no tool ${name}.${ideas.length ? ` Did you mean ${ideas.join(', ')}?` : ''} "onthisdevice list" shows all tools.`)
}

function toolArguments(tool: FileTool): NonNullable<ParseArgsConfig['options']> {
  const own = Object.entries(tool.options).map(([name, option]) => [name, option.type === 'flag' ? { type: 'boolean' as const } : { type: 'string' as const, multiple: option.type === 'list' }] as const)
  return {
    ...Object.fromEntries(own),
    output: { type: 'string', short: 'o' },
    force: { type: 'boolean', short: 'f' },
    json: { type: 'boolean' },
    quiet: { type: 'boolean', short: 'q' },
    help: { type: 'boolean', short: 'h' },
  }
}

/** The parser takes "-1.5" for an option, so a negative number is joined to the option before it. */
function joinNegatives(args: readonly string[]): string[] {
  const out: string[] = []
  for (const arg of args) {
    const before = out.at(-1)
    if (/^-[\d.]/.test(arg) && before?.startsWith('--') && !before.includes('=')) out[out.length - 1] = `${before}=${arg}`
    else out.push(arg)
  }
  return out
}

function progressLine(): { progress: Progress; clear: () => void } {
  if (!process.stderr.isTTY) return { progress: () => {}, clear: () => {} }
  let last = 0
  return {
    progress(fraction, note) {
      const now = Date.now()
      if (now - last < 100) return
      last = now
      process.stderr.write(`\r\x1b[K${Math.round(Math.min(1, fraction) * 100)}%${note ? ` ${note}` : ''}`)
    },
    clear: () => void process.stderr.write('\r\x1b[K'),
  }
}

function print(done: readonly Done[], quiet: boolean): void {
  for (const d of done) {
    if (!quiet) {
      say(d.summary)
      for (const note of d.notes) say(note)
    }
    if (d.text !== undefined) process.stdout.write(d.text.endsWith('\n') ? d.text : `${d.text}\n`)
    for (const f of d.files) process.stdout.write(process.stdout.isTTY && !quiet ? `${f.path} (${formatBytes(f.bytes)})\n` : `${f.path}\n`)
  }
}

async function runCommand(name: string, rest: string[]): Promise<void> {
  const match = findTool(name)
  if (!match) throw unknownTool(name, sitePages())
  const { tool, preset } = match
  const { values, positionals } = parseArgs({ args: joinNegatives(rest), options: toolArguments(tool), allowPositionals: true })
  if (values.help) return void process.stdout.write(toolHelp(tool))
  const { output, force, json, quiet, help: _, ...options } = values
  const { progress, clear } = progressLine()
  let done: Done[]
  try {
    done = await runTool({
      tool,
      files: positionals,
      options: { ...preset, ...options },
      target: { output: output as string | undefined, overwrite: force === true },
      access: new Access([], true),
      progress: json || quiet ? undefined : progress,
    })
  } finally {
    clear()
  }
  if (json && output !== '-') process.stdout.write(`${JSON.stringify(done.length === 1 ? done[0] : done, null, 2)}\n`)
  else print(done, quiet === true)
}

async function mcpCommand(rest: string[]): Promise<void> {
  const { values } = parseArgs({ args: rest, options: { allow: { type: 'string', multiple: true }, only: { type: 'string', multiple: true }, help: { type: 'boolean', short: 'h' } } })
  if (values.help) {
    process.stdout.write(`Usage: onthisdevice mcp [--allow <folder>] [--only <group,...>]

  --allow <folder>   Read and write in this folder only. You can give it more than once
  --only <groups>    Offer these groups of tools only: ${GROUPS.join(', ')}
`)
    return
  }
  const groups = (values.only ?? []).flatMap((g) => g.split(',')).map((g) => g.trim())
  const wrong = groups.find((g) => !(GROUPS as readonly string[]).includes(g))
  if (wrong !== undefined) throw new InputError(`There is no group ${wrong}. The groups are ${GROUPS.join(', ')}.`)
  const { serveMcp } = await import('./mcp')
  serveMcp(__VERSION__, new Access(values.allow), new Set(groups as Group[]))
}

function listCommand(rest: string[]): void {
  const { values, positionals } = parseArgs({ args: rest, options: { json: { type: 'boolean' } }, allowPositionals: true })
  const found = searchTools(positionals)
  if (values.json) process.stdout.write(`${JSON.stringify(found.map((t) => ({ name: t.name, group: t.group, about: t.about, accepts: t.accepts, options: t.options })), null, 2)}\n`)
  else if (found.length === 0) throw new InputError(`No tool has the words "${positionals.join(' ')}". Search all tools of the site: ${SITE}/all-tools`)
  else process.stdout.write(`${listText(found)}\n`)
}

async function main([command, ...rest]: string[]): Promise<void> {
  switch (command) {
    case undefined:
    case '-h':
    case '--help':
      return void process.stdout.write(mainHelp(__VERSION__))
    case '-v':
    case '--version':
      return void process.stdout.write(`${__VERSION__}\n`)
    case 'help':
      return rest.length ? runCommand(rest[0], ['--help']) : void process.stdout.write(mainHelp(__VERSION__))
    case 'list':
      return listCommand(rest)
    case 'mcp':
      return mcpCommand(rest)
    default:
      return runCommand(command, rest)
  }
}

// A reader such as `head` can close the pipe early.
process.stdout.on('error', (error: NodeJS.ErrnoException) => process.exit(error.code === 'EPIPE' ? 0 : 1))
installBrowser()

try {
  await main(process.argv.slice(2))
} catch (error) {
  const usage = error instanceof InputError || (error instanceof TypeError && 'code' in error && String(error.code).startsWith('ERR_PARSE_ARGS'))
  say(`Error: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = usage ? 2 : 1
}
