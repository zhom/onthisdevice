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

/* ── clocks ─────────────────────────────────────────────────── */
{
  const t = await import(`${T}/clock/time.ts`)
  await test('clock texts', () => {
    assert.equal(t.countdownText(299_001), '5:00')
    assert.equal(t.countdownText(1), '0:01')
    assert.equal(t.countdownText(0), '0:00')
    assert.equal(t.countdownText(3_723_000), '1:02:03')
    assert.equal(t.stopwatchText(7_359), '00:07.35')
    assert.equal(t.stopwatchText(3_723_450), '1:02:03.45')
  })
  await test('read a length', () => {
    for (const [text, ms] of [['5', 300_000], ['1:30', 90_000], ['1:15:00', 4_500_000], ['90s', 90_000], ['1h 20m', 4_800_000], ['1h20m5s', 4_805_000], ['2.5 min', 150_000], ['2,5', 150_000], ['0.5 hours', 1_800_000]]) assert.equal(t.parseLength(text), ms, text)
    for (const bad of ['', 'x', '0', '1:75', '5 apples', '101h', '1h 20', '-5']) assert.equal(t.parseLength(bad), null, bad)
  })
  await test('countdown: start, pause, extend, reset', () => {
    let c = { id: 1, label: '', total: 60_000, left: 60_000, endAt: null }
    c = t.startTimer(c, 1000)
    assert.equal(c.endAt, 61_000)
    assert.equal(t.leftOf(c, 31_000), 30_000)
    c = t.pauseTimer(c, 31_000)
    assert.equal(t.leftOf(c, 99_000), 30_000)
    c = t.extendTimer(c, 60_000, 0)
    assert.deepEqual([c.left, c.total, c.endAt], [90_000, 90_000, null])
    c = t.extendTimer({ ...c, left: 0 }, 60_000, 5000)
    assert.equal(c.endAt, 65_000)
    assert.equal(t.resetTimer(c).left, 90_000)
  })
  await test('chain: a tab that slept through three phases stays on the clock', () => {
    const plan = t.intervalPlan({ prepare: 10, work: 20, rest: 10, rounds: 8, sets: 1, setRest: 0, cooldown: 0 })
    assert.equal(plan.length, 16)
    assert.equal(t.planLength(plan), 240_000)
    const s = t.advance({ index: 0, endAt: 10_000, left: 10_000 }, plan, 45_500, true)
    assert.equal(s.index, 3)
    assert.equal(s.endAt, 60_000)
    assert.equal(t.planElapsed(s, plan, 45_500), 45_500)
    assert.deepEqual(t.advance({ index: 0, endAt: 10_000, left: 0 }, plan, 45_500, false), { index: 1, endAt: null, left: 20_000 })
    assert.equal(t.advance({ index: 15, endAt: 100, left: 0 }, plan, 200, true).index, 16)
    assert.deepEqual(t.boundaries(s, plan, 90_000, true).map((b) => b.at), [60_000, 70_000, 90_000])
    assert.equal(t.boundaries(s, plan, 90_000, false).length, 1)
  })
  await test('pomodoro and sets', () => {
    const p = t.pomodoroPlan({ focus: 25, short: 5, long: 15, rounds: 4 })
    assert.equal(t.planLength(p), 130 * 60_000)
    assert.equal(p.at(-1).kind, 'long')
    const w = t.intervalPlan({ prepare: 0, work: 45, rest: 15, rounds: 6, sets: 3, setRest: 90, cooldown: 60 })
    assert.equal(w.filter((x) => x.kind === 'work').length, 18)
    assert.equal(w.filter((x) => x.kind === 'long').length, 2)
  })
  await test('next alarm', () => {
    const fri = new Date(2026, 6, 3, 8, 0)
    assert.equal(+t.nextAlarm(fri, 9, 30, 'once'), +new Date(2026, 6, 3, 9, 30))
    assert.equal(+t.nextAlarm(fri, 7, 0, 'daily'), +new Date(2026, 6, 4, 7, 0))
    assert.equal(+t.nextAlarm(fri, 7, 0, 'weekdays'), +new Date(2026, 6, 6, 7, 0))
    assert.equal(+t.nextAlarm(fri, 8, 0, 'once'), +new Date(2026, 6, 4, 8, 0))
  })
  await test('tap tempo', () => {
    near(t.tapTempo([0, 500, 1000, 1500]).bpm, 120)
    near(t.tapTempo([0, 520, 990, 1505, 2000]).bpm, 120, 1.5)
    assert.equal(t.tapTempo([0]), null)
    assert.equal(t.tapTempo([0, 500, 5000, 5600]).count, 2)
    assert.equal(t.tempoName(100), 'Andante')
  })
  await test('laps', () => {
    const l = t.lapsOf([1000, 2500])
    assert.equal(l[1].lap, 1500)
    assert.ok(t.lapsCsv(l).includes('2,00:01.50,00:02.50,1.500,2.500'))
  })
  const c = await import(`${T}/clock/cities.ts`)
  await test('cities have a real time zone and one id each', () => {
    assert.ok(c.CITIES.length > 100)
    assert.equal(c.CITY_BY_ID.size, c.CITIES.length)
    for (const x of c.CITIES) {
      new Intl.DateTimeFormat('en', { timeZone: x.zone })
      assert.ok(Math.abs(x.lat) < 70 && Math.abs(x.lon) <= 180, x.name)
      // Solar time and clock time differ by less than 3.6 hours everywhere.
      const p = new Intl.DateTimeFormat('en-US', { timeZone: x.zone, timeZoneName: 'longOffset' }).formatToParts(new Date(Date.UTC(2026, 0, 15))).find((q) => q.type === 'timeZoneName').value
      const m = /([+-])(\d+):(\d+)/.exec(p)
      const off = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60) : 0
      assert.ok(Math.abs(off - x.lon / 15) < 2.7, `${x.name} ${off} ${x.lon / 15}`)
    }
    assert.equal(c.findCities('tok')[0].id, 'tokyo')
    assert.ok(c.findCities('germany').some((x) => x.id === 'berlin'))
  })
  await test('height of the sun', () => {
    near(c.sunAltitude(Date.UTC(2026, 5, 21, 12, 2), 51.5, -0.1), 61.9, 0.3)
    near(c.sunAltitude(Date.UTC(2026, 11, 21, 12, 0), 51.5, -0.1), 15.1, 0.3)
    near(c.sunAltitude(Date.UTC(2026, 2, 20, 18, 7), 0, 0), 0, 1)
    assert.ok(c.sunAltitude(Date.UTC(2026, 5, 21, 0, 0), 51.5, -0.1) < -10)
  })
  const f = await import(`${T}/clock/pixelfont.ts`)
  await test('pixel font: 95 glyphs of 5 x 7, all different', () => {
    assert.equal(f.GLYPHS.size, 95)
    for (const [ch, rows] of f.GLYPHS) {
      assert.equal(rows.length, 7, ch)
      for (const r of rows) assert.ok(/^[#.]{5}$/.test(r), `${ch}: ${r}`)
    }
    assert.equal(new Set([...f.GLYPHS.values()].map((r) => r.join())).size, 95)
  })
}

/* ── more engines ───────────────────────────────────────────── */

console.log(`device tools: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
