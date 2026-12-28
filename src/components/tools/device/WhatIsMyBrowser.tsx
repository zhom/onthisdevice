import { useEffect, useState } from 'react'
import { Check, Minus } from 'lucide-react'
import { CopyButton } from '@/components/shared/CopyButton'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { formatBytes, formatNumber } from '@/lib/utils'
import { detectBrowser } from '../reference/ua'

interface UaData {
  brands?: { brand: string; version: string }[]
  mobile?: boolean
  platform?: string
  getHighEntropyValues?: (hints: string[]) => Promise<Record<string, unknown>>
}
type Nav = Navigator & {
  userAgentData?: UaData
  deviceMemory?: number
  globalPrivacyControl?: boolean
  connection?: { effectiveType?: string; saveData?: boolean }
  gpu?: unknown
}

interface Row {
  label: string
  value: string
}
interface Group {
  id: 'region' | 'device' | 'settings'
  title: string
  rows: Row[]
}

const yes = (v: boolean) => (v ? 'Yes' : 'No')
const mq = (q: string) => window.matchMedia(q).matches

function gpuName(): string | null {
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    if (!gl) return null
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch {
    return null
  }
}

/** Features by the job they do for a page. Each test reads an API and changes nothing. */
const FEATURES: { label: string; test: () => boolean }[] = [
  { label: 'WebAssembly', test: () => typeof WebAssembly === 'object' },
  { label: 'WebGL 2', test: () => typeof WebGL2RenderingContext !== 'undefined' },
  { label: 'WebGPU', test: () => 'gpu' in navigator },
  { label: 'Service workers', test: () => 'serviceWorker' in navigator },
  { label: 'Notifications', test: () => 'Notification' in window },
  { label: 'Camera and microphone', test: () => typeof navigator.mediaDevices?.getUserMedia === 'function' },
  { label: 'Screen capture', test: () => typeof navigator.mediaDevices?.getDisplayMedia === 'function' },
  { label: 'WebRTC', test: () => 'RTCPeerConnection' in window },
  { label: 'Video encoder (WebCodecs)', test: () => 'VideoEncoder' in window },
  { label: 'Passkeys (WebAuthn)', test: () => 'PublicKeyCredential' in window },
  { label: 'Open and save files in place', test: () => 'showOpenFilePicker' in window },
  { label: 'Private file system (OPFS)', test: () => typeof navigator.storage?.getDirectory === 'function' },
  { label: 'Share menu', test: () => typeof navigator.share === 'function' },
  { label: 'Clipboard', test: () => typeof navigator.clipboard?.writeText === 'function' },
  { label: 'Screen wake lock', test: () => 'wakeLock' in navigator },
  { label: 'Game controllers', test: () => typeof navigator.getGamepads === 'function' },
  { label: 'Bluetooth devices', test: () => 'bluetooth' in navigator },
  { label: 'USB devices', test: () => 'usb' in navigator },
  { label: 'Speech output', test: () => 'speechSynthesis' in window },
  { label: 'View transitions', test: () => 'startViewTransition' in document },
  { label: 'CSS container queries', test: () => CSS.supports('container-type: inline-size') },
  { label: 'CSS :has()', test: () => CSS.supports('selector(:has(a))') },
  { label: 'CSS nesting', test: () => CSS.supports('selector(&)') },
  { label: 'CSS anchor positioning', test: () => CSS.supports('anchor-name: --a') },
]

function readGroups(): Group[] {
  const nav = navigator as Nav
  const intl = Intl.DateTimeFormat().resolvedOptions()
  const offset = -new Date().getTimezoneOffset()
  const sign = offset < 0 ? '-' : '+'
  const abs = Math.abs(offset)
  const scheme = mq('(prefers-color-scheme: dark)') ? 'Dark' : 'Light'
  let storage = 'Blocked'
  try {
    window.localStorage.getItem('x')
    storage = 'Works'
  } catch {
    /* blocked */
  }
  return [
    {
      id: 'region',
      title: 'Language and region',
      rows: [
        { label: 'Preferred language', value: nav.language },
        { label: 'All languages', value: (nav.languages ?? [nav.language]).join(', ') },
        { label: 'Time zone', value: intl.timeZone },
        { label: 'UTC offset', value: `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}` },
        { label: 'Date in your format', value: new Date().toLocaleDateString() },
        { label: 'Number in your format', value: (1234567.89).toLocaleString() },
      ],
    },
    {
      id: 'device',
      title: 'Device',
      rows: [
        { label: 'Processor threads', value: nav.hardwareConcurrency ? String(nav.hardwareConcurrency) : 'Hidden' },
        ...(nav.deviceMemory ? [{ label: 'Memory', value: `${nav.deviceMemory} GB (rounded by the browser)` }] : []),
        { label: 'Graphics', value: gpuName() ?? 'Hidden' },
        { label: 'Screen', value: `${window.screen.width} × ${window.screen.height}, ratio ${formatNumber(window.devicePixelRatio, 2)}` },
        { label: 'Touch points', value: String(nav.maxTouchPoints ?? 0) },
        { label: 'Main pointer', value: mq('(pointer: fine)') ? 'Mouse or trackpad' : mq('(pointer: coarse)') ? 'Touch' : 'None' },
      ],
    },
    {
      id: 'settings',
      title: 'Settings',
      rows: [
        { label: 'Cookies', value: nav.cookieEnabled ? 'On' : 'Off' },
        { label: 'Local storage', value: storage },
        { label: 'System theme', value: scheme },
        { label: 'Reduced motion', value: yes(mq('(prefers-reduced-motion: reduce)')) },
        { label: 'More contrast', value: yes(mq('(prefers-contrast: more)')) },
        { label: 'Global Privacy Control', value: nav.globalPrivacyControl === undefined ? 'Not supported' : nav.globalPrivacyControl ? 'On' : 'Off' },
        { label: 'Do Not Track', value: nav.doNotTrack === '1' ? 'On' : 'Off' },
        { label: 'Built-in PDF viewer', value: yes(nav.pdfViewerEnabled ?? false) },
        { label: 'Online', value: yes(nav.onLine) },
      ],
    },
  ]
}

export default function WhatIsMyBrowser() {
  const [head, setHead] = useState<{ name: string; version: string; os: string; ua: string } | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [features, setFeatures] = useState<{ label: string; ok: boolean }[]>([])
  const [arch, setArch] = useState<string | null>(null)
  const [quota, setQuota] = useState<string | null>(null)

  useEffect(() => {
    const nav = navigator as Nav
    const d = detectBrowser(nav.userAgent)
    // iPadOS sends the user agent of a Mac.
    const pad = d.os === 'macOS' && nav.maxTouchPoints > 1
    const first = { name: d.name, version: d.version, os: pad ? 'iPadOS' : d.os, ua: nav.userAgent }
    setHead(first)
    setGroups(readGroups())
    setFeatures(
      FEATURES.map((f) => {
        let ok = false
        try {
          ok = f.test()
        } catch {
          /* counts as missing */
        }
        return { label: f.label, ok }
      }),
    )
    nav.userAgentData?.getHighEntropyValues?.(['fullVersionList', 'platformVersion', 'architecture', 'bitness', 'model']).then(
      (h) => {
        const list = (h.fullVersionList as { brand: string; version: string }[] | undefined) ?? []
        const real = list.find((b) => !/not.?a.?brand/i.test(b.brand) && b.brand !== 'Chromium')
        const chromium = list.find((b) => b.brand === 'Chromium')
        const platform = String(h.platform ?? first.os)
        const pv = String(h.platformVersion ?? '')
        // Windows 11 reports platform version 13 and up.
        const os = platform === 'Windows' ? `Windows ${Number.parseInt(pv, 10) >= 13 ? '11' : '10'}` : `${platform} ${pv}`.trim()
        setHead({ ...first, name: real?.brand ?? first.name, version: real?.version ?? chromium?.version ?? first.version, os })
        if (h.architecture) setArch(`${String(h.architecture)}${h.bitness ? `, ${String(h.bitness)} bit` : ''}`)
      },
      () => {},
    )
    navigator.storage?.estimate?.().then(
      (e) => {
        if (e.quota) setQuota(formatBytes(e.quota))
      },
      () => {},
    )
  }, [])

  if (!head) {
    return (
      <ToolPanel>
        <p className="text-sm text-muted-foreground">Reading your browser.</p>
      </ToolPanel>
    )
  }

  const all = groups.map((g) =>
    g.id === 'device' ? { ...g, rows: [...g.rows, ...(arch ? [{ label: 'Processor type', value: arch }] : []), ...(quota ? [{ label: 'Storage that a site may use', value: quota }] : [])] } : g,
  )
  const report = [
    `Browser: ${head.name} ${head.version}`,
    `System: ${head.os}`,
    `User agent: ${head.ua}`,
    ...all.flatMap((g) => ['', g.title, ...g.rows.map((r) => `${r.label}: ${r.value}`)]),
    '',
    'Features',
    ...features.map((f) => `${f.label}: ${yes(f.ok)}`),
  ].join('\n')

  return (
    <div className="space-y-4">
      <ToolPanel footer={<CopyButton value={report} label="Copy full report" />}>
        <div role="status">
          <p className="text-[0.875rem] font-[560] text-muted-foreground">Your browser</p>
          <p className="reveal text-[2.25rem] leading-tight font-[760] break-words sm:text-[3.5rem]" translate="no" data-browser>
            {head.name} {head.version.split('.')[0]}
          </p>
          <p className="mt-1 text-[1.0625rem]">
            Version <span translate="no">{head.version || 'unknown'}</span> on <span translate="no">{head.os}</span>
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">User agent</p>
          <code className="mt-1 block font-mono text-[0.8125rem] break-words">{head.ua}</code>
          <CopyButton value={head.ua} label="Copy user agent" className="mt-3" />
        </div>
      </ToolPanel>
      <div className="grid gap-4 md:grid-cols-2">
        {all.map((g) => (
          <ToolPanel key={g.id} title={g.title} className={g.id === 'settings' ? 'md:col-span-2' : undefined}>
            <dl className={g.id === 'settings' ? 'grid gap-x-12 gap-y-2.5 text-sm md:grid-cols-2' : 'space-y-2.5 text-sm'}>
              {g.rows.map((r) => (
                <div key={r.label} className="flex items-baseline justify-between gap-4">
                  <dt className="shrink-0 text-muted-foreground">{r.label}</dt>
                  <dd className="min-w-0 text-end font-[560] break-words" translate="no">
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          </ToolPanel>
        ))}
        <ToolPanel title="Features" description="What this browser offers to web pages." className="md:col-span-2">
          <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <li key={f.label} className={f.ok ? 'flex items-center gap-2' : 'flex items-center gap-2 text-muted-foreground'}>
                {f.ok ? <Check className="size-4 shrink-0" aria-hidden="true" /> : <Minus className="size-4 shrink-0" aria-hidden="true" />}
                <span>
                  {f.label}
                  <span className="sr-only">{f.ok ? ', yes' : ', no'}</span>
                </span>
              </li>
            ))}
          </ul>
        </ToolPanel>
      </div>
    </div>
  )
}
