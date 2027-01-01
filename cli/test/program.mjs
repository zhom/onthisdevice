/** Starts the built program for a test. */
import { execFile, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const PROGRAM = fileURLToPath(new URL('../dist/onthisdevice.js', import.meta.url))
const GUARD = new URL('./no-network.mjs', import.meta.url).href

export const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'onthisdevice-test-'))
process.on('exit', () => fs.rmSync(folder, { recursive: true, force: true }))

export const at = (...names) => path.join(folder, ...names)
export const write = (name, content) => {
  fs.mkdirSync(path.dirname(at(name)), { recursive: true })
  fs.writeFileSync(at(name), content)
  return at(name)
}
export const read = (name) => fs.readFileSync(at(name))

/** The exit code and both outputs. */
export function run(...args) {
  return new Promise((resolve) => {
    execFile(process.execPath, ['--import', GUARD, PROGRAM, ...args], { cwd: folder, maxBuffer: 1 << 28, env: { ...process.env, ONTHISDEVICE_PASSWORD: '' } }, (error, out, err) => resolve({ code: error ? error.code : 0, out, err }))
  })
}

/** Runs the program and fails on an error. Gives the standard output. */
export async function ok(...args) {
  const { code, out, err } = await run(...args)
  if (code !== 0) throw new Error(`onthisdevice ${args.join(' ')} ended with ${code}: ${err}`)
  return out
}

/** An MCP client on the standard input and output of the program. The server ends with the test `t`, also when the test fails. */
export async function connect(t, ...args) {
  const child = spawn(process.execPath, ['--import', GUARD, PROGRAM, 'mcp', ...args], { cwd: folder, stdio: ['pipe', 'pipe', 'inherit'] })
  t.after(() => child.stdin.end())
  const waiting = new Map()
  let rest = ''
  let id = 0
  child.stdout.on('data', (data) => {
    const lines = (rest + data).split('\n')
    rest = lines.pop()
    for (const line of lines) {
      const message = JSON.parse(line)
      waiting.get(message.id)?.(message)
    }
  })
  const send = (message) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
  const request = (method, params) =>
    new Promise((resolve) => {
      waiting.set(++id, resolve)
      send({ id, method, params })
    })
  const hello = await request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
  send({ method: 'notifications/initialized' })
  return {
    server: hello.result,
    request,
    async call(name, args) {
      const { result, error } = await request('tools/call', { name, arguments: args })
      return error ? { isError: true, text: error.message } : { isError: result.isError === true, text: result.content[0].text }
    },
  }
}
