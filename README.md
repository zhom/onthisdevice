# onthisdevice.com

[onthisdevice.com](https://onthisdevice.com) has 1,300 free file, media and calculation tools that run in the browser. There is no account and no upload endpoint, so a file cannot leave the device. `public/_headers` enforces this: `connect-src 'self' blob: data:` blocks every other origin. A change that adds a host there is wrong.

## Key facts

- What this is: Online tools for PDFs, images, video, audio, text, data and calculations. They run in your browser.
- Price: Free, also for work. There is no paid plan, no account, no daily quota and no watermark.
- How to start: Open a tool and choose a file or type a value. There is nothing to install.
- Main difference: Your files are never uploaded. Your device does the work, also for the AI tools.

`src/lib/facts.ts` holds these facts for the site.

## Stack

Astro (static output), React islands, Tailwind, WebAssembly. FFmpeg, jSquash, pdf.js and ONNX Runtime do the media and detection work. Rust in `rust/` does the heavy math: factoring, prime sieves, file hashes and retirement simulations. It compiles to `src/lib/engine/engine.wasm`, which runs on a pool of workers.

## Develop

Requires Node 22.12 or later. Run `npm run build:engine` after a change in `rust/` and commit `engine.wasm`. CI rebuilds it and fails if the bytes differ.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
npm run preview
npm run smoke
```

## Add a tool

1. Add an entry to a module in `src/lib/tools/`. It drives search, navigation, SEO and the sitemap.
2. Build the island in `src/components/tools/<category>/`.
3. Add `src/pages/<slug>.astro`. A tool in `ai.ts`, `convert.ts`, `calculators.ts` or `text-dev.ts` can skip this: `src/pages/[slug].astro` renders it through the `Page.astro` of its folder.

`scripts/registry-test.mjs` (part of `npm test`) fails on a duplicate slug, a tool without a page, an unknown icon or a broken related link. [CONTRACT.md](CONTRACT.md) has the rules and the page template.

## Visit counts

`src/lib/analytics.ts` counts page views with [Micaforge](https://micaforge.com), without cookies. The count goes to this site. The Worker in `src/worker/` refuses a body over 2 KB, takes the path, referrer, language, time zone, reading time and scroll depth, and signs them for Micaforge with the Worker secret `MICAFORGE_INGEST_KEY`. It also counts the fetches of crawlers and AI agents. A query, a hash, a file name or a tool's input is never part of a count.

The Worker sees pages only (`run_worker_first` in `wrangler.jsonc`). Files that a page loads go past it. A new folder of files that pages load belongs in that list, with `!`.

## Offline

`public/sw.js` caches the pages and code that a visitor uses. When a page opens, `src/lib/offline.ts` names its scripts to the service worker, which also caches the code that these load later, so a tool runs without a network even when it never ran before. Engines above 1.5 MB (FFmpeg, AI models, the AVIF encoder, the HEIC decoder) are cached at their first use. `npm run smoke:offline` tests it on a build.

## Languages

English is the source, in the pages, the registry and the tools. The build adds every page in the languages of `src/lib/i18n/locales.ts`, under `/es`, `/de` and so on. `i18n/` holds the build step and the translations: `i18n/messages/<code>.json` maps a hash of the English text to its translation, so a changed text shows in English until it is translated again. To correct a translation by hand, add it to `i18n/fixed.json`. If a short text means something else in one tool ("Dec" is a month on a chart and a number system in an ASCII table), give that tool its own translation in `i18n/senses.json`.

```sh
npm run build
node scripts/i18n/translate.mjs         # lists new and changed texts in scripts/.tmp/i18n/
node scripts/i18n/translate.mjs --save  # checks and stores the filled lists
npm run build && npm run smoke:languages
```

Whoever changes a text also translates it, by the rules in [i18n/STYLE.md](i18n/STYLE.md). No service or key is necessary.

`node scripts/smoke/shards.mjs --texts` uses every tool and lists the texts that have no translation.

Write whole sentences in one element, use `countOf()` for a number with its noun, and put `translate="no"` on the visitor's own content.

## Assistants and agents

`/llms.txt` tells an assistant what the site is and where the tools are. Each page is also there as markdown, at its address plus `.md` or with `Accept: text/markdown`. `scripts/markdown.mjs` makes these copies from the built pages and packs them into `dist/_md`, and `src/worker/markdown.ts` serves them. For an address without a page, `src/worker/missing.ts` redirects to the tool that the address names ("/combine-pdf"), or lists the most similar pages. Other addresses that people try are in `public/_redirects`.

## Command line and MCP server

`cli/` is the npm package [onthisdevice](https://www.npmjs.com/package/onthisdevice): over 70 of the tools as commands, and an MCP server (`npx onthisdevice mcp`). `cli/build.mjs` bundles the modules of the site, and `cli/src/browser/` has the few browser functions that they use. So a fix in `src/lib/` or in a plain module of `src/components/tools/` also goes into the next version of the package.

```sh
npm run build:cli
node cli/dist/onthisdevice.js list
npm run test:cli   # needs ffmpeg
```

To add a tool, put its work in a module without React, define it in `cli/src/tools/` and test it in `cli/test/`. To publish, raise the version in `cli/package.json` and `cli/server.json` and push: `.github/workflows/cli.yml` tests on Linux, macOS and Windows, then publishes to npm and to the MCP Registry.

## Deployment

Each push to `main` goes live on Cloudflare Workers when its tests pass (`.github/workflows/ci.yml`). `.github/workflows/data.yml` refreshes the data sets on a schedule and pushes them to `main` with the deploy key "Data refresh" (secret `DATA_DEPLOY_KEY`). By hand: `npm run deploy`.

`npm run build:ci` also fetches the detection models and compares them with `scripts/models/checksums.json`. The host serves no file above 25 MiB, and `scripts/postbuild.mjs` fails the build on one.

The deploy job sends the new and changed pages to IndexNow (`scripts/indexing/indexnow.mjs`).

## Star History

<a href="https://gitdebt.com/zhom/onthisdevice?ref=readme">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.gitdebt.com/api/repos/zhom/onthisdevice/chart.svg?theme=dark&animate=1" />
    <img alt="Cumulative GitHub stars for zhom/onthisdevice over time" src="https://api.gitdebt.com/api/repos/zhom/onthisdevice/chart.svg?theme=light&animate=1" />
  </picture>
</a>

## Contributors

<a href="https://gitdebt.com/zhom/onthisdevice?ref=readme">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.gitdebt.com/api/repos/zhom/onthisdevice/stats/contributors.svg?theme=dark&animate=1" />
    <img alt="Everyone who has landed commits in zhom/onthisdevice, ranked by commit count" src="https://api.gitdebt.com/api/repos/zhom/onthisdevice/stats/contributors.svg?theme=light&animate=1" />
  </picture>
</a>

## License

[MIT](LICENSE). Parts that the site redistributes keep their own licenses: FFmpeg is GPL-2.0-or-later and libheif is LGPL-3.0. [public/licenses](public/licenses/README.txt) lists them.

Contact: contact@onthisdevice.com
