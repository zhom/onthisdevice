/** Timers in a worker keep their pace when the tab is in the background. */
let id = 0
self.onmessage = (e: MessageEvent<number>) => {
  clearInterval(id)
  if (e.data > 0) id = setInterval(() => self.postMessage(0), e.data) as unknown as number
}
export {}
