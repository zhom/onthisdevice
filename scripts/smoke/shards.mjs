#!/usr/bin/env node
/**
 * Runs the deep tool test (run.mjs) in several processes, for a computer with many cores, and
 * prints one result.
 *
 *   node scripts/smoke/shards.mjs [--dist dist] [--shards 5]
 *   node scripts/smoke/shards.mjs --texts             lists the texts that have no translation
 *   node scripts/smoke/shards.mjs --language de       only errors of the pages themselves, because
 *                                                     run.mjs finds buttons by their English names
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../..')
const args = process.argv.slice(2)
const flag = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback)
const dist = path.resolve(flag('dist', 'dist'))
const code = flag('language', '')
const texts = args.includes('--texts')
const shards = Number(flag('shards', 4))
const port = Number(flag('port', 46297))
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'otd-deep-'))

const server = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.mjs'), '--port', String(port), '--dir', dist], { cwd: ROOT, stdio: 'ignore' })
await new Promise((ok) => setTimeout(ok, 1500))
const slugs = JSON.parse(fs.readFileSync(path.join(dist, 'search-index.json'), 'utf8')).t.map((row) => row[0])
await Promise.all(
  Array.from({ length: shards }, (_, i) => {
    const only = slugs.filter((_, k) => k % shards === i).join(',')
    const own = ['--base', `http://127.0.0.1:${port}${code ? `/${code}` : ''}`, '--index', path.join(dist, 'search-index.json'), '--only', only, '--report', `${out}/${i}.json`, ...(code ? ['--timeout', '8000', '--media-timeout', '8000'] : []), ...(texts ? ['--unsaid', `${out}/unsaid-${i}.json`] : [])]
    return new Promise((ok) => spawn(process.execPath, [path.join(ROOT, 'scripts/smoke/run.mjs'), ...own], { cwd: ROOT, stdio: 'ignore' }).on('exit', ok))
  }),
)
server.kill()

const read = (name) => Array.from({ length: shards }, (_, i) => (fs.existsSync(`${out}/${name}${i}.json`) ? JSON.parse(fs.readFileSync(`${out}/${name}${i}.json`, 'utf8')) : null))
const rows = read('').flatMap((r) => r ?? [])
if (texts) {
  const unsaid = {}
  for (const part of read('unsaid-')) for (const [text, tools] of Object.entries(part ?? {})) unsaid[text] = [...(unsaid[text] ?? []), ...tools]
  const list = Object.entries(unsaid).sort((a, b) => b[1].length - a[1].length)
  console.log(`${rows.length} of ${slugs.length} tools, ${list.length} texts without a translation`)
  for (const [text, tools] of list) console.log(`${tools.length}\t${tools[0]}\t${JSON.stringify(text)}`)
} else {
  const problems = (r) => (code ? r.problems.filter((p) => /pageerror|console|csp|hydrat|http \d/i.test(p)) : r.problems)
  const bad = rows.filter((r) => problems(r).length)
  console.log(`${rows.length} of ${slugs.length} tools, ${bad.length} with problems${code ? '' : `, ${rows.filter((r) => r.status === 'no-output').length} without output`}`)
  for (const r of bad) console.log(`${r.slug}: ${problems(r)[0].slice(0, 220)}`)
  if (bad.length || rows.length < slugs.length) process.exitCode = 1
}
fs.rmSync(out, { recursive: true })
