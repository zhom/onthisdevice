import type { FoundCode } from '@/lib/files/codes/types'

/** Draws a frame around each code that was found, over the picture it came from. */
export function Outlines({ codes, width, height, numbered = false }: { codes: FoundCode[]; width: number; height: number; numbered?: boolean }) {
  const unit = Math.max(width, height) / 100
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      {codes.map((c, i) => {
        const points = c.corners.map((p) => `${p.x},${p.y}`).join(' ')
        const top = c.corners.reduce((a, b) => (b.y < a.y ? b : a))
        return (
          <g key={`${i}-${c.text}`} className="motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0" strokeLinejoin="round">
            <polygon points={points} fill="none" className="stroke-background" strokeWidth={unit * 1.6} />
            <polygon points={points} fill="none" className="stroke-foreground" strokeWidth={unit * 0.8} />
            {numbered ? (
              <>
                <rect x={top.x - unit * 2.4} y={top.y - unit * 2.4} width={unit * 4.8} height={unit * 4.8} className="fill-foreground" />
                <text x={top.x} y={top.y} dy="0.36em" textAnchor="middle" fontSize={unit * 3.4} fontWeight="700" className="fill-background">
                  {i + 1}
                </text>
              </>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}
