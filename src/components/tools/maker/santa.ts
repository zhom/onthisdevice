/** Secret Santa draw. `pick(n)` returns a whole number below n. */
type Pick = (n: number) => number

export interface Draw {
  /** `to[i]` is the person who gets a gift from person i. */
  to: number[]
}

/** True when `giver` may draw `taker`. */
export type Allowed = (giver: number, taker: number) => boolean

/** One full assignment, or null when none exists (Kuhn's matching in a random order). */
function match(n: number, ok: Allowed, pick: Pick): number[] | null {
  const giverOf = new Array<number>(n).fill(-1)
  const order = shuffled(n, pick)
  const lists = Array.from({ length: n }, (_, g) => shuffled(n, pick).filter((t) => ok(g, t)))
  const place = (g: number, seen: Uint8Array): boolean => {
    for (const t of lists[g]) {
      if (seen[t]) continue
      seen[t] = 1
      if (giverOf[t] < 0 || place(giverOf[t], seen)) {
        giverOf[t] = g
        return true
      }
    }
    return false
  }
  for (const g of order) if (!place(g, new Uint8Array(n))) return null
  const to = new Array<number>(n)
  giverOf.forEach((g, t) => (to[g] = t))
  return to
}

function shuffled(n: number, pick: Pick): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = pick(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Nobody draws themselves or an excluded person. Whole random draws are repeated until one fits, which
 * makes every allowed result equally likely. With very strict rules that can take too long, and then a
 * matching finds a result, or proves that none exists.
 */
export function drawSanta(n: number, ok: Allowed, pick: Pick): Draw | null {
  const allowed: Allowed = (g, t) => g !== t && ok(g, t)
  if (n < 2 || !match(n, allowed, pick)) return null
  for (let round = 0; round < 4000; round++) {
    const to = shuffled(n, pick)
    if (to.every((t, g) => allowed(g, t))) return { to }
  }
  const to = match(n, allowed, pick)
  return to ? { to } : null
}

/* ── personal links ─────────────────────────────────────────── */

export interface Ticket {
  giver: string
  taker: string
  note: string
}

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Mixes the text with random bytes, so nobody reads a name in the link by accident. It is no encryption. */
export function encodeTicket(t: Ticket, random: (n: number) => Uint8Array): string {
  const text = new TextEncoder().encode(JSON.stringify([t.giver, t.taker, t.note]))
  const pad = random(8)
  const out = new Uint8Array(pad.length + text.length)
  out.set(pad)
  text.forEach((b, i) => (out[pad.length + i] = b ^ pad[i % pad.length] ^ ((i * 31) & 255)))
  return b64(out)
}

export function decodeTicket(code: string): Ticket | null {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'))
    const all = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const pad = all.subarray(0, 8)
    const text = all.slice(8).map((b, i) => b ^ pad[i % 8] ^ ((i * 31) & 255))
    const v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(text)) as unknown
    if (!Array.isArray(v) || v.length !== 3 || v.some((x) => typeof x !== 'string')) return null
    return { giver: v[0] as string, taker: v[1] as string, note: v[2] as string }
  } catch {
    return null
  }
}
