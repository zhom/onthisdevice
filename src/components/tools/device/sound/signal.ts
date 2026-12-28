/** Signal math for the sound tools: waves, noise, WAV files, pitch and tempo. No Web Audio here. */

/* ── notes ──────────────────────────────────────────────────── */

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export interface Note {
  /** MIDI number: 69 is A4. */
  midi: number
  name: string
  octave: number
  /** Frequency of the exact note. */
  hz: number
  /** How far the input is from it: -50 to 50. */
  cents: number
}

export const midiHz = (midi: number, a4 = 440): number => a4 * 2 ** ((midi - 69) / 12)

export function noteName(midi: number): string {
  return `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
}

export function nearestNote(hz: number, a4 = 440): Note {
  const exact = 69 + 12 * Math.log2(hz / a4)
  const midi = Math.round(exact)
  return { midi, name: NAMES[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1, hz: midiHz(midi, a4), cents: (exact - midi) * 100 }
}

/** "A4", "c#3", "Bb2" as a MIDI number. */
export function parseNote(text: string): number | null {
  const m = /^([a-g])([#b♯♭]?)(-?\d)$/i.exec(text.trim())
  if (!m) return null
  const base = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1].toLowerCase()]!
  return (Number(m[3]) + 1) * 12 + base + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0)
}

/* ── waves ──────────────────────────────────────────────────── */

export type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth'

/** One sample of a wave; `phase` in turns. */
export function waveAt(wave: Wave, phase: number): number {
  const p = phase - Math.floor(phase)
  switch (wave) {
    case 'sine':
      return Math.sin(2 * Math.PI * p)
    case 'triangle':
      return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4
    case 'square':
      return p < 0.5 ? 1 : -1
    case 'sawtooth':
      return p < 0.5 ? 2 * p : 2 * p - 2
  }
}

/** Smooths the jump of a square or saw wave, so high tones have no false low tones (polyBLEP). */
function blep(p: number, dt: number): number {
  if (p < dt) {
    const t = p / dt
    return t + t - t * t - 1
  }
  if (p > 1 - dt) {
    const t = (p - 1) / dt
    return t * t + t + t + 1
  }
  return 0
}

export function renderTone(wave: Wave, hz: number, seconds: number, rate: number, level = 0.8): Float32Array {
  const n = Math.round(seconds * rate)
  const out = new Float32Array(n)
  const dt = hz / rate
  const fade = Math.min(n / 2, rate * 0.01)
  for (let i = 0; i < n; i++) {
    const p = (i * dt) % 1
    let v = waveAt(wave, p)
    if (wave === 'square') v += blep(p, dt) - blep((p + 0.5) % 1, dt)
    else if (wave === 'sawtooth') v -= blep((p + 0.5) % 1, dt)
    out[i] = v * level * Math.min(1, i / fade, (n - 1 - i) / fade)
  }
  return out
}

/* ── noise ──────────────────────────────────────────────────── */

export type NoiseColor = 'white' | 'pink' | 'brown'

/**
 * Noise that loops without a seam: the end fades into the start. All colors have the same average
 * level. `random` returns numbers from 0 to 1.
 */
export function renderNoise(color: NoiseColor, n: number, random: () => number = Math.random): Float32Array {
  const fade = Math.min(n >> 1, 8192)
  // The filters need a run-up before their level is steady.
  const warm = 16384
  const raw = new Float32Array(n + fade)
  const b = [0, 0, 0, 0, 0, 0, 0]
  let brown = 0
  for (let i = -warm; i < raw.length; i++) {
    const w = random() * 2 - 1
    let v = w
    if (color === 'pink') {
      // Six first-order filters whose sum falls 3 dB per octave (within 0.05 dB from 10 Hz up at 44.1 kHz).
      b[0] = 0.99886 * b[0] + w * 0.0555179
      b[1] = 0.99332 * b[1] + w * 0.0750759
      b[2] = 0.969 * b[2] + w * 0.153852
      b[3] = 0.8665 * b[3] + w * 0.3104856
      b[4] = 0.55 * b[4] + w * 0.5329522
      b[5] = -0.7616 * b[5] - w * 0.016898
      v = b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362
      b[6] = w * 0.115926
    } else if (color === 'brown') {
      // A leaky sum falls 6 dB per octave above about 20 Hz.
      brown = brown * 0.997 + w
      v = brown
    }
    if (i >= 0) raw[i] = v
  }
  const out = raw.slice(0, n)
  for (let i = 0; i < fade; i++) {
    const t = i / fade
    // Equal power, because the two parts are not related.
    out[i] = raw[i] * Math.sqrt(t) + raw[n + i] * Math.sqrt(1 - t)
  }
  let sum = 0
  for (const v of out) sum += v * v
  const gain = 0.18 / Math.sqrt(sum / n)
  for (let i = 0; i < n; i++) out[i] = Math.max(-1, Math.min(1, out[i] * gain))
  return out
}

/* ── WAV ────────────────────────────────────────────────────── */

/** A 16-bit PCM WAV file. */
export function wavFile(channels: readonly Float32Array[], rate: number): Uint8Array<ArrayBuffer> {
  const n = channels[0].length
  const c = channels.length
  const size = n * c * 2
  const bytes = new Uint8Array(44 + size)
  const v = new DataView(bytes.buffer)
  const text = (at: number, s: string) => [...s].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)))
  text(0, 'RIFF')
  v.setUint32(4, 36 + size, true)
  text(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, c, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * c * 2, true)
  v.setUint16(32, c * 2, true)
  v.setUint16(34, 16, true)
  text(36, 'data')
  v.setUint32(40, size, true)
  let at = 44
  for (let i = 0; i < n; i++)
    for (const ch of channels) {
      v.setInt16(at, Math.max(-32768, Math.min(32767, Math.round(ch[i] * 32767))), true)
      at += 2
    }
  return bytes
}

/* ── pitch ──────────────────────────────────────────────────── */

export interface Pitch {
  hz: number
  /** 0 to 1: how much the sound repeats itself. A clean string is above 0.9. */
  clarity: number
}

/**
 * Pitch of a window of sound with the McLeod method: the first strong peak of the normalized square
 * difference. It finds the note also when an overtone is louder than the note itself.
 */
export function detectPitch(x: Float32Array, rate: number, low = 27, high = 1400): Pitch | null {
  const n = x.length
  const maxLag = Math.min(n >> 1, Math.ceil(rate / low))
  const minLag = Math.max(2, Math.floor(rate / high))
  let mean = 0
  for (const v of x) mean += v
  mean /= n
  let energy = 0
  for (let i = 0; i < n; i++) energy += (x[i] - mean) ** 2
  if (Math.sqrt(energy / n) < 0.003) return null

  const nsdf = new Float32Array(maxLag + 1)
  // The sum of squares of both windows, updated by one sample per lag.
  let m = 2 * energy
  for (let lag = 0; lag <= maxLag; lag++) {
    if (lag > 0) m -= (x[lag - 1] - mean) ** 2 + (x[n - lag] - mean) ** 2
    let acf = 0
    for (let i = 0; i < n - lag; i++) acf += (x[i] - mean) * (x[i + lag] - mean)
    nsdf[lag] = m > 0 ? (2 * acf) / m : 0
  }

  // The highest point of each hill above zero, after the first dip.
  const peaks: number[] = []
  let lag = 1
  while (lag < maxLag && nsdf[lag] > 0) lag++
  let best = -1
  for (; lag < maxLag; lag++) {
    if (nsdf[lag] > 0) {
      if (lag >= minLag && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1] && (best < 0 || nsdf[lag] > nsdf[best])) best = lag
    } else if (best >= 0) {
      peaks.push(best)
      best = -1
    }
  }
  if (best >= 0) peaks.push(best)
  if (!peaks.length) return null
  const top = Math.max(...peaks.map((p) => nsdf[p]))
  if (top < 0.5) return null
  const p = peaks.find((q) => nsdf[q] >= top * 0.9)!
  // A parabola through three points finds the peak between two samples.
  const a = nsdf[p - 1]
  const b = nsdf[p]
  const c = nsdf[p + 1]
  const bend = a - 2 * b + c
  const shift = bend === 0 ? 0 : (0.5 * (a - c)) / bend
  return { hz: rate / (p + shift), clarity: Math.min(1, b) }
}

/* ── tempo ──────────────────────────────────────────────────── */

export interface Tempo {
  bpm: number
  /** Other tempos that fit, best first: often half or double. */
  others: number[]
  /** 0 to 1: how much stronger the beat is than the average. */
  confidence: number
}

const HOP_RATE = 200

/** Loudness rises per 5 ms, for low, middle and high sounds together. This is where notes and drums start. */
export function onsetEnvelope(x: Float32Array, rate: number, from = 0, to = x.length): Float32Array {
  const hop = rate / HOP_RATE
  const n = Math.floor((to - from) / hop)
  const out = new Float32Array(n)
  // Two one-pole filters split the sound into three bands.
  const k1 = 1 - Math.exp((-2 * Math.PI * 180) / rate)
  const k2 = 1 - Math.exp((-2 * Math.PI * 2500) / rate)
  let l1 = 0
  let l2 = 0
  const last = [0, 0, 0]
  for (let f = 0; f < n; f++) {
    const a = from + Math.floor(f * hop)
    const b = from + Math.floor((f + 1) * hop)
    const e = [0, 0, 0]
    for (let i = a; i < b; i++) {
      const v = x[i]
      l1 += k1 * (v - l1)
      l2 += k2 * (v - l2)
      e[0] += l1 * l1
      e[1] += (l2 - l1) ** 2
      e[2] += (v - l2) ** 2
    }
    for (let k = 0; k < 3; k++) {
      const level = Math.log1p(1000 * Math.sqrt(e[k] / Math.max(1, b - a)))
      if (f > 0) out[f] += Math.max(0, level - last[k])
      last[k] = level
    }
  }
  return out
}

/** The tempo at which the onsets repeat, from 60 to 200 BPM. */
export function tempoOf(env: Float32Array, low = 60, high = 200): Tempo | null {
  const n = env.length
  if (n < HOP_RATE * 4) return null
  let mean = 0
  for (const v of env) mean += v
  mean /= n
  if (mean <= 1e-6) return null
  const x = new Float32Array(n)
  // Subtract the local average, so a loud chorus does not count more than a quiet verse.
  const half = HOP_RATE / 4
  let sum = 0
  for (let i = 0; i < Math.min(n, half); i++) sum += env[i]
  for (let i = 0; i < n; i++) {
    if (i + half < n) sum += env[i + half]
    if (i - half - 1 >= 0) sum -= env[i - half - 1]
    const count = Math.min(n, i + half + 1) - Math.max(0, i - half)
    x[i] = env[i] - sum / count
  }
  const maxLag = Math.min(n - 1, Math.ceil(((60 / low) * HOP_RATE + 2) * 4))
  const acf = new Float32Array(maxLag + 2)
  for (let lag = 0; lag <= maxLag; lag++) {
    let s = 0
    for (let i = 0; i + lag < n; i++) s += x[i] * x[i + lag]
    acf[lag] = s / (n - lag)
  }
  const at = (lag: number) => {
    const i = Math.floor(lag)
    return i + 1 >= acf.length ? 0 : acf[i] + (acf[i + 1] - acf[i]) * (lag - i)
  }
  // A beat also repeats after 2, 3 and 4 beats. The curve prefers tempos near 120, as listeners do.
  const fit = (bpm: number) => {
    const lag = (60 / bpm) * HOP_RATE
    return (at(lag) + 0.8 * at(lag * 2) + 0.5 * at(lag * 3) + 0.7 * at(lag * 4)) / 3
  }
  const score = (bpm: number) => fit(bpm) * Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2)
  const list: { bpm: number; s: number }[] = []
  for (let b = low; b <= high; b += 0.25) list.push({ bpm: b, s: score(b) })
  const peaks = list.filter((p, i) => i > 0 && i < list.length - 1 && p.s > 0 && p.s >= list[i - 1].s && p.s > list[i + 1].s).sort((a, b) => b.s - a.s)
  if (!peaks.length) return null
  // Refine with the longest repeat in range: an error of one step divides by the number of beats.
  const refine = (bpm: number) => {
    const beat = (60 / bpm) * HOP_RATE
    const k = Math.max(1, Math.floor(maxLag / beat))
    const mid = beat * k
    let best = Math.round(mid)
    for (let l = Math.ceil(mid - beat * 0.06 * Math.min(k, 3)); l <= mid + beat * 0.06 * Math.min(k, 3); l++) if (l > 0 && l <= maxLag && acf[l] > acf[best]) best = l
    const a = acf[best - 1]
    const b = acf[best]
    const c = acf[best + 1]
    const bend = a - 2 * b + c
    const shift = bend < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / bend)) : 0
    return (60 * HOP_RATE * k) / (best + shift)
  }
  const bpm = refine(peaks[0].bpm)
  const others: number[] = []
  for (const p of peaks.slice(1, 6)) {
    const v = refine(p.bpm)
    if (p.s > peaks[0].s * 0.35 && [bpm, ...others].every((o) => Math.abs(o - v) / v > 0.04)) others.push(v)
  }
  for (const v of [bpm / 2, bpm * 2]) if (v >= 40 && v <= 240 && others.every((o) => Math.abs(o - v) / v > 0.04)) others.push(v)
  return { bpm, others: others.slice(0, 3), confidence: Math.max(0, Math.min(1, fit(peaks[0].bpm) / (acf[0] || 1) / 0.6)) }
}

/* ── tunings ────────────────────────────────────────────────── */

export interface Tuning {
  id: string
  label: string
  group: string
  /** From the lowest string to the highest, as MIDI numbers. */
  strings: number[]
}

const tune = (notes: string) => notes.split(' ').map((n) => parseNote(n)!)

export const TUNINGS: Tuning[] = [
  { id: 'standard', group: 'Guitar', label: 'Guitar, standard (E A D G B E)', strings: tune('E2 A2 D3 G3 B3 E4') },
  { id: 'drop-d', group: 'Guitar', label: 'Guitar, drop D (D A D G B E)', strings: tune('D2 A2 D3 G3 B3 E4') },
  { id: 'half-down', group: 'Guitar', label: 'Guitar, half step down', strings: tune('Eb2 Ab2 Db3 Gb3 Bb3 Eb4') },
  { id: 'full-down', group: 'Guitar', label: 'Guitar, whole step down', strings: tune('D2 G2 C3 F3 A3 D4') },
  { id: 'drop-c', group: 'Guitar', label: 'Guitar, drop C (C G C F A D)', strings: tune('C2 G2 C3 F3 A3 D4') },
  { id: 'dadgad', group: 'Guitar', label: 'Guitar, DADGAD', strings: tune('D2 A2 D3 G3 A3 D4') },
  { id: 'open-d', group: 'Guitar', label: 'Guitar, open D', strings: tune('D2 A2 D3 F#3 A3 D4') },
  { id: 'open-g', group: 'Guitar', label: 'Guitar, open G', strings: tune('D2 G2 D3 G3 B3 D4') },
  { id: 'seven', group: 'Guitar', label: 'Guitar, 7 strings', strings: tune('B1 E2 A2 D3 G3 B3 E4') },
  { id: 'bass', group: 'Bass', label: 'Bass, 4 strings', strings: tune('E1 A1 D2 G2') },
  { id: 'bass5', group: 'Bass', label: 'Bass, 5 strings', strings: tune('B0 E1 A1 D2 G2') },
  { id: 'ukulele', group: 'Other', label: 'Ukulele (G C E A)', strings: tune('G4 C4 E4 A4') },
  { id: 'violin', group: 'Other', label: 'Violin or mandolin (G D A E)', strings: tune('G3 D4 A4 E5') },
  { id: 'cello', group: 'Other', label: 'Cello (C G D A)', strings: tune('C2 G2 D3 A3') },
  { id: 'chromatic', group: 'Other', label: 'Any note (chromatic)', strings: [] },
]

/** The string whose note is nearest to a pitch, and the distance in cents. */
export function nearestString(hz: number, strings: readonly number[], a4 = 440): { index: number; cents: number } {
  let index = 0
  let cents = Infinity
  strings.forEach((m, i) => {
    const c = 1200 * Math.log2(hz / midiHz(m, a4))
    if (Math.abs(c) < Math.abs(cents)) {
      cents = c
      index = i
    }
  })
  return { index, cents }
}
