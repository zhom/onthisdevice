import type { Faq, Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'

const EXACT: Faq = { q: 'Is the file really below the limit?', a: 'Yes. The page weighs each result and gives you only a file that is at or below the size. One MB is counted as 1,000,000 bytes, the stricter of the two common ways.' }
const TIME: Faq = { q: 'How long does it take?', a: 'With the video chip of a laptop, a one-minute video takes about 10 to 30 seconds for both rounds. In a browser without H.264 encoding the page uses FFmpeg, which can take several minutes.' }
const FORMAT: Faq = { q: 'Which format do I get?', a: 'MP4 with H.264 video and AAC sound. It plays on phones, computers, TVs and inside chat apps.' }
const LOOK: Faq = { q: 'Why is the picture smaller than before?', a: 'There are not enough bits for the full size. The page picks the largest picture that stays clear at this file size. You can choose another one under More options.' }

export const tools: Tool[] = [
  {
    slug: 'compress-video-to-size',
    title: 'Compress Video to Size',
    h1: 'Compress a video to an exact file size',
    description: 'Make a video fit a file size limit such as 10, 25 or 100 MB. The page encodes, weighs the result and corrects it, so the file is never too large.',
    keywords: ['compress video to specific size', 'reduce video size to mb', 'video compressor target size', 'compress mp4 to size', 'make video smaller than', 'compress video for email', 'compress video for whatsapp', 'shrink video to 50mb', 'compress video to 16mb', 'video size reducer in mb'],
    category: 'media',
    icon: 'Target',
    popular: true,
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v'],
    faqs: [EXACT, LOOK, TIME, FORMAT],
    related: ['compress-video', 'compress-video-to-8mb', 'compress-video-to-10mb', 'compress-video-to-25mb', 'trim-video'],
    updated: UPDATED,
  },
  {
    slug: 'compress-video-to-8mb',
    title: 'Compress Video to 8 MB',
    h1: 'Compress a video to 8 MB',
    description: 'Shrink a video to 8 MB or less for a forum, a form or a chat with a small upload limit. The page picks the picture size and weighs the result.',
    keywords: ['compress video to 8mb', '8mb video compressor', 'video under 8mb', 'compress mp4 to 8mb', 'discord 8mb video', 'make video 8mb', 'reduce video to 8 mb', 'clip compressor 8mb'],
    category: 'media',
    icon: 'Target',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v'],
    faqs: [EXACT, { q: 'How long can the video be?', a: 'About 12 minutes at the lowest quality. For a clear 720p picture, keep it under 35 seconds, and one minute gives 540p.' }, FORMAT, TIME],
    related: ['compress-video-to-size', 'compress-video-to-10mb', 'compress-video-to-25mb', 'trim-video', 'compress-video'],
    updated: UPDATED,
  },
  {
    slug: 'compress-video-to-10mb',
    title: 'Compress Video to 10 MB',
    h1: 'Compress a video to 10 MB',
    description: 'Shrink a video to 10 MB or less so that it uploads to Discord and other apps. MP4 with H.264, checked against the limit before you download it.',
    keywords: ['compress video to 10mb', 'discord video compressor', '10mb video compressor', 'compress video for discord', 'video under 10mb', 'compress mp4 to 10mb', 'discord file too large', 'reduce video to 10 mb', 'game clip compressor'],
    category: 'media',
    icon: 'Target',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v'],
    faqs: [EXACT, { q: 'Does the video play inside Discord?', a: 'Yes. H.264 video with AAC sound in an MP4 file plays in the chat on every platform.' }, LOOK, TIME],
    related: ['compress-video-to-size', 'compress-video-to-8mb', 'compress-video-to-25mb', 'trim-video', 'video-to-gif'],
    updated: UPDATED,
  },
  {
    slug: 'compress-video-to-25mb',
    title: 'Compress Video to 25 MB',
    h1: 'Compress a video to 25 MB',
    description: 'Shrink a video to 25 MB or less for uploads and messages with that limit. The page picks the picture size, encodes twice and checks the result.',
    keywords: ['compress video to 25mb', '25mb video compressor', 'video under 25mb', 'compress video for gmail', 'compress mp4 to 25mb', 'reduce video to 25 mb', 'send large video by email', 'video too large for email'],
    category: 'media',
    icon: 'Target',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v'],
    faqs: [EXACT, { q: 'Can I send a 25 MB video with Gmail?', a: 'Often not. Mail adds about a third to an attachment, and the server of the receiver can have a lower limit. Choose 16 MB for email.' }, LOOK, TIME],
    related: ['compress-video-to-size', 'compress-video-to-10mb', 'compress-video', 'trim-video', 'resize-video'],
    updated: UPDATED,
  },
]
