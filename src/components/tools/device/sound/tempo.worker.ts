import { onsetEnvelope, tempoOf } from './signal'

/** Finds the tempo of one channel of sound. Posts progress from 0 to 1 and then the result. */
self.onmessage = (e: MessageEvent<{ data: Float32Array; rate: number }>) => {
  const { data, rate } = e.data
  // Two minutes from the middle are enough, and an intro without drums does not disturb.
  const most = rate * 120
  const from = data.length > most ? Math.floor((data.length - most) / 2) : 0
  const to = Math.min(data.length, from + most)
  const parts = 20
  // Whole hops per part, so the parts join without a gap.
  const hop = rate / 200
  const hops = Math.floor((to - from) / hop)
  const env = new Float32Array(hops)
  for (let p = 0; p < parts; p++) {
    const a = Math.floor((hops * p) / parts)
    const b = Math.floor((hops * (p + 1)) / parts)
    // Start early so that the filters are steady.
    const lead = Math.min(a, 20)
    const chunk = onsetEnvelope(data, rate, Math.round(from + (a - lead) * hop), Math.round(from + b * hop))
    env.set(chunk.subarray(lead, lead + b - a), a)
    self.postMessage({ progress: ((p + 1) / parts) * 0.9 })
  }
  const tempo = tempoOf(env)
  // A picture of the beats for the page: the strongest onset per column.
  self.postMessage({ progress: 1, done: true, tempo, env, start: from / rate })
}
