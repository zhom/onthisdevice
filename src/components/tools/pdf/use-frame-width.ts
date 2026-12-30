import { useCallback, useState } from 'react'

/**
 * The width for a PDF page inside its frame. The frame appears only after the file has loaded, so
 * the ref itself starts the measuring. `fallback` is the width before that.
 */
export function useFrameWidth(fallback: number) {
  const [frameW, setFrameW] = useState(fallback)
  const frameRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    // `p-2` on the frame: subtract the padding or the page is one scrollbar too wide.
    const measure = () => setFrameW(Math.max(180, Math.floor(el.clientWidth) - 16))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { frameRef, frameW }
}
