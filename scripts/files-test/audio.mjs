import { LoudnessMeter, SpanCutter, autoThreshold, keptSpans, lengthOf } from '../../src/lib/files/audio/silence.ts'
import { frameCount, frameName, frameTimes } from '../../src/lib/files/video/frame-times.ts'
import { soundtrackJob } from '../../src/lib/files/video/soundtrack.ts'

const RATE = 8000
/** Parts of [seconds, amplitude] as a sine. */
const sound = (parts) => {
  const out = []
  for (const [seconds, amp] of parts) for (let i = 0; i < seconds * RATE; i++) out.push(amp * Math.sin((2 * Math.PI * 440 * out.length) / RATE))
  return Float32Array.from(out)
}
const round = (spans) => spans.map((s) => [Number(s.start.toFixed(2)), Number(s.end.toFixed(2))])

export function run(t) {
  const data = sound([[1, 0], [1, 0.5], [2, 0.001], [1, 0.5], [0.2, 0.001], [1, 0.5], [1, 0.001]])
  const meter = new LoudnessMeter(RATE)
  for (let i = 0; i < data.length; i += 777) meter.add([data.subarray(i, i + 777)])
  const levels = meter.finish()
  t.eq('steps', levels.length, 720)
  t.near('level of a sine', levels[150], 20 * Math.log10(0.5 / Math.SQRT2), 0.3)
  const auto = autoThreshold(levels)
  t.check('threshold between noise and speech', auto > -60 && auto < -15, String(auto))
  const settings = { thresholdDb: auto, minSilence: 0.5, keep: 0.1 }
  const spans = keptSpans(levels, settings)
  t.eq('kept parts', round(spans), [[0.9, 2.1], [3.9, 6.3]])
  t.near('kept length', lengthOf(spans), 3.6, 0.001)
  t.eq('short pause goes with a short limit', round(keptSpans(levels, { ...settings, minSilence: 0.15, keep: 0.05 })), [[0.95, 2.05], [3.95, 5.05], [5.15, 6.25]])
  t.eq('no silence keeps all', round(keptSpans(levels, { ...settings, thresholdDb: -200 })), [[0, 7.2]])
  t.eq('all silence keeps nothing', keptSpans(Array(100).fill(-90), settings), [])
  const music = Array.from({ length: 1000 }, (_, i) => -20 + (i % 3))
  t.eq('steady music is not cut', round(keptSpans(music, { ...settings, thresholdDb: autoThreshold(music) })), [[0, 10]])

  const cutter = new SpanCutter(spans, RATE, 7.2)
  const pieces = []
  for (let i = 0; i < data.length; i += 1000) {
    const p = cutter.take([data.subarray(i, i + 1000)])
    if (p) pieces.push(...p[0])
  }
  t.eq('cut length', pieces.length, Math.round(3.6 * RATE))
  t.near('sound is the same', pieces[Math.round(0.6 * RATE)], data[Math.round(1.5 * RATE)], 1e-6)
  const ones = new SpanCutter([{ start: 0, end: 0.5 }, { start: 0.7, end: 1 }], RATE, 1).take([new Float32Array(RATE).fill(1)])[0]
  t.eq('fades only at cuts', [ones[0], ones[ones.length - 1], ones[4000] === 0, ones[3999] < 0.1], [1, 1, true, true])

  t.eq('times by interval', frameTimes({ type: 'interval', seconds: 2, start: 0, end: 10 }, 10), [0, 2, 4, 6, 8])
  t.eq('times by count', frameTimes({ type: 'count', count: 2, start: 2, end: 4 }, 10), [2.5, 3.5])
  t.eq('all frames count', frameCount({ type: 'all', start: 1, end: 3 }, 10, 25), 50)
  t.eq('frame name', frameName('clip', '004', 72.48, 'jpg'), 'clip-004-01m12s480.jpg')
  t.eq('frame name with hours', frameName('clip', null, 3661.5, 'png'), 'clip-1h01m01s500.png')

  const base = { mode: 'replace', newVolume: 100, oldVolume: 100, skip: 0, startAt: 0, loop: false, fadeOut: 0 }
  let job = soundtrackJob({ duration: 12.5, videoCodec: 'h264', hasAudio: true }, base, 'v.mp4', 'a.mp3')
  t.check('copies h264', job.copiesPicture && job.args.join(' ').includes('-c:v copy') && job.ext === 'mp4')
  t.check('replace ignores the old sound', !job.args.join(' ').includes('0:a'))
  job = soundtrackJob({ duration: 12.5, videoCodec: 'vp9', hasAudio: true }, { ...base, mode: 'mix', oldVolume: 30, startAt: 2, skip: 5, loop: true, fadeOut: 3 }, 'v.webm', 'a.mp3')
  const line = job.args.join(' ')
  t.check('mix', line.includes('[0:a:0]volume=0.3') && line.includes('adelay=2000:all=1') && line.includes('afade=t=out:st=9.5:d=3') && line.includes('-stream_loop -1 -ss 5 -i a.mp3') && job.ext === 'webm', line)
  t.check('mix without old sound', !soundtrackJob({ duration: 5, videoCodec: 'wmv2', hasAudio: false }, { ...base, mode: 'mix' }, 'v', 'a').args.join(' ').includes('amix'))
}
