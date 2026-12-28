#!/usr/bin/env node
/**
 * Known-answer tests for the file tools (src/lib/files): one module per feature in
 * scripts/files-test/, each exports run(t).
 *
 *   node scripts/files-test.mjs [-v] [feature …]
 */
import fs from 'node:fs'
import './search-test/loader.mjs'

const verbose = process.argv.includes('-v')
const only = process.argv.slice(2).filter((a) => !a.startsWith('-'))
let passed = 0
let failed = 0

const check = (name, ok, detail = '') => {
  if (ok) {
    passed++
    if (verbose) console.log(`  ok   ${name}`)
  } else {
    failed++
    console.log(`  FAIL ${name}${detail ? `: ${detail}` : ''}`)
  }
}
const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? `${x}n` : x)))
const t = {
  check,
  eq: (name, got, want) => check(name, show(got) === show(want), `got ${show(got)}, want ${show(want)}`),
  near: (name, got, want, tolerance) => check(name, Math.abs(got - want) <= tolerance, `got ${got}, want ${want} ± ${tolerance}`),
  /** Passes when fn throws an error whose message matches. */
  async fails(name, fn, pattern) {
    try {
      await fn()
      check(name, false, 'no error')
    } catch (err) {
      check(name, pattern.test(err.message), `error was ${err.message}`)
    }
  },
}

const dir = new URL('./files-test/', import.meta.url)
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()) {
  const feature = file.slice(0, -4)
  if (only.length > 0 && !only.includes(feature)) continue
  const { run } = await import(new URL(file, dir))
  await run({ ...t, check: (name, ok, detail) => check(`${feature}: ${name}`, ok, detail), eq: (name, a, b) => t.eq(`${feature}: ${name}`, a, b), near: (name, a, b, c) => t.near(`${feature}: ${name}`, a, b, c), fails: (name, fn, p) => t.fails(`${feature}: ${name}`, fn, p) })
}

console.log(`files: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
