import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, Check, X } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { useTween } from '@/components/viz'
import { cn } from '@/lib/utils'
import { composite, contrastRatio, parseColor } from '../../dev/colorlib'
import { ColorField } from '../../generators/GenUi'
import type { Frame } from '../../device/stage'
import { PITCH, Stage } from '../../device/stage'
import { RULES, fixContrast, hexOf, showRatio } from './colortools'

const WHITE = { r: 255, g: 255, b: 255, a: 1 }

/** The ratio on a scale from 1 to 21, with a mark at each limit. */
function Scale({ ratio }: { ratio: number }) {
  const shown = useTween(ratio)
  const ref = useRef(shown)
  ref.current = shown
  const draw = useCallback(({ ctx, w, pal }: Frame) => {
    const at = (r: number) => Math.log(r) / Math.log(21)
    const cols = Math.floor((w + 3) / PITCH)
    const lit = at(Math.max(1, ref.current)) * cols
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < 2; r++) {
        const y = r * PITCH
        ctx.fillStyle = pal.paper
        ctx.fillRect(c * PITCH, y, 8, 8)
        const v = Math.min(1, Math.max(0, lit - c))
        if (v > 0) {
          ctx.fillStyle = pal.ink
          ctx.fillRect(c * PITCH + 4 - 4 * v, y + 4 - 4 * v, 8 * v, 8 * v)
        }
      }
    ctx.font = `500 12px ${pal.font}`
    ctx.textBaseline = 'top'
    for (const [r, label] of [[1, '1'], [3, '3'], [4.5, '4.5'], [7, '7'], [21, '21']] as const) {
      const x = at(r) * (cols * PITCH - 3)
      ctx.fillStyle = pal.grey
      ctx.fillRect(Math.min(cols * PITCH - 5, Math.max(0, x - 1)), PITCH * 2, 2, 5)
      ctx.textAlign = r === 1 ? 'left' : r === 21 ? 'right' : 'center'
      ctx.fillText(label, x, PITCH * 2 + 8)
    }
  }, [])
  return <Stage draw={draw} className="h-[46px]" dir="ltr" />
}

export default function ColorContrastChecker() {
  const [fg, setFg] = useState('#767676')
  const [bg, setBg] = useState('#ffffff')

  // A link such as #fg=112233&bg=ffffff opens with these colors.
  useEffect(() => {
    const q = new URLSearchParams(window.location.hash.slice(1))
    const f = parseColor(`#${q.get('fg') ?? ''}`)
    const b = parseColor(`#${q.get('bg') ?? ''}`)
    if (f && b) {
      setFg(hexOf(f))
      setBg(hexOf(b))
    }
  }, [])

  const front = useMemo(() => parseColor(fg), [fg])
  const rear = useMemo(() => parseColor(bg), [bg])
  // A background with transparency sits on white, as on a page.
  const back = useMemo(() => (rear ? composite(rear, WHITE) : null), [rear])
  const text = useMemo(() => (front && back ? composite(front, back) : null), [front, back])
  const ratio = text && back ? contrastRatio(text, back) : 1
  const fixes = useMemo(() => {
    if (!text || !back) return []
    return [4.5, 7]
      .filter((r) => contrastRatio(text, back) < r)
      .map((r) => ({ ratio: r, fg: fixContrast(text, back, r), bg: fixContrast(back, text, r) }))
  }, [text, back])

  const sample = { color: text ? hexOf(text) : undefined, background: back ? hexOf(back) : undefined }

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <ColorField label="Text" value={fg} onChange={setFg} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Swap the colors"
            onClick={() => {
              setFg(bg)
              setBg(fg)
            }}
          >
            <ArrowLeftRight aria-hidden="true" className="max-sm:rotate-90" />
          </Button>
          <ColorField label="Background" value={bg} onChange={setBg} />
        </div>
        <div className="space-y-2 rounded-lg p-5 sm:p-7" style={sample} data-sample>
          <p className="text-[1.75rem] leading-tight font-[700]">Large text, 28 pixels</p>
          <p className="text-[1rem]">Normal text of 16 pixels. Can you read this line without effort on your phone in the sun?</p>
          <p className="text-[0.8125rem]">Small text of 13 pixels has the same limit as normal text.</p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <p className="text-[0.875rem] font-[560] text-muted-foreground">Contrast ratio</p>
            <p className="num text-[3.25rem] leading-none font-[760] sm:text-[4.5rem]" translate="no" role="status" data-ratio>
              {text && back ? `${showRatio(ratio)}:1` : '…'}
            </p>
          </div>
          {text && back ? <CopyButton value={`${typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}`}#fg=${hexOf(text).slice(1)}&bg=${hexOf(back).slice(1)}`} label="Copy link to these colors" /> : null}
        </div>
        <Scale ratio={ratio} />
      </ToolPanel>

      <ToolPanel title="WCAG 2.2">
        <ul className="space-y-2">
          {RULES.map((r) => {
            const ok = ratio >= r.ratio
            return (
              <li key={r.id} className="flex items-center gap-3 rounded-lg bg-background px-4 py-3" data-rule={r.id} data-ok={ok}>
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-[4px]', ok ? 'bg-foreground text-background' : 'bg-muted text-foreground')}>{ok ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-[620]">
                    {r.level}: {r.label}
                  </span>
                  <span className="num block text-sm text-muted-foreground">{r.detail}</span>
                </span>
                <span className="text-sm font-[620]">{ok ? 'Pass' : 'Fail'}</span>
              </li>
            )
          })}
        </ul>
        <p className="text-sm text-muted-foreground">Large text is at least 24 pixels, or 18.66 pixels in bold.</p>
      </ToolPanel>

      {fixes.length ? (
        <ToolPanel title="Nearest colors that pass" description="Only the lightness changes, and the hue stays. Press one to use it.">
          <div className="grid gap-3 sm:grid-cols-2">
            {fixes.flatMap((f) =>
              (['fg', 'bg'] as const).map((side) => {
                const c = f[side]
                if (!c || !text || !back) return null
                const pair = side === 'fg' ? { color: hexOf(c), background: hexOf(back) } : { color: hexOf(text), background: hexOf(c) }
                return (
                  <button
                    key={`${f.ratio}-${side}`}
                    type="button"
                    data-fix={`${side}-${f.ratio}`}
                    onClick={() => (side === 'fg' ? setFg(hexOf(c)) : setBg(hexOf(c)))}
                    className="flex cursor-pointer items-center gap-4 rounded-lg bg-background p-3 text-start outline-none transition-[scale] duration-150 ease-(--ease-out) focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
                  >
                    <span className="grid h-14 w-20 shrink-0 place-items-center rounded-md text-[1.25rem] font-[700] inset-ring-1 inset-ring-muted" style={pair} aria-hidden="true">
                      Aa
                    </span>
                    <span className="min-w-0">
                      <code className="block font-mono text-[1rem] font-[600]">{hexOf(c)}</code>
                      <span className="block text-sm text-muted-foreground">{side === 'fg' ? `New text color for ${f.ratio}:1` : `New background for ${f.ratio}:1`}</span>
                    </span>
                  </button>
                )
              }),
            )}
          </div>
          {fixes.every((f) => !f.fg && !f.bg) ? <p className="text-sm">No lightness of one color alone is enough. Change both.</p> : null}
        </ToolPanel>
      ) : null}
    </div>
  )
}
