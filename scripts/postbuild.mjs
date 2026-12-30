#!/usr/bin/env node
/**
 * Runs after `astro build`:
 *  1. renders a 1200×630 share card for every page into dist/og/;
 *  2. adds the day each tool last changed to the sitemap;
 *  3. packs a markdown copy of every page for the Worker into dist/_md/;
 *  4. checks dist/ against the host's static asset limits (25 MiB per file,
 *     100,000 files) so a deploy can never fail half way;
 *  4. checks that public/sw.js names every code file above 1.5 MB, so that opening a page never
 *     downloads one of them ahead of its use.
 */
import fs from 'node:fs'
import path from 'node:path'
import { packMarkdown } from './markdown.mjs'
import { cardFor, collectPages, renderCard } from './og/render.mjs'

const DIST = 'dist'
/* share cards */
{
  const started = Date.now()
  fs.mkdirSync(path.join(DIST, 'og'), { recursive: true })
  let made = 0
  for (const file of collectPages(DIST)) {
    const job = cardFor(file, fs.readFileSync(file, 'utf8'))
    if (!job) continue
    fs.writeFileSync(path.join(DIST, job.out), await renderCard(job.card))
    made++
  }
  console.log(`postbuild: ${made} share cards in ${((Date.now() - started) / 1000).toFixed(1)} s`)
}

/* sitemap dates */
{
  let dated = 0
  for (const name of fs.readdirSync(DIST).filter((f) => /^sitemap-(?!index).*\.xml$/.test(f))) {
    const file = path.join(DIST, name)
    const xml = fs.readFileSync(file, 'utf8').replace(/<url><loc>https?:\/\/[^/<]+([^<]*)<\/loc><\/url>/g, (url, pathname) => {
      const page = path.join(DIST, pathname, 'index.html')
      const day = fs.existsSync(page) && /"dateModified":"(\d{4}-\d{2}-\d{2})"/.exec(fs.readFileSync(page, 'utf8'))?.[1]
      if (!day) return url
      dated++
      return url.replace('</url>', `<lastmod>${day}</lastmod></url>`)
    })
    fs.writeFileSync(file, xml)
  }
  console.log(`postbuild: ${dated} sitemap entries with a date`)
}

/* markdown copies */
{
  const started = Date.now()
  const made = packMarkdown(DIST)
  console.log(`postbuild: ${made.pages} pages as markdown in ${made.files} files, ${((Date.now() - started) / 1000).toFixed(1)} s`)
}

/* offline code */
{
  const engines = /const ENGINES = \/(.+)\/$/m.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'))
  const known = new RegExp(engines[1])
  const large = fs
    .readdirSync(path.join(DIST, '_astro'))
    .filter((name) => fs.statSync(path.join(DIST, '_astro', name)).size > 1.5 * 1024 * 1024 && !known.test(`/_astro/${name}`))
  if (large.length) {
    console.error(`postbuild: add to ENGINES in public/sw.js, or make smaller: ${large.join(', ')}`)
    process.exit(1)
  }
}

const LIMIT = 25 * 1024 * 1024
/** Cloudflare Workers Paid. The free plan takes 20,000. */
const MAX_FILES = 100_000
let files = 0
const big = []
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else {
      files++
      const size = fs.statSync(p).size
      if (size > LIMIT) big.push(`${p} (${(size / 1048576).toFixed(1)} MiB)`)
    }
  }
}
walk(DIST)
console.log(`postbuild: ${files} files in dist, none over 25 MiB`)
if (big.length || files > MAX_FILES) {
  for (const b of big) console.error(`  over 25 MiB: ${b}`)
  if (files > MAX_FILES) console.error(`  too many files: ${files} > ${MAX_FILES}`)
  process.exit(1)
}
