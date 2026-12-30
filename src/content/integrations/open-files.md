---
title: "Open files in onthisdevice from your web app"
heading: "Open files in onthisdevice from your web app"
description: "Add an \"Open in onthisdevice\" button to your web app with one JavaScript function. The file passes from window to window and is not uploaded. Free, no key."
lead: "Your page opens a tool in a new tab and passes it the file with postMessage. The file goes from one window to the other in the visitor's browser, with no upload. It is free and needs no key or account."
updated: "2026-12-30"
tools: [merge-pdf, compress-pdf, compress-image, remove-background, redact-pdf, image-to-text]
faqs:
  - q: "Can my app get the result back?"
    a: "No. The visitor saves the result from the tool."
  - q: "Do I need a key, an account or a script from this site?"
    a: "No. The code on this page is all of it, and your page loads nothing from onthisdevice.com until the visitor clicks."
  - q: "Can I put a tool in an iframe?"
    a: "No. The site does not allow other sites to frame its pages. Open a tab."
---

## The code

```js
const SITE = 'https://onthisdevice.com'

// Call this in the click handler, or the browser blocks the new tab.
function openInOnthisdevice(files, path = '/') {
  const target = window.open(`${SITE}${path}#open`)
  addEventListener('message', async function onMessage(event) {
    if (event.source !== target || event.origin !== SITE) return
    if (event.data?.type !== 'onthisdevice:ready') return
    removeEventListener('message', onMessage)
    target.postMessage({ type: 'onthisdevice:files', files: await Promise.all(files) }, SITE)
  })
}
```

`files` is an array of `File` objects, or of promises for them. A file on your server is such a promise, because the tab must open before the download ends:

```js
button.addEventListener('click', () => {
  const file = fetch('/invoices/4711.pdf')
    .then((response) => response.blob())
    .then((blob) => new File([blob], 'invoice-4711.pdf', { type: blob.type }))
  openInOnthisdevice([file], '/compress-pdf')
})
```

## The address

- `/#open` lists the tools that take the file, and the visitor chooses one.
- `/merge-pdf#open` and each other [tool page](/all-tools) loads the file in that tool. If the tool does not take this type, the page lists tools that do.
- `/de/merge-pdf#open` opens the page in German. The languages are es, pt, fr, de, ru, ar, hi, id, ja and zh.

## The messages

1. The tab sends `{ type: 'onthisdevice:ready' }` to the window that opened it, when the tool can take files.
2. Your page answers one time with `{ type: 'onthisdevice:files', files: [file] }`.
3. If your page starts to listen late, send `{ type: 'onthisdevice:hello' }`. The tab answers with `ready` again.

## Limits

- Do not open the tab with `noopener`. The two windows could not talk to each other.
- If your page sends the header `Cross-Origin-Opener-Policy: same-origin`, change it to `same-origin-allow-popups`.
- Each tool shows its own file size limit.
