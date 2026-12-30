#!/usr/bin/env node
/**
 * Tells Bing and the other IndexNow search engines which pages a deploy added or changed: the
 * URLs of dist/ that the live sitemap did not have, or had with an older date.
 *
 *   node scripts/indexing/indexnow.mjs --save FILE     # before the deploy: keeps the live sitemap
 *   node scripts/indexing/indexnow.mjs --send FILE     # after the deploy
 *   node scripts/indexing/indexnow.mjs --send FILE --dry-run
 *
 * New URLs go to Google by hand: acct rapid-indexer node scripts/indexing/submit.mjs --vip --only FILE
 */
import fs from 'node:fs'
import path from 'node:path'

const SITE = 'https://onthisdevice.com'
/** Public by design: public/<key>.txt proves that the sender owns the site. */
const KEY = '9a30a1fa88bc45988d19fa60584aa435'
const BATCH = 10_000

const args = process.argv.slice(2)
const file = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)

const entries = (xml) =>
  [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(([, url, day]) => [url, day ?? ''])

async function get(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.text()
}

async function save(to) {
  const maps = [...(await get(`${SITE}/sitemap-index.xml`)).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url)
  const live = (await Promise.all(maps.map(get))).flatMap(entries)
  fs.writeFileSync(to, JSON.stringify(Object.fromEntries(live)))
  console.log(`indexnow: ${live.length} live URLs saved`)
}

async function send(from) {
  const before = JSON.parse(fs.readFileSync(from, 'utf8'))
  const built = fs
    .readdirSync('dist')
    .filter((name) => /^sitemap-(?!index).+\.xml$/.test(name))
    .flatMap((name) => entries(fs.readFileSync(path.join('dist', name), 'utf8')))
  if (!built.length) throw new Error('dist/ has no sitemap with pages')
  const added = built.filter(([url]) => !Object.hasOwn(before, url)).map(([url]) => url)
  const changed = built.filter(([url, day]) => Object.hasOwn(before, url) && day > before[url]).map(([url]) => url)
  console.log(`indexnow: ${added.length} new and ${changed.length} changed of ${built.length} URLs`)
  for (const url of added.slice(0, 50)) console.log(`  new ${url}`)
  const urls = [...added, ...changed]
  if (args.includes('--dry-run')) return
  for (let i = 0; i < urls.length; i += BATCH) {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(i, i + BATCH) }),
    })
    if (!res.ok) throw new Error(`IndexNow refused ${urls.length} URLs: HTTP ${res.status} ${await res.text()}`)
    console.log(`indexnow: sent ${Math.min(i + BATCH, urls.length)} of ${urls.length}, HTTP ${res.status}`)
  }
}

if (file('--save')) await save(file('--save'))
else if (file('--send')) await send(file('--send'))
else {
  console.error('Use --save FILE before the deploy and --send FILE after it.')
  process.exit(2)
}
