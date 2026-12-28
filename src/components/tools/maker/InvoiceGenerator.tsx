import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { ToolPanel } from '@/components/shared/ToolPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AnimatedNumber } from '@/components/viz'
import Decimal from 'decimal.js'
import { cn } from '@/lib/utils'
import { More, Pick, Toggle } from '../device/ui'
import { SegmentedField } from '../generators/GenUi'
import type { Invoice, InvoiceItem } from './invoice'
import { CURRENCIES, invoicePdf, money, totals } from './invoice'
import { PAPERS, defaultPaper } from './paper'
import { PdfPane, usePdf } from './PdfPane'

const KEY = 'otd:invoice'
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const START: Invoice = {
  title: 'Invoice',
  number: '1001',
  date: '',
  due: '',
  from: '',
  to: '',
  currency: 'USD',
  items: [{ id: 1, text: '', qty: '1', price: '', tax: '0' }],
  taxName: 'Tax',
  inclusive: false,
  discount: '',
  discountKind: 'percent',
  shipping: '',
  paid: '',
  notes: '',
  payment: '',
  paper: 'letter',
}

interface Logo {
  /** PNG as a data URL, so it can be saved with the rest. */
  url: string
  w: number
  h: number
}

/** Any image the browser can read, as a PNG of at most 900 px. */
async function readLogo(file: File): Promise<Logo> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const w0 = img.naturalWidth || 600
    const h0 = img.naturalHeight || 300
    const k = Math.min(1, 900 / Math.max(w0, h0))
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, Math.round(w0 * k))
    cv.height = Math.max(1, Math.round(h0 * k))
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height)
    return { url: cv.toDataURL('image/png'), w: cv.width, h: cv.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}
function dataBytes(url: string): ArrayBuffer {
  const bin = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

/** What stays for the next invoice when saving is on. */
interface Saved {
  invoice: Invoice
  logo: Logo | null
}

function Field({ label, children, className }: { label: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  )
}

export default function InvoiceGenerator() {
  const [inv, setInv] = useState<Invoice>(START)
  const [logo, setLogo] = useState<Logo | null>(null)
  const [logoError, setLogoError] = useState(false)
  const [save, setSave] = useState(false)
  const [ready, setReady] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const nextId = useRef(2)

  useEffect(() => {
    const now = new Date()
    const later = new Date(now)
    later.setDate(later.getDate() + 30)
    const fresh = { date: isoDay(now), due: isoDay(later) }
    let old: Saved | null = null
    try {
      old = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    } catch {
      /* storage is off or the data is damaged */
    }
    if (old?.invoice?.items) {
      setInv({ ...START, ...old.invoice })
      setLogo(old.logo ?? null)
      setSave(true)
      nextId.current = Math.max(0, ...old.invoice.items.map((i) => i.id)) + 1
    } else setInv((v) => ({ ...v, ...fresh, paper: defaultPaper(navigator.language) }))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      if (save) localStorage.setItem(KEY, JSON.stringify({ invoice: inv, logo } satisfies Saved))
      else localStorage.removeItem(KEY)
    } catch {
      /* storage is full or off */
    }
  }, [ready, save, inv, logo])

  const put = <K extends keyof Invoice>(k: K, v: Invoice[K]) => setInv((o) => ({ ...o, [k]: v }))
  const item = (id: number, change: Partial<InvoiceItem>) => put('items', inv.items.map((i) => (i.id === id ? { ...i, ...change } : i)))
  const move = (i: number, by: number) => {
    const list = [...inv.items]
    const [x] = list.splice(i, 1)
    list.splice(i + by, 0, x)
    put('items', list)
  }
  const t = useMemo(() => totals(inv), [inv])
  const bad = new Set(t.bad)

  const build = useCallback(async () => invoicePdf(inv, logo ? { bytes: dataBytes(logo.url), w: logo.w, h: logo.h } : null), [inv, logo])
  const pdf = usePdf(ready ? build : null, 350)
  const name = `${inv.title}-${inv.number}`.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'invoice'

  const names = useMemo(() => {
    let show: Intl.DisplayNames | null = null
    try {
      show = new Intl.DisplayNames(['en'], { type: 'currency' })
    } catch {
      /* codes only */
    }
    return CURRENCIES.map((c) => ({ value: c, label: show ? `${c}, ${show.of(c) ?? c}` : c }))
  }, [])

  return (
    <div className="space-y-4">
      <ToolPanel title="Sender and customer">
        <div className="flex flex-wrap items-center gap-4">
          {logo ? <img src={logo.url} alt="Your logo" className="h-16 max-w-44 rounded-sm bg-white object-contain" /> : null}
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              setLogoError(false)
              readLogo(f).then(setLogo, () => setLogoError(true))
            }}
          />
          <Button type="button" variant="outline" size="sm" onClick={() => file.current?.click()}>
            <ImagePlus aria-hidden="true" />
            {logo ? 'Change logo' : 'Add logo'}
          </Button>
          {logo ? (
            <Button type="button" variant="ghost" size="sm" className="hover:bg-background" onClick={() => setLogo(null)}>
              Remove logo
            </Button>
          ) : null}
          {logoError ? <p className="text-sm">The browser cannot read this image. Try a PNG or JPG file.</p> : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="From">{(id) => <Textarea id={id} rows={4} value={inv.from} placeholder={'Your name or company\nStreet\nCity\nTax number'} onChange={(e) => put('from', e.target.value)} />}</Field>
          <Field label="Bill to">{(id) => <Textarea id={id} rows={4} value={inv.to} placeholder={'Customer\nStreet\nCity'} onChange={(e) => put('to', e.target.value)} />}</Field>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Field label="Title">{(id) => <Input id={id} value={inv.title} onChange={(e) => put('title', e.target.value)} />}</Field>
          <Field label="Number">{(id) => <Input id={id} value={inv.number} onChange={(e) => put('number', e.target.value)} />}</Field>
          <Field label="Date">{(id) => <Input id={id} type="date" value={inv.date} onChange={(e) => put('date', e.target.value)} />}</Field>
          <Field label="Due date">{(id) => <Input id={id} type="date" value={inv.due} onChange={(e) => put('due', e.target.value)} />}</Field>
        </div>
      </ToolPanel>

      <ToolPanel title="Items">
        <ul className="space-y-3">
          {inv.items.map((it, i) => (
            <li key={it.id} className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-3 sm:grid-cols-[minmax(0,1fr)_5rem_7.5rem_4.5rem_auto] sm:items-end" data-item>
              <Field label="Description" className={cn('col-span-3 sm:col-span-1', i > 0 && 'sm:[&>label]:sr-only')}>
                {(id) => <Textarea id={id} rows={1} className="min-h-10" value={it.text} onChange={(e) => item(it.id, { text: e.target.value })} />}
              </Field>
              <Field label="Quantity" className={cn(i > 0 && 'sm:[&>label]:sr-only')}>
                {(id) => <Input id={id} inputMode="decimal" className="num text-end" value={it.qty} aria-invalid={bad.has(`qty-${it.id}`)} onChange={(e) => item(it.id, { qty: e.target.value })} />}
              </Field>
              <Field label="Price" className={cn(i > 0 && 'sm:[&>label]:sr-only')}>
                {(id) => <Input id={id} inputMode="decimal" className="num text-end" placeholder="0" value={it.price} aria-invalid={bad.has(`price-${it.id}`)} onChange={(e) => item(it.id, { price: e.target.value })} />}
              </Field>
              <Field label="Tax %" className={cn(i > 0 && 'sm:[&>label]:sr-only')}>
                {(id) => <Input id={id} inputMode="decimal" className="num text-end" value={it.tax} aria-invalid={bad.has(`tax-${it.id}`)} onChange={(e) => item(it.id, { tax: e.target.value })} />}
              </Field>
              <div className="col-span-3 flex items-center justify-end sm:col-span-1">
                <span className="num me-auto text-sm font-[620] sm:hidden">{money(t.lines[i], inv.currency)}</span>
                <Button type="button" variant="ghost" size="icon" className="w-8 hover:bg-background" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="w-8 hover:bg-background" aria-label="Move down" disabled={i === inv.items.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="w-8 hover:bg-background" aria-label="Remove this item" disabled={inv.items.length === 1} onClick={() => put('items', inv.items.filter((x) => x.id !== it.id))}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" size="sm" onClick={() => put('items', [...inv.items, { id: nextId.current++, text: '', qty: '1', price: '', tax: inv.items[inv.items.length - 1]?.tax ?? '0' }])}>
          <Plus aria-hidden="true" />
          Add item
        </Button>
        {bad.size ? (
          <p className="text-sm" role="status">
            A marked field holds no number, so it counts as zero.
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Pick label="Currency" value={inv.currency} options={names} onChange={(v) => put('currency', v)} />
          <Field label="Name of the tax">{(id) => <Input id={id} value={inv.taxName} placeholder="VAT" onChange={(e) => put('taxName', e.target.value)} />}</Field>
          <Field label="Shipping">{(id) => <Input id={id} inputMode="decimal" className="num" value={inv.shipping} aria-invalid={bad.has('shipping')} onChange={(e) => put('shipping', e.target.value)} />}</Field>
          <Field label="Already paid">{(id) => <Input id={id} inputMode="decimal" className="num" value={inv.paid} aria-invalid={bad.has('paid')} onChange={(e) => put('paid', e.target.value)} />}</Field>
          <Field label="Discount">{(id) => <Input id={id} inputMode="decimal" className="num" value={inv.discount} aria-invalid={bad.has('discount')} onChange={(e) => put('discount', e.target.value)} />}</Field>
          <SegmentedField
            label="Discount is"
            value={inv.discountKind}
            options={[
              { value: 'percent', label: 'Percent' },
              { value: 'amount', label: 'Amount' },
            ]}
            onChange={(v) => put('discountKind', v)}
          />
        </div>
        <Toggle label="Prices include the tax" checked={inv.inclusive} onChange={(v) => put('inclusive', v)} />
        <div className="flex items-baseline justify-between gap-4" role="status">
          <span className="text-[1.0625rem] font-[680]">{t.paid.isZero() ? 'Total' : 'Amount due'}</span>
          <AnimatedNumber value={t.due.toNumber()} format={(n) => money(new Decimal(n), inv.currency)} className="num text-[2rem] leading-tight font-[740]" />
        </div>
      </ToolPanel>

      <ToolPanel title="Payment and notes">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Payment details">{(id) => <Textarea id={id} rows={3} value={inv.payment} placeholder={'Bank, IBAN or account number\nReference'} onChange={(e) => put('payment', e.target.value)} />}</Field>
          <Field label="Notes">{(id) => <Textarea id={id} rows={3} value={inv.notes} placeholder="Thank you for your order." onChange={(e) => put('notes', e.target.value)} />}</Field>
        </div>
        <Toggle
          label="Save this form in this browser"
          hint="Off: the form is empty when you come back. On: all fields and the logo stay on this device. Turn it off to delete them."
          checked={save}
          onChange={setSave}
        />
      </ToolPanel>

      <ToolPanel title="PDF">
        <PdfPane state={pdf} filename={`${name}.pdf`} />
        <More label="Paper">
          <Pick label="Paper size" value={inv.paper} options={PAPERS} onChange={(v) => put('paper', v)} className="sm:max-w-64" />
        </More>
      </ToolPanel>
    </div>
  )
}
