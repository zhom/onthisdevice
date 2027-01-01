/*
 * onthisdevice.com service worker: keeps the pages and code you have used
 * available offline. It caches only this site's own files, never anything
 * you open in a tool (those never reach the network at all).
 *
 *  - pages: network first, the cached copy when offline;
 *  - /_astro/ and /fonts/: cache first (file names change when contents do);
 *  - everything else from this site: cached copy now, refreshed in the
 *    background;
 *  - when a page opens, also the code that its tool loads later (see warm), so
 *    the tool runs without a network even when it never ran before.
 * The FFmpeg core and the detection models keep their own caches (see
 * src/lib/ffmpeg-core.ts and src/lib/ml/assets.ts), so /ffmpeg/, /models/,
 * /ort/ and /ocr/ are left alone here.
 */
const VERSION = 'v2'
const PAGES = `otd-pages-${VERSION}`
const ASSETS = `otd-assets-${VERSION}`
const KEEP = new Set([PAGES, ASSETS])
/** The built files that a script names: imports, workers, WebAssembly, fonts. */
const CODE = /["'`(](?:\.\/|\/?_astro\/)([\w.@~-]+[.-][\w-]{8}\.(?:js|mjs|wasm|css|ttf|pfb))["'`)]/g
/**
 * Engines above 1.5 MB that many pages can reach and few visitors need. They are cached when a
 * tool uses them. scripts/postbuild.mjs fails when a larger file is not in this list.
 */
const ENGINES = /^\/_astro\/(?:avif_enc|libheif-bundle)/
/** Above this number of files, the oldest leave the cache: each deploy brings new names. */
const MAX_FILES = 2000

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll(['/', '/all-tools', '/404']))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => /^otd-(pages|assets)-/.test(k) && !KEEP.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** Caches one file, if it is not cached, and returns the files that it names. */
async function keep(cache, path) {
  let res = await cache.match(path, { ignoreVary: true })
  if (!res) {
    res = await fetch(path, { priority: 'low' }).catch(() => null)
    if (!res?.ok) return []
    await cache.put(path, res.clone())
  }
  if (!/^\/_astro\/.*\.m?js$/.test(path)) return []
  return [...(await res.text()).matchAll(CODE)].map((m) => `/_astro/${m[1]}`).filter((file) => !ENGINES.test(file))
}

/** Caches a page, the files it has loaded, and every file that these can load later. */
async function warm({ page, files }) {
  const pages = await caches.open(PAGES)
  if (!(await pages.match(page, { ignoreVary: true }))) {
    const res = await fetch(page)
    if (res.ok) await pages.put(page, res)
  }
  const cache = await caches.open(ASSETS)
  const seen = new Set()
  let next = files
  while (next.length) {
    const batch = [...new Set(next)].filter((file) => !seen.has(file))
    for (const file of batch) seen.add(file)
    next = (await Promise.all(batch.map((file) => keep(cache, file)))).flat()
  }
  const names = await cache.keys()
  const old = names.slice(0, Math.max(0, names.length - MAX_FILES)).filter((req) => !seen.has(new URL(req.url).pathname))
  await Promise.all(old.map((req) => cache.delete(req)))
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'page') event.waitUntil(warm(event.data).catch(() => {}))
})

const sameOrigin = (url) => url.origin === self.location.origin
const SELF_CACHED = /^\/(ffmpeg|models|ort|ocr)\//

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (!sameOrigin(url) || SELF_CACHED.test(url.pathname) || url.pathname === '/sw.js') return
  if (req.headers.has('range')) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(PAGES).then((c) => c.put(url.pathname, copy))
          }
          return res
        })
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match('/404')) || Response.error()),
    )
    return
  }

  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/fonts/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(ASSETS).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  event.respondWith(
    caches.open(ASSETS).then(async (cache) => {
      const hit = await cache.match(req)
      const refresh = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone())
          return res
        })
        .catch(() => hit || Response.error())
      return hit || refresh
    }),
  )
})
