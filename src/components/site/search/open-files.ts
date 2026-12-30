/**
 * Takes files from another app in this browser: a web app that opened this page, or our browser
 * extension. That app opens any page here with #open, gets READY and posts the files. They pass
 * from window to window and never touch the network.
 *
 *   const target = window.open('https://onthisdevice.com/compress-pdf#open')
 *   addEventListener('message', (e) => {
 *     if (e.source === target && e.data?.type === 'onthisdevice:ready')
 *       target.postMessage({ type: 'onthisdevice:files', files }, 'https://onthisdevice.com')
 *   })
 *
 * The page treats the files like a drop: its own tool takes them, or the drop screen lists the
 * tools that do. /integrations/open-files documents this for other developers: keep them in step.
 */
import { drop } from './drop-mount'

const HELLO = 'onthisdevice:hello'
const READY = 'onthisdevice:ready'
const FILES = 'onthisdevice:files'

/** A file that arrives before the tool runs would be lost, so wait for its island. */
async function toolReady(): Promise<void> {
  for (let i = 0; i < 100 && document.querySelector('#tool astro-island[ssr]'); i++) await new Promise((r) => setTimeout(r, 100))
}

export async function waitForFiles(): Promise<void> {
  const app = window.opener as Window | null
  await toolReady()
  const ready = () => {
    // READY holds no data, so any origin may read it. The extension listens in this window.
    window.postMessage({ type: READY }, location.origin)
    app?.postMessage({ type: READY }, '*')
  }
  const onMessage = (e: MessageEvent<unknown>) => {
    if (e.source !== window && (!app || e.source !== app)) return
    const data = e.data as { type?: unknown; files?: unknown } | null
    if (data?.type === HELLO) return ready()
    if (data?.type !== FILES || !Array.isArray(data.files)) return
    const files = data.files.filter((f): f is File => f instanceof File)
    if (files.length === 0) return
    window.removeEventListener('message', onMessage)
    history.replaceState(history.state, '', location.pathname + location.search)
    void drop(files, window.innerWidth / 2, window.innerHeight / 2)
  }
  window.addEventListener('message', onMessage)
  ready()
}
