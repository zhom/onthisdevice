import type { Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'

export const tools: Tool[] = [
  {
    slug: 'add-audio-to-video',
    title: 'Add Audio to Video',
    h1: 'Add music or a voice to a video',
    description: 'Put a song, a voice-over or a new sound track on a video. Replace the old sound or mix both, set the volumes and keep the picture quality.',
    keywords: ['add music to video', 'add sound to video', 'merge audio and video', 'replace audio in video', 'put song on video', 'add voice over to video', 'combine mp3 and mp4', 'add background music to video', 'change audio of video'],
    category: 'media',
    icon: 'Music',
    popular: true,
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi', 'mp3', 'wav', 'm4a'],
    faqs: [
      { q: 'Does the video lose quality?', a: 'No. The video track of MP4, MOV, MKV and WebM files is copied as it is. Only the sound is encoded.' },
      { q: 'Can I keep the original sound?', a: 'Yes. Choose to play the new sound under or over the old one, and set a volume for each.' },
      { q: 'What if the song is shorter than the video?', a: 'It repeats until the video ends. Turn that off to have silence after the song.' },
      { q: 'Can I start the song in the middle?', a: 'Yes. Under More options, set how many seconds to skip in the audio file and when it starts in the video.' },
      { q: 'May I use any song?', a: 'For a private video, yes. Before you publish it, check the license of the music. Platforms often mute or block videos with protected songs.' },
    ],
    related: ['mute-video', 'extract-audio-from-video', 'merge-videos', 'trim-audio', 'volume-booster'],
    updated: UPDATED,
  },
  {
    slug: 'extract-frames-from-video',
    title: 'Extract Frames from Video',
    h1: 'Extract frames from a video as images',
    description: 'Save one exact frame of a video, one every few seconds or all of them as JPG or PNG in full size, and download the series as a ZIP.',
    keywords: ['video to images', 'video to jpg', 'mp4 to jpg', 'save frame from video', 'video frame extractor', 'video screenshot', 'mp4 to png', 'get still image from video', 'video to image sequence', 'capture frame from video'],
    category: 'media',
    icon: 'Images',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'm4v'],
    faqs: [
      { q: 'What size do the pictures have?', a: 'The full size of the video, for example 1920 × 1080 for a Full HD video or 3840 × 2160 for 4K.' },
      { q: 'Can I get every frame?', a: 'Yes. Choose Every frame and a part of the video. One minute at 30 frames per second gives 1,800 pictures, so short parts work best.' },
      { q: 'Are the times exact?', a: 'Yes. The page decodes the frame that the video shows at that time. It does not jump to the nearest key frame.' },
      { q: 'Which videos work?', a: 'MP4, MOV, WebM, MKV and TS files with a codec that your browser can decode. H.264, VP9 and AV1 work in all current browsers on most devices.' },
    ],
    related: ['video-to-gif', 'trim-video', 'photo-collage-maker', 'image-upscaler', 'images-to-gif'],
    updated: UPDATED,
  },
  {
    slug: 'remove-silence-from-audio',
    title: 'Remove Silence from Audio',
    h1: 'Remove silence from a recording',
    description: 'Cut long pauses out of a podcast, lecture or voice memo. The page finds the noise level by itself and shows every cut before you save.',
    keywords: ['silence remover', 'cut silence from audio', 'remove pauses from audio', 'trim silence mp3', 'podcast silence remover', 'truncate silence online', 'delete dead air', 'remove gaps from recording', 'auto cut silence', 'voice memo silence remover'],
    category: 'media',
    icon: 'ScissorsLineDashed',
    accepts: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac', 'mp4', 'mov', 'webm'],
    faqs: [
      { q: 'How does it know what silence is?', a: 'It compares the quietest and the loudest parts of your recording and puts the threshold between them. You can move it, and the picture shows the result at once.' },
      { q: 'Will it cut into words?', a: 'It keeps 0.15 seconds of the pause on each side. If a soft ending is missing, lower the threshold or keep a longer pause.' },
      { q: 'How long can the recording be?', a: 'Several hours. The page reads the sound in small pieces. For results longer than about two hours in stereo, save as WAV.' },
      { q: 'Does it work with video files?', a: 'It reads the sound of a video and saves an audio file. The picture is not part of the result.' },
    ],
    related: ['trim-audio', 'remove-background-noise', 'audio-speed-changer', 'normalize-audio', 'audio-to-text'],
    updated: UPDATED,
  },
]
