import { CopyButton } from '@/components/shared/CopyButton'
import { CodeBlock } from '../../generators/GenUi'

/** Finished code with its copy button. */
export function CodeResult({ code, label = 'Copy CSS' }: { code: string; label?: string }) {
  return (
    <div className="space-y-3" data-code>
      <CodeBlock code={code} className="bg-background" />
      <CopyButton value={code} label={label} variant="default" size="default" />
    </div>
  )
}

export interface Drag {
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void
}

/** Moves a handle inside `box` with a pointer or the arrow keys. Positions are percent of the box. */
export function dragHandle(box: React.RefObject<HTMLElement | null>, at: { x: number; y: number }, move: (x: number, y: number) => void, step = 1): Drag {
  const put = (e: React.PointerEvent<HTMLElement>) => {
    const r = box.current?.getBoundingClientRect()
    if (r) move(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100)
  }
  return {
    onPointerDown: (e) => {
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) put(e)
    },
    onKeyDown: (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!d) return
      e.preventDefault()
      const k = step * (e.shiftKey ? 10 : 1)
      move(at.x + d[0] * k, at.y + d[1] * k)
    },
  }
}

export const HANDLE = 'absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-md outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring after:size-3.5 after:bg-foreground after:outline-3 after:outline-background after:transition-[scale] after:duration-150 hover:after:scale-125 active:after:scale-150'
