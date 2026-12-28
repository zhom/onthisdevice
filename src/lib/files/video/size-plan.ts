/** Works out the bitrates and the picture size for a video that must fit a file size. */

export interface VideoFacts {
  duration: number
  width: number
  height: number
  fps: number
  hasAudio: boolean
}

export interface SizePlan {
  videoKbps: number
  audioKbps: number
  audioChannels: 1 | 2
  width: number
  height: number
  fps: number
  /** Bits for each pixel of each frame. Below 0.05, H.264 shows blocks in motion. */
  density: number
}

export interface PlanWish {
  targetBytes: number
  keepAudio: boolean
  /** Short side of the picture in pixels, or 0 to let the plan choose. */
  shortSide: number
}

export type PlanResult = { ok: true; plan: SizePlan } | { ok: false; reason: 'too-long'; maxSeconds: number }

export const SIDES = [2160, 1440, 1080, 720, 540, 480, 360, 240] as const

const GOOD_DENSITY = 0.055
/** The least that still shows what happens: 240p at 15 pictures per second. */
const MIN_VIDEO_KBPS = 45
/** Index tables of an MP4 file, for each second of video. */
const CONTAINER_KBPS = 4

const even = (n: number): number => Math.max(2, Math.round(n / 2) * 2)

function audioFor(totalKbps: number): { kbps: number; channels: 1 | 2 } {
  if (totalKbps > 1500) return { kbps: 128, channels: 2 }
  if (totalKbps > 700) return { kbps: 96, channels: 2 }
  if (totalKbps > 350) return { kbps: 64, channels: 2 }
  if (totalKbps > 180) return { kbps: 48, channels: 1 }
  return { kbps: 32, channels: 1 }
}

export function planSize(video: VideoFacts, wish: PlanWish): PlanResult {
  const total = (wish.targetBytes * 8) / 1000 / video.duration
  const audio = video.hasAudio && wish.keepAudio ? audioFor(total) : { kbps: 0, channels: 2 as const }
  const videoKbps = total * 0.985 - audio.kbps - CONTAINER_KBPS
  if (videoKbps < MIN_VIDEO_KBPS) {
    const least = (MIN_VIDEO_KBPS + CONTAINER_KBPS + (video.hasAudio && wish.keepAudio ? 32 : 0)) / 0.985
    return { ok: false, reason: 'too-long', maxSeconds: Math.floor((wish.targetBytes * 8) / 1000 / least) }
  }
  const short = Math.min(video.width, video.height)
  const at = (side: number, fps: number) => {
    const scale = Math.min(1, side / short)
    const width = even(video.width * scale)
    const height = even(video.height * scale)
    return { width, height, fps, density: (videoKbps * 1000) / (width * height * fps) }
  }
  const sides = wish.shortSide > 0 ? [Math.min(wish.shortSide, short)] : [short, ...SIDES.filter((s) => s < short)]
  const slow = Math.min(30, video.fps)
  let size = at(sides[sides.length - 1], slow)
  for (const side of sides) {
    // Smooth motion is kept only when the picture stays at 720p or more.
    const full = at(side, video.fps)
    if (full.density >= GOOD_DENSITY && (side >= 720 || video.fps <= 30)) {
      size = full
      break
    }
    const half = at(side, slow)
    if (half.density >= GOOD_DENSITY) {
      size = half
      break
    }
  }
  if (size.density < 0.03 && size.fps > 15) size = at(Math.min(size.width, size.height), 15)
  return { ok: true, plan: { ...size, videoKbps, audioKbps: audio.kbps, audioChannels: audio.channels } }
}

export const ACCEPT_SHARE = 0.93
export const MAX_ROUNDS = 4

/**
 * The video bitrate for the next round, from what the last round weighed. Null means that the
 * last result is good: it fits and uses most of the space, or more bits did not make it larger.
 */
export function nextBitrate(target: number, size: number, audioBytes: number, kbps: number, previous: { size: number; kbps: number } | null): number | null {
  if (size <= target && size >= target * ACCEPT_SHARE) return null
  if (size <= target && previous && kbps > previous.kbps * 1.05 && size < previous.size * 1.03) return null
  const aim = target * 0.975 - audioBytes
  const got = Math.max(1, size - audioBytes)
  const factor = Math.min(2.5, Math.max(0.25, aim / got))
  return kbps * factor
}
