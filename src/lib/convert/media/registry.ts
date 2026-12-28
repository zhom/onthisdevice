/** Registry entries for the audio and video pair pages. */
import type { Faq, Tool } from '@/lib/tools/types'
import { fitDescription } from '@/lib/convert/units/registry'
import { MEDIA, MEDIA_PAIRS, type MediaPairSpec } from './formats'
import { isAudioTarget } from './plan'

const FAST = new Set(['mp4', 'mov', 'mkv', 'webm'])

function faqs(p: MediaPairSpec): Faq[] {
  const A = MEDIA[p.from].label
  const B = MEDIA[p.to].label
  const audioOut = isAudioTarget(p.to)
  const out: Faq[] = []
  if (p.to === 'gif') {
    out.push({
      q: 'How do I keep the GIF small?',
      a: 'Use a short clip, a width of 480 px or less and 10 to 12 frames per second. A 5-second clip at 480 px is usually 1 to 4 MB.',
    })
  } else if (MEDIA[p.from].kind === 'video' && audioOut) {
    out.push({
      q: `Is the video in the ${A} file converted too?`,
      a: `No. Only the sound is read and written as ${B}, so it takes seconds.`,
    })
  } else if (!audioOut) {
    out.push({
      q: `Does converting ${A} to ${B} lose quality?`,
      a: `Not when the video and sound can be copied: the page checks the file and copies what ${B} can hold. Anything else is encoded again and loses a little quality, which the Quality setting controls.`,
    })
  } else {
    const lossless = ['wav', 'flac', 'aiff'].includes(p.to)
    out.push({
      q: `Does converting ${A} to ${B} lose quality?`,
      a: lossless
        ? `No. ${B} is lossless. It cannot bring back detail that a lossy source already lost.`
        : `Yes, a little. At the default ${p.to === 'opus' ? '128' : '192'} kbps most listeners hear no difference.`,
    })
  }
  out.push({
    q: 'How long does it take?',
    a: FAST.has(p.to)
      ? `A copy takes seconds. A full encode takes from a fraction of the length of the video to a few times its length. The FFmpeg engine, if needed, is a 10 MB download the first time.`
      : audioOut
        ? 'A 5-minute song takes a few seconds. The first run also downloads the FFmpeg engine (10 MB).'
        : 'From a fraction of the length of the video to a few times its length, depending on the resolution and your processor. A smaller size is faster.',
  })
  out.push({
    q: 'Is my file uploaded?',
    a: 'No. The conversion runs in this browser tab.',
  })
  out.push({
    q: 'Is there a file size limit?',
    a: 'The browser gives the engine at most about 2 GB of memory, so very long or large videos can fail. Trim them first, or choose a smaller size.',
  })
  return out
}

function description(p: MediaPairSpec): string {
  const A = MEDIA[p.from].label
  const B = MEDIA[p.to].label
  return fitDescription([
    `Convert ${A} to ${B} in your browser. ${p.note} Set the quality and the part to convert.`,
    `Convert ${A} to ${B} in your browser. ${p.note}`,
    `Convert ${A} to ${B}. ${p.note}`,
    `Convert ${A} files to ${B} in your browser. Video and sound that fit the new format are copied without re-encoding.`,
  ])
}

export const mediaTools: Tool[] = MEDIA_PAIRS.map((p) => {
  const A = MEDIA[p.from].label
  const B = MEDIA[p.to].label
  const reverse = MEDIA_PAIRS.find((x) => x.from === p.to && x.to === p.from)?.slug
  const siblings = MEDIA_PAIRS.filter((x) => x.slug !== p.slug && (x.from === p.from || x.to === p.to)).map((x) => x.slug)
  const audioOut = isAudioTarget(p.to)
  return {
    slug: p.slug,
    title: `${A} to ${B}`,
    h1: `Convert ${A} to ${B}`,
    description: description(p),
    keywords: [`${A.toLowerCase()} to ${B.toLowerCase()} converter`, `convert ${A.toLowerCase()} to ${B.toLowerCase()}`, ...p.keywords],
    category: 'media',
    icon: p.to === 'gif' ? 'ImagePlay' : audioOut ? 'AudioLines' : 'Film',
    accepts: MEDIA[p.from].ext,
    faqs: faqs(p),
    related: [...(reverse ? [reverse] : []), ...siblings.slice(0, 4), audioOut ? 'audio-converter' : 'video-converter'],
    updated: '2026-11-07',
  }
})
