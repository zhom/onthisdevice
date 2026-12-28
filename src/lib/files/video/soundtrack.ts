/** The FFmpeg command that puts an audio file on a video. The picture is copied when the container can hold it. */

export interface VideoStreams {
  duration: number
  videoCodec: string | null
  hasAudio: boolean
}

export interface SoundtrackSettings {
  /** 'replace' drops the sound of the video. 'mix' keeps it under the new sound. */
  mode: 'replace' | 'mix'
  /** Percent, 0 to 200. */
  newVolume: number
  oldVolume: number
  /** Seconds of the audio file to leave out at its start. */
  skip: number
  /** Second of the video where the new sound starts. */
  startAt: number
  loop: boolean
  /** Seconds. */
  fadeOut: number
}

export interface SoundtrackJob {
  args: string[]
  output: string
  mime: string
  ext: string
  copiesPicture: boolean
}

const IN_MP4 = new Set(['h264', 'hevc', 'mpeg4', 'av1'])
const IN_WEBM = new Set(['vp8', 'vp9'])

const n = (value: number): string => String(Number(value.toFixed(3)))

export function soundtrackJob(video: VideoStreams, s: SoundtrackSettings, videoFile: string, audioFile: string): SoundtrackJob {
  const codec = video.videoCodec ?? ''
  const webm = IN_WEBM.has(codec)
  const copiesPicture = webm || IN_MP4.has(codec)
  const length = video.duration
  const startAt = Math.min(Math.max(0, s.startAt), length)
  const filters = [`volume=${n(s.newVolume / 100)}`]
  if (startAt > 0) filters.push(`adelay=${Math.round(startAt * 1000)}:all=1`)
  // Silence after the end of the music, then a cut at the end of the video.
  filters.push('apad', `atrim=0:${n(length)}`)
  if (s.fadeOut > 0) filters.push(`afade=t=out:st=${n(Math.max(0, length - s.fadeOut))}:d=${n(Math.min(s.fadeOut, length))}`)
  const mixes = s.mode === 'mix' && video.hasAudio
  const added = `[1:a:0]${filters.join(',')}`
  const graph = mixes ? `${added}[new];[0:a:0]volume=${n(s.oldVolume / 100)},apad,atrim=0:${n(length)}[old];[old][new]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.97:level=disabled[out]` : `${added}[out]`
  const output = webm ? 'output.webm' : 'output.mp4'
  return {
    args: [
      '-i',
      videoFile,
      ...(s.loop ? ['-stream_loop', '-1'] : []),
      ...(s.skip > 0 ? ['-ss', n(s.skip)] : []),
      '-i',
      audioFile,
      '-filter_complex',
      graph,
      '-map',
      '0:v:0',
      '-map',
      '[out]',
      ...(copiesPicture ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p']),
      ...(webm ? ['-c:a', 'libvorbis', '-q:a', '5'] : ['-c:a', 'aac', '-b:a', '192k']),
      '-t',
      n(length),
      ...(webm ? [] : ['-movflags', '+faststart']),
      output,
    ],
    output,
    mime: webm ? 'video/webm' : 'video/mp4',
    ext: webm ? 'webm' : 'mp4',
    copiesPicture,
  }
}
