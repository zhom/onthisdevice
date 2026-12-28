#!/usr/bin/env node
/**
 * Draws the site icons from the mark (run once after changing the mark):
 * public/favicon.svg, public/favicon.ico (16/32/48), public/icons/*.png.
 *   node scripts/icons.mjs
 */
import fs from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { markSvg } from '../src/lib/mark.ts'

const INK = '#000000'
const PAPER = '#ffffff'

// Tab icon: transparent, follows the browser's colour scheme.
fs.writeFileSync(
  'public/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 1 22 22"><style>path,circle{fill:${INK}}@media (prefers-color-scheme:dark){path,circle{fill:${PAPER}}}</style>${markSvg(16)}</svg>\n`,
)

// App icons: the mark in paper on an ink tile.
const tile = (size, pad) => {
  const s = 20 / (1 - 2 * pad)
  const o = 12 - s / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${o} ${o} ${s} ${s}"><rect x="${o}" y="${o}" width="${s}" height="${s}" fill="${INK}"/>${markSvg(size, ` fill="${PAPER}"`)}</svg>`
}
const png = (svg, w) => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng()
fs.mkdirSync('public/icons', { recursive: true })
fs.writeFileSync('public/icons/icon-192.png', png(tile(192, 0.22), 192))
fs.writeFileSync('public/icons/icon-512.png', png(tile(512, 0.22), 512))
fs.writeFileSync('public/icons/maskable-512.png', png(tile(512, 0.28), 512))
fs.writeFileSync('public/icons/apple-touch-icon.png', png(tile(180, 0.22), 180))

// favicon.ico: three PNG frames of the mark on a paper square (no theme in .ico).
const plain = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="1 1 22 22"><rect x="1" y="1" width="22" height="22" rx="4.5" fill="${PAPER}"/>${markSvg(size, ` fill="${INK}"`)}</svg>`
const frames = [16, 32, 48].map((n) => ({ n, data: png(plain(n), n) }))
const head = Buffer.alloc(6 + 16 * frames.length)
head.writeUInt16LE(0, 0)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(frames.length, 4)
let offset = head.length
frames.forEach((f, i) => {
  const at = 6 + i * 16
  head.writeUInt8(f.n, at)
  head.writeUInt8(f.n, at + 1)
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(f.data.length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += f.data.length
})
fs.writeFileSync('public/favicon.ico', Buffer.concat([head, ...frames.map((f) => f.data)]))
console.log('icons written')
