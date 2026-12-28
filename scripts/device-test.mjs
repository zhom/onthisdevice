#!/usr/bin/env node
/**
 * Tests for the device tests, clocks, sound tools, makers and color tools
 * (src/lib/tools/extra-device.ts): registry texts and known-answer cases for the engines.
 *
 *   node scripts/device-test.mjs [-v]
 */
import './search-test/loader.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const verbose = process.argv.includes('-v')
let passed = 0
let failed = 0
async function test(name, fn) {
  try {
    await fn()
    passed++
    if (verbose) console.log(`  ok   ${name}`)
  } catch (e) {
    failed++
    console.log(`  FAIL ${name}\n       ${String(e?.message ?? e).split('\n').join('\n       ')}`)
  }
}
const near = (a, b, tol = 1e-6, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} is not within ${tol} of ${b}`)
const T = '../src/components/tools'

/* ── registry ───────────────────────────────────────────────── */
const { tools } = await import('../src/lib/tools/extra-device.ts')
for (const t of tools) {
  await test(`registry ${t.slug}`, () => {
    assert.ok(t.description.length >= 110 && t.description.length <= 155, `description has ${t.description.length} characters`)
    assert.ok(t.keywords.length >= 8, `${t.keywords.length} keywords`)
    assert.ok(t.faqs.length >= 3 && t.faqs.length <= 5, `${t.faqs.length} questions`)
    const page = readFileSync(new URL(`../src/pages/${t.slug}.astro`, import.meta.url), 'utf8')
    assert.ok(page.includes(`slug="${t.slug}"`), 'page has another slug')
    const words = page.split('slot="explainer">')[1].replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
    assert.ok(words >= 80 && words <= 260, `explainer has ${words} words`)
    assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(t) + page), 'dash as connector')
  })
}

/* ── device tests ───────────────────────────────────────────── */
{
  const { keyboardBlocks, guessLayout, isChatter, keepsDefault } = await import(`${T}/device/keyboard.ts`)
  await test('keyboard: rows fill 15 units and codes are unique', () => {
    for (const layout of ['ansi', 'iso', 'mac', 'mac-iso']) {
      const blocks = keyboardBlocks(layout, true)
      const codes = blocks.flatMap((b) => b.keys.map((k) => k.code))
      assert.equal(new Set(codes).size, codes.length, layout)
      for (const b of blocks)
        for (const [i, k] of b.keys.entries()) {
          assert.ok(k.x >= 0 && k.x + k.w <= b.w + 1e-9 && k.y + k.h <= b.h + 1e-9, `${layout} ${k.code} is outside`)
          for (const o of b.keys.slice(i + 1)) {
            // The upper left part of the ISO Enter key is cut out.
            const enter = k.notch ? { ...k, x: k.x + 0.25, w: 1.25 } : k
            const other = o.notch ? { ...o, x: o.x + 0.25, w: 1.25 } : o
            const over = enter.x < other.x + other.w - 1e-9 && other.x < enter.x + enter.w - 1e-9 && enter.y < other.y + other.h - 1e-9 && other.y < enter.y + enter.h - 1e-9
            assert.ok(!over, `${layout}: ${k.code} covers ${o.code}`)
          }
        }
      for (const y of [0, 1.25, 4.25, 5.25]) near(Math.max(...blocks[0].keys.filter((k) => k.y === y).map((k) => k.x + k.w)), layout.startsWith('mac') && y === 0 ? 13.5 : 15, 1e-9, `${layout} row ${y}`)
    }
  })
  await test('keyboard: layout guess, chatter, shortcuts', () => {
    assert.equal(guessLayout('MacIntel', 'en-US'), 'mac')
    assert.equal(guessLayout('Win32', 'de-DE'), 'iso')
    assert.equal(guessLayout('Linux x86_64', 'en-US'), 'ansi')
    assert.ok(isChatter(100, 120))
    assert.ok(!isChatter(100, 180))
    assert.ok(!isChatter(undefined, 180))
    assert.ok(keepsDefault({ key: 'r', ctrlKey: true, metaKey: false }))
    assert.ok(!keepsDefault({ key: 's', ctrlKey: true, metaKey: false }))
  })
  const m = await import(`${T}/device/measure.ts`)
  await test('refresh rate: 144 Hz with jitter and two missed frames', () => {
    const s = [0]
    for (let i = 1; i < 288; i++) s.push(s[i - 1] + 1000 / 144 + (i % 2 ? 0.1 : -0.1) + (i === 50 || i === 90 ? 1000 / 144 : 0))
    const r = m.readRefresh(s)
    near(r.hz, 144, 0.3)
    assert.equal(r.nominal, 144)
    assert.equal(r.missed, 2)
    assert.equal(m.readRefresh([1, 2, 3]), null)
  })
  await test('refresh rate: 87 Hz has no standard name', () => {
    assert.equal(m.readRefresh(Array.from({ length: 100 }, (_, i) => (i * 1000) / 87)).nominal, null)
  })
  await test('polling rate and click speed', () => {
    near(m.eventRate(Array.from({ length: 600 }, (_, i) => i), 599), 1000, 1)
    assert.equal(m.eventRate([1, 2, 3], 2000), 0)
    assert.equal(m.nearestPolling(960), 1000)
    assert.equal(m.nearestPolling(60), null)
    const c = m.clickSpeed([0, 100, 200, 1500, 5001], 5)
    near(c.cps, 0.8)
    assert.deepEqual(c.perSecond, [3, 1, 0, 0, 0])
    assert.equal(c.best, 3)
  })
  await test('stick circle error', () => {
    near(m.circularity(new Array(36).fill(1.1)), 0.1)
    assert.equal(m.circularity(new Array(36).fill(0)), null)
  })
  const ty = await import(`${T}/device/typing.ts`)
  await test('typing: score, text length, own text', () => {
    const s = ty.score(300, 310, 10, 60000)
    near(s.wpm, 60)
    near(s.accuracy, 300 / 310)
    assert.equal(ty.countCorrect('hello', 'hxllo'), 4)
    for (const src of ['words', 'passages']) assert.ok(ty.makeText(src, 120, (n) => Math.floor(Math.random() * n)).length >= 2160)
    assert.equal(ty.cleanText('\u201Cit\u2019s\u201D\n a \u2014 b'), '"it\'s" a - b')
  })
  const sc = await import(`${T}/device/screen.ts`)
  await test('screen names and shapes', () => {
    assert.equal(sc.aspect(1920, 1080), '16:9')
    assert.equal(sc.aspect(1080, 1920), '9:16')
    assert.equal(sc.aspect(2560, 1600), '16:10')
    assert.equal(sc.aspect(3440, 1440), '21:9')
    assert.equal(sc.aspect(1000, 370), '2.70:1')
    assert.equal(sc.sizeName(1440, 2560), 'QHD (2K)')
  })
}

/* ── more engines ───────────────────────────────────────────── */

console.log(`device tools: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
