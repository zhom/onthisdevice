/** Web Audio helpers shared by the sound tests, the clocks and the sound tools. */

type Ctor = typeof AudioContext

export function newAudioContext(options?: AudioContextOptions): AudioContext {
  const C: Ctor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext
  if (!C) throw new Error('This browser has no Web Audio support.')
  return new C(options)
}

/** Change a gain without a click. */
export function glide(param: AudioParam, value: number, ctx: BaseAudioContext, seconds = 0.03): void {
  const t = ctx.currentTime
  param.cancelScheduledValues(t)
  param.setValueAtTime(param.value, t)
  param.linearRampToValueAtTime(value, t + seconds)
}

export type ChimeId = 'bell' | 'beep' | 'digital' | 'soft'

export const CHIMES: { value: ChimeId; label: string }[] = [
  { value: 'bell', label: 'Bell' },
  { value: 'beep', label: 'Beeps' },
  { value: 'digital', label: 'Digital alarm' },
  { value: 'soft', label: 'Soft rise' },
]

interface Note {
  at: number
  hz: number
  len: number
  type: OscillatorType
  gain: number
}

function notes(id: ChimeId): Note[] {
  switch (id) {
    case 'bell':
      return [
        { at: 0, hz: 880, len: 1.8, type: 'sine', gain: 0.6 },
        { at: 0, hz: 1318.5, len: 1.3, type: 'sine', gain: 0.25 },
        { at: 0, hz: 2430, len: 0.7, type: 'sine', gain: 0.15 },
      ]
    case 'beep':
      return [0, 0.25, 0.5].map((at) => ({ at, hz: 988, len: 0.16, type: 'sine', gain: 0.8 }))
    case 'digital':
      return [0, 0.12, 0.24, 0.36].map((at) => ({ at, hz: 2093, len: 0.07, type: 'square', gain: 0.35 }))
    case 'soft':
      return [523.25, 659.25, 783.99, 1046.5].map((hz, i) => ({ at: i * 0.22, hz, len: 0.9, type: 'triangle', gain: 0.5 }))
  }
}

/** Play one chime at `when` on the audio clock. Returns its length in seconds. */
export function playChime(ctx: BaseAudioContext, out: AudioNode, id: ChimeId, when = ctx.currentTime): number {
  let end = 0
  for (const n of notes(id)) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = n.type
    osc.frequency.value = n.hz
    const t = when + n.at
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(n.gain, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0008, t + n.len)
    osc.connect(g).connect(out)
    osc.start(t)
    osc.stop(t + n.len + 0.02)
    osc.onended = () => {
      osc.disconnect()
      g.disconnect()
    }
    end = Math.max(end, n.at + n.len)
  }
  return end
}
