#!/usr/bin/env node
/**
 * Builds the npm package into cli/dist. The site's modules and their libraries are bundled, so the
 * package has one dependency: the canvas, which is a compiled program for each system.
 *
 *   node cli/build.mjs
 */
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import '../scripts/search-test/loader.mjs'

const CLI = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.dirname(CLI)
const DIST = path.join(CLI, 'dist')
const require = createRequire(import.meta.url)
const manifest = JSON.parse(fs.readFileSync(path.join(CLI, 'package.json'), 'utf8'))

fs.rmSync(DIST, { recursive: true, force: true })
fs.mkdirSync(DIST, { recursive: true })

const copied = new Map()
/** All assets are in one folder, so two files with one name must be the same file. */
function copyAsset(file) {
  const name = path.basename(file)
  if (copied.has(name) && copied.get(name) !== file) throw new Error(`Two assets have the name ${name}: ${copied.get(name)} and ${file}`)
  copied.set(name, file)
  fs.copyFileSync(file, path.join(DIST, name))
  return name
}

const siteModules = {
  name: 'site-modules',
  setup(b) {
    b.onResolve({ filter: /^pdfjs-dist$/ }, () => ({ path: path.join(CLI, 'src/browser/pdfjs.ts') }))
    // The worker of pdf.js is part of browser/pdfjs.ts, so nothing asks for its address.
    b.onResolve({ filter: /pdf\.worker.*\?url$/ }, () => ({ path: 'worker', namespace: 'nothing' }))
    // Node has no threads for this encoder, and its package never picks it here.
    b.onResolve({ filter: /avif_enc_mt\.js$/ }, () => ({ path: 'avif_enc_mt', namespace: 'nothing' }))
    b.onLoad({ filter: /.*/, namespace: 'nothing' }, () => ({ contents: "export default ''" }))
    // The browser half of mammoth takes the bytes of a file, and opens no other file that a document names.
    b.onResolve({ filter: /^\.\/(unzip|docx\/files)$/ }, (args) => (/mammoth[\\/]lib$/.test(args.resolveDir) ? { path: path.join(args.resolveDir, '../browser', `${args.path}.js`) } : undefined))
    b.onResolve({ filter: /^\.\/files$/ }, (args) => (/mammoth[\\/]lib[\\/]docx$/.test(args.resolveDir) ? { path: path.join(args.resolveDir, '../../browser/docx/files.js') } : undefined))
    // `import address from 'file?url'`, as the site's bundler has it.
    b.onResolve({ filter: /\?url$/ }, (args) => ({ path: require.resolve(args.path.slice(0, -4), { paths: [args.resolveDir] }), namespace: 'address' }))
    b.onLoad({ filter: /.*/, namespace: 'address' }, (args) => ({ contents: `export default new URL('./${copyAsset(args.path)}', import.meta.url).href` }))
    // The codecs open the .wasm file next to their module.
    b.onLoad({ filter: /node_modules[\\/](@jsquash|zxing-wasm)[\\/].*\.js$/ }, (args) => {
      const contents = fs.readFileSync(args.path, 'utf8')
      for (const [, name] of contents.matchAll(/["'`]([\w.-]+\.wasm)["'`]/g)) {
        const file = path.join(path.dirname(args.path), name)
        if (fs.existsSync(file)) copyAsset(file)
      }
      return { contents, loader: 'js' }
    })
  },
}

const result = await build({
  entryPoints: { onthisdevice: path.join(CLI, 'src/bin.ts') },
  outdir: DIST,
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  mainFields: ['module', 'main'],
  tsconfig: path.join(ROOT, 'tsconfig.json'),
  external: ['@napi-rs/canvas'],
  plugins: [siteModules],
  define: { __VERSION__: JSON.stringify(manifest.version) },
  banner: { js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);" },
  legalComments: 'none',
  minifySyntax: true,
  minifyWhitespace: true,
  metafile: true,
  logLevel: 'warning',
})
fs.chmodSync(path.join(DIST, 'onthisdevice.js'), 0o755)

const pdfjs = path.dirname(require.resolve('pdfjs-dist/package.json'))
for (const name of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) fs.cpSync(path.join(pdfjs, name), path.join(DIST, 'pdfjs', name), { recursive: true })

/** With the names of the site's pages, the program knows png-to-webp and can link to tools that run in the browser only. */
const { TOOLS } = await import('../src/lib/tools/index.ts')
fs.writeFileSync(path.join(DIST, 'site-tools.json'), JSON.stringify(TOOLS.map((t) => t.slug)))

/** The license text of every package whose code or files are in dist. */
const packages = new Map()
for (const input of [...Object.keys(result.metafile.inputs).map((f) => f.replace(/^address:/, '')), ...copied.values()]) {
  const match = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path.resolve(ROOT, input).replaceAll('\\', '/'))
  if (!match || packages.has(match[1])) continue
  const info = JSON.parse(fs.readFileSync(path.join(match[1], 'package.json'), 'utf8'))
  // A codec can have a license of its own, in the folder of its source.
  const texts = fs.readdirSync(match[1], { recursive: true }).filter((f) => !f.includes('node_modules') && /^(licen[cs]e|copying|notice)/i.test(path.basename(f)) && !/\.(js|ts|mjs)$/.test(f)).sort()
  const body = [...new Set(texts.map((f) => fs.readFileSync(path.join(match[1], f), 'utf8').trim()))].join('\n\n')
  packages.set(match[1], { name: info.name, version: info.version, license: info.license ?? 'see the text', source: info.repository?.url ?? info.repository ?? info.homepage ?? '', body })
}
const notices = [...packages.values()]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((p) => `${p.name} ${p.version}\nLicense: ${p.license}\nSource: ${p.source}\n\n${p.body}`.trimEnd())
fs.writeFileSync(path.join(DIST, 'THIRD-PARTY-LICENSES.txt'), `This package contains code of these projects. libheif is in a file of its own, libheif-bundle.mjs, so you can replace it with another build.\n\n${notices.join(`\n\n${'-'.repeat(72)}\n\n`)}\n`)
fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(CLI, 'LICENSE'))
