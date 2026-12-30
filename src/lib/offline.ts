/**
 * Offline support. The service worker (public/sw.js) caches pages and code as they are used, and
 * this page names its scripts to it, so that it also caches the code that the tool loads later.
 */

/** Paths of this site that the service worker leaves alone, or that must stay fresh. */
const SKIP = /^\/(?:api|ffmpeg|models|ort|ocr)\/|^\/sw\.js$/

function filesOfPage(): string[] {
  const islands = [...document.querySelectorAll('astro-island')].flatMap((island) => [
    island.getAttribute('component-url'),
    island.getAttribute('renderer-url'),
  ])
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name)
  return [...islands, ...loaded]
    .flatMap((name) => (name ? [new URL(name, location.href)] : []))
    .filter((url) => url.origin === location.origin && !SKIP.test(url.pathname))
    .map((url) => url.pathname + url.search)
}

async function start(): Promise<void> {
  await navigator.serviceWorker.register('/sw.js')
  const { active } = await navigator.serviceWorker.ready
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return
  const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 1000))
  idle(() => active?.postMessage({ type: 'page', page: location.pathname, files: filesOfPage() }))
}

/** A page that the browser renders ahead of a click waits until the visitor opens it. */
function whenOpened(run: () => void): void {
  const page = document as Document & { prerendering?: boolean }
  if (page.prerendering) document.addEventListener('prerenderingchange', run, { once: true })
  else run()
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const run = () => void start().catch(() => {})
  whenOpened(() => (document.readyState === 'complete' ? run() : window.addEventListener('load', run, { once: true })))
}
