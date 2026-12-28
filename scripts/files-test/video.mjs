import { nextBitrate, planSize } from '../../src/lib/files/video/size-plan.ts'

const MB = 1_000_000
const hd = { duration: 60, width: 1920, height: 1080, fps: 30, hasAudio: true }
const wish = { targetBytes: 25 * MB, keepAudio: true, shortSide: 0 }

export function run(t) {
  let p = planSize(hd, wish).plan
  t.eq('one minute in 25 MB', [p.width, p.height, p.fps, p.audioKbps], [1280, 720, 30, 128])
  const bytes = ((p.videoKbps + p.audioKbps) * 1000 * 60) / 8
  t.check('budget is under the target', bytes < 25 * MB && bytes > 24 * MB, String(bytes))
  p = planSize({ ...hd, width: 1080, height: 1920 }, { ...wish, targetBytes: 8 * MB }).plan
  t.eq('portrait keeps its shape', [p.width < p.height, p.width % 2, p.height % 2], [true, 0, 0])
  p = planSize({ ...hd, fps: 60 }, { ...wish, targetBytes: 100 * MB }).plan
  t.eq('60 fps stays with room', [p.height, p.fps], [1080, 60])
  p = planSize({ ...hd, fps: 60 }, { ...wish, targetBytes: 8 * MB }).plan
  t.eq('60 fps goes to 30 when tight', p.fps, 30)
  p = planSize({ ...hd, width: 320, height: 240 }, wish).plan
  t.eq('never larger than the source', [p.width, p.height], [320, 240])
  t.eq('chosen side', planSize(hd, { ...wish, shortSide: 360 }).plan.height, 360)
  t.eq('no sound', planSize(hd, { ...wish, keepAudio: false }).plan.audioKbps, 0)
  const long = planSize({ ...hd, duration: 3600 }, { ...wish, targetBytes: 8 * MB })
  t.eq('too long', [long.ok, long.maxSeconds > 700 && long.maxSeconds < 900], [false, true])
  t.eq('the limit fits', planSize({ ...hd, duration: long.maxSeconds - 1 }, { ...wish, targetBytes: 8 * MB }).ok, true)

  t.eq('good result ends', nextBitrate(10 * MB, 9.7 * MB, 0, 1000, null), null)
  t.near('too large goes down', nextBitrate(10 * MB, 13 * MB, 1 * MB, 1000, null), 729, 1)
  t.near('too small goes up', nextBitrate(10 * MB, 5 * MB, 0, 1000, null), 1950, 1)
  t.eq('more bits do not help', nextBitrate(10 * MB, 5.05 * MB, 0, 2000, { size: 5 * MB, kbps: 1000 }), null)
}
