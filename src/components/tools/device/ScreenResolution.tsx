import { useCallback, useEffect, useRef, useState } from 'react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { formatNumber } from '@/lib/utils'
import { aspect, sizeName } from './screen'
import type { Frame } from './stage'
import { Stage, approach } from './stage'
import { Say } from './ui'

interface Facts {
  sw: number
  sh: number
  aw: number
  ah: number
  iw: number
  ih: number
  ow: number
  oh: number
  x: number
  y: number
  dpr: number
  depth: number
  gamut: string
  hdr: boolean
  orientation: string
  more: boolean | null
}

function read(): Facts {
  const s = window.screen as Screen & { availLeft?: number; availTop?: number; isExtended?: boolean }
  const mq = (q: string) => window.matchMedia(q).matches
  return {
    sw: s.width,
    sh: s.height,
    aw: s.availWidth,
    ah: s.availHeight,
    iw: window.innerWidth,
    ih: window.innerHeight,
    ow: window.outerWidth,
    oh: window.outerHeight,
    // Window position on this screen; other screens can have a negative or large origin.
    x: window.screenX - (s.availLeft ?? 0),
    y: window.screenY - (s.availTop ?? 0),
    dpr: window.devicePixelRatio || 1,
    depth: s.colorDepth,
    gamut: mq('(color-gamut: rec2020)') ? 'Rec. 2020' : mq('(color-gamut: p3)') ? 'Display P3' : 'sRGB',
    hdr: mq('(dynamic-range: high)'),
    orientation: s.orientation?.type?.startsWith('portrait') || (!s.orientation && s.height > s.width) ? 'Portrait' : 'Landscape',
    more: s.isExtended ?? null,
  }
}

export default function ScreenResolution() {
  const [f, setF] = useState<Facts | null>(null)
  const shown = useRef([0, 0, 0, 0])

  useEffect(() => {
    let last = ''
    const update = () => {
      const next = read()
      const key = JSON.stringify(next)
      if (key !== last) {
        last = key
        setF(next)
      }
    }
    update()
    window.addEventListener('resize', update)
    // No event reports a moved window or a changed display.
    const id = window.setInterval(update, 200)
    return () => {
      window.removeEventListener('resize', update)
      window.clearInterval(id)
    }
  }, [])

  const draw = useCallback(
    ({ ctx, w, h, dt, pal, reduced }: Frame) => {
      if (!f) return false
      const scale = Math.min(w / f.sw, h / f.sh)
      const sw = f.sw * scale
      const sh = f.sh * scale
      const ox = (w - sw) / 2
      const oy = (h - sh) / 2
      const ow = Math.min(f.ow || f.iw, f.sw)
      const oh = Math.min(f.oh || f.ih, f.sh)
      const to = [Math.min(Math.max(0, f.x), f.sw - ow) * scale, Math.min(Math.max(0, f.y), f.sh - oh) * scale, ow * scale, oh * scale]
      const from = shown.current
      const first = from[2] === 0
      const v = to.map((t, i) => (reduced ? t : approach(first ? (i < 2 ? sw / 2 : 1) : from[i], t, dt, 70)))
      shown.current = v
      ctx.fillStyle = pal.paper
      ctx.fillRect(ox, oy, sw, sh)
      ctx.fillStyle = pal.ink
      ctx.fillRect(ox + v[0], oy + v[1], v[2], v[3])
      if (v[2] > 90 && v[3] > 36) {
        ctx.fillStyle = pal.paper
        ctx.font = `600 13px ${pal.font}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${f.iw} × ${f.ih}`, ox + v[0] + v[2] / 2, oy + v[1] + v[3] / 2)
      }
      return v.some((x, i) => x !== to[i])
    },
    [f],
  )

  if (!f) {
    return (
      <ToolPanel>
        <p className="text-sm text-muted-foreground">Reading your screen.</p>
      </ToolPanel>
    )
  }

  const pw = Math.round(f.sw * f.dpr)
  const ph = Math.round(f.sh * f.dpr)
  const name = sizeName(pw, ph)
  const rows: { label: string; value: string; hint?: string }[] = [
    { label: 'Screen in CSS pixels', value: `${f.sw} × ${f.sh}`, hint: 'The size that web pages see' },
    { label: 'Screen in device pixels', value: `${pw} × ${ph}`, hint: 'CSS pixels times the pixel ratio' },
    { label: 'Browser window', value: `${f.ow} × ${f.oh}` },
    { label: 'Page area (viewport)', value: `${f.iw} × ${f.ih}` },
    { label: 'Screen without system bars', value: `${f.aw} × ${f.ah}` },
    { label: 'Device pixel ratio', value: formatNumber(f.dpr, 3), hint: 'Changes with the browser zoom' },
    { label: 'Aspect ratio', value: aspect(f.sw, f.sh) },
    { label: 'Color depth', value: `${f.depth} bit`, hint: 'As the browser reports it' },
    { label: 'Color range', value: f.gamut },
    { label: 'High dynamic range', value: f.hdr ? 'Yes' : 'No' },
    { label: 'Orientation', value: f.orientation },
    ...(f.more === null ? [] : [{ label: 'More than one screen', value: f.more ? 'Yes' : 'No' }]),
  ]

  return (
    <div className="space-y-4">
      <ToolPanel>
        <div>
          <p className="text-[0.875rem] font-[560] text-muted-foreground">Your screen resolution</p>
          <p className="num text-[2.25rem] leading-tight font-[760] sm:text-[4rem]" translate="no" data-screen>
            {pw} × {ph}
          </p>
          {name ? <p className="text-[0.9375rem] text-muted-foreground">{name}</p> : null}
        </div>
        <Stage draw={draw} className="h-52 sm:h-64" label="Your screen, with your browser window filled in" />
        <p className="text-[0.8125rem] text-muted-foreground">The filled area is your browser window. Move or resize it and the drawing follows.</p>
        <Say>{`${pw} by ${ph}`}</Say>
      </ToolPanel>
      <ToolPanel title="Details" footer={<CopyButton value={rows.map((r) => `${r.label}: ${r.value}`).join('\n')} label="Copy all" />}>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.label} className="flex items-baseline justify-between gap-4 sm:block">
              <dt className="text-sm text-muted-foreground">
                {r.label}
                {r.hint ? <span className="block text-[0.8125rem] sm:hidden">{r.hint}</span> : null}
              </dt>
              <dd className="num shrink-0 text-[1.0625rem] font-[650]">
                {r.value}
                {r.hint ? <span className="hidden text-[0.8125rem] font-normal text-muted-foreground sm:block">{r.hint}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
      </ToolPanel>
    </div>
  )
}
