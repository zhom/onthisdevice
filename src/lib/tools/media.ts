import type { Tool } from './types'

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  {
    slug: 'video-converter',
    title: 'Video Converter',
    h1: 'Convert video files in your browser',
    description:
      'Convert MP4, WebM, MKV, MOV and AVI files to MP4 (H.264), WebM (VP8) or GIF. Choose the quality and the resolution, and preview the result.',
    keywords: [
      'convert video',
      'mkv to mp4',
      'mov to mp4',
      'avi to mp4',
      'webm to mp4',
      'video file converter',
      'free video converter',
    ],
    category: 'media',
    icon: 'FileVideo',
    popular: true,
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'Is my video uploaded anywhere?',
        a: 'No. The FFmpeg engine runs in this tab, and your own processor converts the file.',
      },
      {
        q: 'Why does the first conversion pause before starting?',
        a: 'It downloads the FFmpeg engine (10 MB). This happens once, and all video and audio tools on this site then use it.',
      },
      {
        q: 'Which output should I pick, MP4 or WebM?',
        a: 'MP4. It plays on almost every device and encodes fastest. Choose WebM only when a site or player asks for it.',
      },
      {
        q: 'How big a file can I convert?',
        a: 'Files up to about 500 MB work well. The browser allows about 2 GB of memory for the input and the output together, so trim larger files first.',
      },
      {
        q: 'What does the CRF quality setting do?',
        a: 'It sets the quality. A lower number gives better quality and a larger file. 18 looks the same as the source, 23 is the default, and 28 is visibly compressed.',
      },
    ],
    related: ['compress-video', 'video-to-mp3', 'resize-video', 'video-to-gif', 'trim-video'],
    updated: UPDATED,
  },
  {
    slug: 'video-to-mp3',
    title: 'Video to MP3',
    h1: 'Convert video to MP3',
    description:
      'Convert video to MP3: extract the sound of a video and save it as an MP3 at 96, 192 or 320 kbps. Trim it first if you need only a part.',
    keywords: [
      'mp4 to mp3',
      'video to audio',
      'extract mp3 from video',
      'mov to mp3',
      'youtube video to mp3 file',
      'convert video to mp3',
    ],
    category: 'media',
    icon: 'Music',
    popular: true,
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'Which bitrate should I choose?',
        a: '192 kbps, the default, suits most music. Use 320 kbps for the best MP3 quality, and 96 kbps for speech: a one-hour talk is then about 43 MB.',
      },
      {
        q: 'Can I export only part of the video?',
        a: 'Yes. Turn on "Trim before extracting" and drag the two handles, or type the times.',
      },
      {
        q: 'Does converting to MP3 lose quality?',
        a: 'Yes, a little, because the sound in a video is already compressed. For an identical copy, use Extract Audio from Video.',
      },
      {
        q: 'What happens if the video has no sound?',
        a: 'The tool shows an error and gives you no file.',
      },
    ],
    related: ['extract-audio-from-video', 'audio-converter', 'trim-audio', 'video-converter'],
    updated: UPDATED,
  },
  {
    slug: 'video-to-gif',
    title: 'Video to GIF',
    h1: 'Convert video to an animated GIF',
    description:
      'Convert video to GIF: choose the part of the clip, the frame rate and the width. A two-pass palette keeps the colors accurate.',
    keywords: [
      'mp4 to gif',
      'gif maker',
      'video to gif converter',
      'make a gif from video',
      'mov to gif',
      'animated gif from video',
    ],
    category: 'media',
    icon: 'ImagePlay',
    popular: true,
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'What is the two-pass palette and why does it matter?',
        a: 'A GIF has at most 256 colors per frame. The first pass picks them from your clip, and the second pass applies them. Skin tones and gradients look much better this way.',
      },
      {
        q: 'Why is my GIF so much bigger than the video?',
        a: 'A GIF stores each frame almost completely. To keep it small, use 10–12 fps, a width of 480 px and a few seconds.',
      },
      {
        q: 'Which dithering option should I use?',
        a: 'Sierra2 4A suits most clips. Bayer compresses well for flat graphics. Without dithering, the file is smallest and has visible color bands.',
      },
      {
        q: 'Can I make the GIF play only once?',
        a: 'Yes. Set Looping to "Play once" under advanced options.',
      },
    ],
    related: ['video-converter', 'trim-video', 'compress-video', 'resize-video'],
    updated: UPDATED,
  },
  {
    slug: 'compress-video',
    title: 'Compress Video',
    h1: 'Compress a video file',
    description:
      'Compress MP4, MOV, MKV or WebM video with H.264. Choose the quality and resolution, and see an estimated size before you start.',
    keywords: [
      'reduce video size',
      'make video smaller',
      'video compressor',
      'compress mp4',
      'shrink video file',
      'reduce mb of video',
    ],
    category: 'media',
    icon: 'Shrink',
    popular: true,
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'How much smaller will my file get?',
        a: 'A phone recording often gets 60–80% smaller at CRF 24 with no visible difference. A file that is already compressed gets little smaller.',
      },
      {
        q: 'Should I lower the resolution or raise the CRF?',
        a: 'Lower the resolution. From 1080p to 720p, the video has 56% fewer pixels, which usually saves more than several CRF steps.',
      },
      {
        q: 'Why is the estimated size not exact?',
        a: 'The size depends on how much moves in the video. The estimate assumes typical motion at 30 fps.',
      },
      {
        q: 'Does compressing twice make things worse?',
        a: 'Yes. Each time removes detail, so always start from the original file.',
      },
    ],
    related: ['video-converter', 'resize-video', 'trim-video', 'compress-image'],
    updated: UPDATED,
  },
  {
    slug: 'trim-video',
    title: 'Trim Video',
    h1: 'Trim and cut a video',
    description:
      'Trim a video with a slider and a preview. Cut without quality loss at the nearest keyframe, or choose an exact frame with a re-encode.',
    keywords: [
      'cut video',
      'video trimmer',
      'crop video length',
      'shorten video',
      'split video',
      'cut mp4 online',
    ],
    category: 'media',
    icon: 'Scissors',
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'What is the difference between lossless and frame-exact mode?',
        a: 'Lossless copies the video, so the quality does not change and it takes seconds, but the clip can start a second or two early. Frame-exact encodes the clip again, takes longer and loses a little quality.',
      },
      {
        q: 'Why does my lossless clip start earlier than I asked?',
        a: 'A copied clip must start at a keyframe, and the nearest one is before your point. Use frame-exact mode when the first frame matters.',
      },
      {
        q: 'How do I set the handles precisely?',
        a: 'Play the video, pause and press "Set here", or type a time such as 1:23.50. When a handle is selected, the arrow keys move it.',
      },
      {
        q: 'Can I keep the original format?',
        a: 'Yes, in lossless mode: MP4 stays MP4, MKV stays MKV. Frame-exact mode gives an MP4.',
      },
    ],
    related: ['video-converter', 'compress-video', 'mute-video', 'trim-audio', 'video-to-gif'],
    updated: UPDATED,
  },
  {
    slug: 'mute-video',
    title: 'Mute Video',
    h1: 'Remove the audio from a video',
    description:
      'Mute a video by removing its audio track. The video is copied without re-encoding, so the picture is unchanged and it takes seconds.',
    keywords: [
      'remove audio from video',
      'silence video',
      'strip sound from mp4',
      'delete audio track',
      'mute mp4',
    ],
    category: 'media',
    icon: 'VolumeX',
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'Does muting reduce the video quality?',
        a: 'No. Only the sound is removed, and the video is copied unchanged.',
      },
      {
        q: 'How much smaller does the file get?',
        a: 'Usually 1–2 MB per minute for AAC at 128–192 kbps.',
      },
      {
        q: 'Can I remove the metadata too?',
        a: 'Yes. "Also strip metadata" clears titles, comments, dates and GPS tags.',
      },
      {
        q: 'What if the muted file will not play?',
        a: 'Turn on "Re-encode instead of copying". You get a standard H.264 MP4 that plays everywhere.',
      },
    ],
    related: ['extract-audio-from-video', 'trim-video', 'compress-video', 'video-converter'],
    updated: UPDATED,
  },
  {
    slug: 'audio-converter',
    title: 'Audio Converter',
    h1: 'Convert audio files',
    description:
      'Convert MP3, WAV, OGG, M4A and FLAC files. Set the bitrate, sample rate and channels, and even out the loudness of voice recordings.',
    keywords: [
      'mp3 converter',
      'wav to mp3',
      'flac to mp3',
      'm4a to mp3',
      'ogg converter',
      'convert audio format',
      'audio file converter',
    ],
    category: 'media',
    icon: 'AudioLines',
    accepts: ['mp3', 'wav', 'ogg', 'oga', 'opus', 'm4a', 'aac', 'flac', 'wma', 'aiff'],
    faqs: [
      {
        q: 'Which format should I convert to?',
        a: 'MP3 plays on almost every device. M4A (AAC) sounds better at the same bitrate. FLAC is lossless at about half the size of WAV, and WAV suits programs that need raw audio.',
      },
      {
        q: 'Does converting FLAC to MP3 lose quality?',
        a: 'Yes, because MP3 removes detail. MP3 to FLAC does not bring it back and only makes the file larger.',
      },
      {
        q: 'What does loudness normalization do?',
        a: 'It sets the level to −16 LUFS (EBU R128), which most podcast platforms expect. Use it for voice recordings. Leave it off for mastered music.',
      },
      {
        q: 'Can I use a video file?',
        a: 'Yes. Drop an MP4, MOV or MKV, and the tool converts only the sound.',
      },
    ],
    related: ['video-to-mp3', 'trim-audio', 'extract-audio-from-video', 'video-converter'],
    updated: UPDATED,
  },
  {
    slug: 'trim-audio',
    title: 'Trim Audio',
    h1: 'Trim and cut audio files',
    description:
      'Trim MP3, WAV, M4A, FLAC and OGG files with a slider or exact times. Cut without quality loss, or add a fade in and a fade out.',
    keywords: [
      'cut mp3',
      'audio trimmer',
      'mp3 cutter',
      'crop audio',
      'ringtone maker',
      'shorten audio file',
    ],
    category: 'media',
    icon: 'AudioWaveform',
    accepts: ['mp3', 'wav', 'ogg', 'oga', 'opus', 'm4a', 'aac', 'flac', 'wma', 'aiff'],
    faqs: [
      {
        q: 'Is the cut lossless?',
        a: 'In lossless mode, yes. An MP3 cut lands on the nearest frame, about 26 milliseconds, which you cannot hear.',
      },
      {
        q: 'How do I add a fade in or fade out?',
        a: 'Open "Fade in / fade out" and set the seconds. A fade needs a new encode, so the tool switches to that mode.',
      },
      {
        q: 'Can I make a phone ringtone with this?',
        a: 'Yes, or use the Ringtone Maker, which saves M4R for iPhone and MP3 for Android.',
      },
    ],
    related: ['audio-converter', 'video-to-mp3', 'trim-video', 'extract-audio-from-video'],
    updated: UPDATED,
  },
  {
    slug: 'extract-audio-from-video',
    title: 'Extract Audio from Video',
    h1: 'Extract the audio track from a video',
    description:
      'Extract the audio of a video without re-encoding: the AAC, Opus, MP3 or FLAC track is copied unchanged. Or convert it to another format.',
    keywords: [
      'extract audio',
      'rip audio from video',
      'video to m4a',
      'get sound from mp4',
      'save audio track',
      'demux audio',
    ],
    category: 'media',
    icon: 'FileAudio',
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'How is this different from the video-to-MP3 tool?',
        a: 'This tool can copy the sound without a new encode, so nothing is lost and it takes a second or two. Video to MP3 always makes an MP3.',
      },
      {
        q: 'What file will I get?',
        a: 'AAC becomes .m4a, Opus and Vorbis become .ogg, MP3 stays .mp3 and FLAC stays .flac.',
      },
      {
        q: 'What if the format cannot be copied?',
        a: 'The tool converts the track to the format you chose and tells you.',
      },
      {
        q: 'Can I extract from an MKV or an AVI?',
        a: 'Yes, and from MOV, WebM, MPEG and more. If your browser cannot play the file, there is no preview, but the extraction works.',
      },
    ],
    related: ['video-to-mp3', 'audio-converter', 'mute-video', 'trim-audio'],
    updated: UPDATED,
  },
  {
    slug: 'resize-video',
    title: 'Resize Video',
    h1: 'Resize and rescale a video',
    description:
      'Resize a video to 1080p, 720p, 480p or a custom size. Keep the proportions, add bars, or crop the video to fit a new shape.',
    keywords: [
      'change video resolution',
      'scale video',
      'video resizer',
      '1080p to 720p',
      'resize mp4',
      'video aspect ratio',
    ],
    category: 'media',
    icon: 'Maximize2',
    accepts: ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v', 'mpg', 'mpeg', '3gp', 'ogv'],
    faqs: [
      {
        q: 'Should I letterbox or crop?',
        a: 'Bars keep the whole picture. Cropping fills the frame and cuts the sides, which suits a vertical clip with the subject in the center.',
      },
      {
        q: 'Can I upscale a video?',
        a: 'Yes, but it adds no detail.',
      },
      {
        q: 'Why are odd widths and heights adjusted?',
        a: 'H.264 and VP8 need an even width and height, so the tool rounds down.',
      },
      {
        q: 'Does resizing recompress the video?',
        a: 'Yes. For a result that looks the same as the source, choose CRF 18–21.',
      },
    ],
    related: ['compress-video', 'video-converter', 'trim-video', 'video-to-gif'],
    updated: UPDATED,
  },
]
