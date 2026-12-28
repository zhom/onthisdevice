#!/usr/bin/env node
/**
 * Browser checks for the screenshot redactor, on chat screenshots that this script draws:
 *  - a phone number in a colored bubble is found, and the round ends of bubbles are not
 *    taken for profile pictures, while a real round picture still is;
 *  - a second screenshot pasted on the result page replaces the first one;
 *  - "Other image" pressed while detection runs shows no error.
 *
 *   npx astro dev --port 46220 &        # or a served dist/
 *   node scripts/smoke/screenshot.mjs [--base http://localhost:46220] [--shot DIR]
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}
const BASE = flag('base', 'http://localhost:46220')
const SHOT = flag('shot', '')

const bubble = (side, text, color, ink) =>
  `<div style="display:flex;justify-content:${side === 'me' ? 'flex-end' : 'flex-start'};margin:6px 12px"><div style="background:${color};color:${ink};padding:8px 14px;border-radius:20px;max-width:260px">${text}</div></div>`

/** @param {{ bg: string, me: string, them: string, themInk: string, ink: string }} t */
const chat = (t) => `<!doctype html><body style="margin:0;background:${t.bg};color:${t.ink};font:17px/22px -apple-system,system-ui,'Segoe UI',Arial,sans-serif">
<div style="display:flex;align-items:center;gap:10px;padding:14px 12px 10px">
  <div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#c2410c,#7c2d12)"></div><b>Marta Keller</b></div>
${bubble('them', 'Hey, are you home?', t.them, t.themInk)}
${bubble('me', 'Yes, just now', t.me, '#fff')}
${bubble('me', 'now', t.me, '#fff')}
${bubble('them', 'Can I call you?', t.them, t.themInk)}
${bubble('me', 'Sure: 020 7946 0958', t.me, '#fff')}
${bubble('me', '020 7946 0958', t.me, '#fff')}
${bubble('them', 'Thanks, talk soon', t.them, t.themInk)}
<div style="height:120px"></div></body>`

const THEMES = {
  blue: { bg: '#fff', ink: '#000', me: '#007aff', them: '#e9e9eb', themInk: '#000' },
  sky: { bg: '#fff', ink: '#000', me: '#0a7cff', them: '#f0f0f0', themInk: '#050505' },
  green: { bg: '#fff', ink: '#000', me: '#34c759', them: '#e9e9eb', themInk: '#000' },
  dark: { bg: '#000', ink: '#fff', me: '#0a84ff', them: '#26252a', themInk: '#fff' },
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const failures = []
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `: ${detail}`}`)
  if (!ok) failures.push(name)
}

async function draw(theme, scale) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 480 }, deviceScaleFactor: scale })
  const page = await ctx.newPage()
  await page.setContent(chat(THEMES[theme]))
  const png = await page.screenshot()
  await ctx.close()
  if (SHOT) fs.writeFileSync(path.join(SHOT, `chat-${theme}-${scale}.png`), png)
  return png
}

const file = (name, buffer) => ({ name, mimeType: 'image/png', buffer })
async function open(route) {
  const page = await context.newPage()
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
  return page
}
const upload = (page, f) => page.locator('main input[type="file"]').first().setInputFiles(f)
/** The export button is on only when reading and detection have ended. */
const settled = (page) => page.getByRole('button', { name: 'Make PNG' }).and(page.locator(':enabled')).waitFor({ timeout: 120_000 })
const found = (page) =>
  page.locator('ul.max-h-96 li').evaluateAll((rows) => rows.map((r) => [...r.querySelectorAll('label span')].map((s) => s.textContent.trim())))

async function detection(theme, scale) {
  const page = await open('/redact-screenshot')
  await upload(page, file(`chat-${theme}.png`, await draw(theme, scale)))
  await settled(page)
  await page.waitForTimeout(300)
  const items = await found(page)
  const phones = items.filter(([label]) => /phone/i.test(label)).length
  const pictures = items.filter(([label]) => label === 'Profile picture' || label === 'Face').length
  check(`${theme} @${scale}x: both phone numbers found`, phones === 2, JSON.stringify(items))
  check(`${theme} @${scale}x: one profile picture`, pictures === 1, `${pictures} pictures`)
  if (SHOT) await page.screenshot({ path: path.join(SHOT, `found-${theme}-${scale}.png`) })
  await page.close()
}

async function pasteAgain() {
  const page = await open('/redact-screenshot')
  await upload(page, file('first.png', await draw('blue', 1)))
  await settled(page)
  const bytes = [...(await draw('dark', 1))]
  await page.evaluate((b) => {
    const dt = new DataTransfer()
    dt.items.add(new File([new Uint8Array(b)], 'image.png', { type: 'image/png' }))
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  }, bytes)
  await page.getByText('pasted-screenshot.png').first().waitFor({ timeout: 15_000 }).catch(() => {})
  await page.waitForTimeout(700)
  check('paste on the result page replaces the image', (await page.getByText('pasted-screenshot.png').count()) > 0)
  check('paste on the result page opens no other screen', (await page.getByRole('dialog').count()) === 0)
  await page.close()
}

/** Pressed while `label` is on screen; the run that was dropped then ends in the background. */
async function otherImage(label) {
  const page = await open('/redact-screenshot')
  await upload(page, file('first.png', await draw('blue', 2)))
  await page.getByText(label).first().waitFor({ timeout: 60_000 }).catch(() => {})
  await page.getByRole('button', { name: 'Other image' }).click()
  const alert = page.locator('main [role="alert"]')
  await alert.first().waitFor({ timeout: 5000 }).catch(() => {})
  check(`"Other image" during "${label}" shows no error`, (await alert.count()) === 0, (await alert.allInnerTexts()).join(' | '))
  check(`"Other image" during "${label}" shows the drop zone`, (await page.locator('main input[type="file"]').count()) > 0)
  await page.close()
}

// Independent cases run side by side, four at a time: reading text uses a full core each.
const jobs = [
  () => detection('blue', 2),
  () => detection('sky', 3),
  () => otherImage('Reading the text'),
  () => otherImage('Looking for faces and profile pictures'),
  () => detection('green', 2),
  () => detection('dark', 2),
  () => detection('blue', 1),
  pasteAgain,
]
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      await job().catch((e) => check(`run: ${e.message.split('\n')[0]}`, false))
    }
  }),
)
await browser.close()
console.log(failures.length ? `${failures.length} failed` : 'all passed')
process.exit(failures.length ? 1 : 0)
