import type { Tool } from './types'

/**
 * Round-2 batch `gif-audio`: the GIF workshop, the audio converter family, the
 * joiner, the voice recorder and the two device tests.
 *
 * Everything in here runs on the visitor's own hardware — FFmpeg compiled to
 * WebAssembly for the file work, `getUserMedia` + `MediaRecorder` for capture.
 * The three capture tools are the sharpest version of the whole product pitch:
 * every rival "mic test" and "webcam test" page streams your face or your voice
 * to a server in order to hand it back to you.
 */
export const tools: Tool[] = [
  /* ---------------------------------------------------------------- *
   * GIF
   * ---------------------------------------------------------------- */
  {
    slug: 'images-to-gif',
    title: 'GIF Maker',
    h1: 'GIF maker: turn images into an animated GIF',
    description:
      'Turn photos or frames into an animated GIF. Drag them into order, set a delay for each frame, choose the size and see a live preview.',
    keywords: [
      'gif maker',
      'images to gif',
      'photo to gif',
      'jpg to gif',
      'png to gif',
      'animated gif maker',
      'make a gif from pictures',
    ],
    category: 'media',
    icon: 'Images',
    accepts: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'],
    faqs: [
      {
        q: 'Can each frame have a different delay?',
        a: 'Yes. Each card has its own delay in milliseconds, rounded to 10 ms. The shortest is 20 ms, because browsers play shorter delays as 100 ms.',
      },
      {
        q: 'My images are different sizes. What happens?',
        a: 'All frames get the output size you set. Choose "fit inside" to add padding, "fill the frame" to crop, or "stretch" to change the proportions.',
      },
      {
        q: 'Why is my GIF so much bigger than the source photos?',
        a: 'A GIF stores every frame as a complete image. Ten 1 MB photos can become a 12 MB GIF. Half the width makes the file about 75% smaller.',
      },
      {
        q: 'How many images can I use?',
        a: 'Up to 200 frames. For more, a video is a better choice.',
      },
    ],
    related: ['compress-gif', 'split-gif', 'resize-gif', 'video-to-gif', 'gif-to-mp4'],
    updated: '2026-12-28',
  },
  {
    slug: 'compress-gif',
    title: 'Compress GIF',
    h1: 'Compress a GIF to a file size',
    description:
      'Compress a GIF to a KB or MB target. The tool tries lower settings until the file fits and keeps the best quality under the limit.',
    keywords: [
      'compress gif',
      'reduce gif size',
      'gif optimizer',
      'shrink gif',
      'gif under 8mb',
      'make gif smaller',
    ],
    category: 'media',
    icon: 'Gauge',
    accepts: ['gif'],
    faqs: [
      {
        q: 'How does it reach my target size?',
        a: 'It has a list of settings that lower resolution, frame rate and colors together. It tries them until it finds the best one that fits, usually in four encodes.',
      },
      {
        q: 'What target should I pick for Discord?',
        a: 'Discord accepts 10 MB on a free account, so use the 8 MB preset. A Discord emoji must be 128 px and under 256 KB, and Slack recommends under 128 KB for an emoji.',
      },
      {
        q: 'Why did the tool cut the frame rate as well as the size?',
        a: 'Every frame takes space, so 12 fps instead of 24 fps gives about half the file size. You will hardly see it in screen recordings and reaction clips.',
      },
      {
        q: 'What if it cannot reach my target?',
        a: 'Trim the clip first, or convert it to MP4, which is usually five to twenty times smaller. Chat apps and social networks play short muted MP4s.',
      },
    ],
    related: ['resize-gif', 'gif-to-mp4', 'split-gif', 'images-to-gif', 'video-to-gif'],
    updated: '2026-12-28',
  },
  {
    slug: 'resize-gif',
    title: 'Resize GIF',
    h1: 'Resize an animated GIF',
    description:
      'Resize a GIF to any width, such as 128 px for an emoji or 480 px for docs. The tool builds a new color palette, so small sizes stay clean.',
    keywords: [
      'resize gif',
      'gif resizer',
      'change gif size',
      'gif to 128px',
      'discord emoji gif',
      'scale gif',
    ],
    category: 'media',
    icon: 'Scaling',
    accepts: ['gif'],
    faqs: [
      {
        q: 'What size do Discord and Slack emoji need?',
        a: 'Discord: up to 128 × 128 px and under 256 KB. Slack: a square image under 128 KB with up to 50 frames. If the file is still too large, use Compress GIF next.',
      },
      {
        q: 'Why does resizing change the colors?',
        a: 'Scaling mixes neighboring pixels and makes new colors. The tool builds a new palette for them, so colors can change slightly.',
      },
      {
        q: 'Does resizing keep the animation and the loop setting?',
        a: 'Yes. Frame count, delays and looping stay the same.',
      },
      {
        q: 'Can I make a GIF larger?',
        a: 'Yes, but it adds no detail, and double the width gives about four times the file size.',
      },
    ],
    related: ['compress-gif', 'images-to-gif', 'split-gif', 'gif-to-mp4', 'resize-video'],
    updated: '2026-12-28',
  },
  {
    slug: 'split-gif',
    title: 'GIF to Frames',
    h1: 'Split a GIF into individual frames',
    description:
      'Split a GIF into frames: save each frame of an animation as a numbered PNG or JPEG in one ZIP, with a list of the frame delays.',
    keywords: [
      'gif to frames',
      'split gif',
      'gif to png',
      'extract gif frames',
      'gif frame extractor',
      'gif to jpg',
    ],
    category: 'media',
    icon: 'LayoutGrid',
    accepts: ['gif'],
    faqs: [
      {
        q: 'How do you know each frame’s delay?',
        a: 'It is stored in the GIF. The table shows it, and the ZIP has all delays in frame-delays.csv.',
      },
      {
        q: 'PNG or JPEG?',
        a: 'PNG is lossless and keeps transparency. JPEG gives smaller files for photos, but transparent pixels become black.',
      },
      {
        q: 'Can I rebuild the GIF afterward?',
        a: 'Yes. Add the PNGs to the GIF Maker in filename order and enter the delays from frame-delays.csv.',
      },
      {
        q: 'What is the frame limit?',
        a: '600 frames. For a longer GIF, choose "every 2nd frame" or higher to cover the whole animation.',
      },
    ],
    related: ['images-to-gif', 'compress-gif', 'resize-gif', 'video-to-gif', 'gif-to-mp4'],
    updated: '2026-12-28',
  },

  /* ---------------------------------------------------------------- *
   * Audio converters
   * ---------------------------------------------------------------- */
  {
    slug: 'm4a-to-mp3',
    title: 'M4A to MP3 Converter',
    h1: 'Convert M4A to MP3',
    description:
      'Convert M4A to MP3: voice memos, GarageBand exports and other AAC or ALAC audio. Convert up to 50 files at once and choose the bitrate.',
    keywords: [
      'm4a to mp3',
      'convert m4a',
      'voice memo to mp3',
      'apple audio to mp3',
      'm4a converter',
    ],
    category: 'media',
    icon: 'FileAudio',
    accepts: ['m4a', 'mp4', 'aac'],
    faqs: [
      {
        q: 'Will converting M4A to MP3 lose quality?',
        a: 'A little, because M4A is usually compressed already. At 192 kbps or above you will not hear it in speech and hardly in music. Keep the original.',
      },
      {
        q: 'Where do M4A files come from?',
        a: 'From Apple Voice Memos, GarageBand, iTunes and most phone recorders. They hold AAC, or sometimes ALAC. Both work here.',
      },
      {
        q: 'Can it convert a whole folder at once?',
        a: 'Yes, up to 50 files at a time, with one ZIP at the end.',
      },
      {
        q: 'Can it convert a DRM-protected iTunes purchase?',
        a: 'No. Purchases from before 2009 (.m4p) have copy protection and cannot be decoded. Newer purchases convert normally.',
      },
    ],
    related: ['aac-to-mp3', 'wav-to-mp3', 'audio-converter', 'audio-joiner', 'mp3-to-wav'],
    updated: '2026-12-28',
  },
  {
    slug: 'ogg-to-mp3',
    title: 'OGG to MP3 Converter',
    h1: 'Convert OGG to MP3',
    description:
      'Convert OGG to MP3 from Vorbis or Opus audio. Drop a whole folder, choose a bitrate, and download each file or all of them in one ZIP.',
    keywords: ['ogg to mp3', 'convert ogg', 'oga to mp3', 'vorbis to mp3', 'ogg converter'],
    category: 'media',
    icon: 'AudioLines',
    accepts: ['ogg', 'oga', 'opus'],
    faqs: [
      {
        q: 'What is inside an .ogg file?',
        a: 'Usually Vorbis audio. Voice messages and newer files often hold Opus. The tool reads both.',
      },
      {
        q: 'Where do OGG files come from?',
        a: 'From games, Wikipedia, Linux programs and voice messages. Many car stereos, older phones and players do not support them.',
      },
      {
        q: 'Which bitrate should I choose?',
        a: 'Match the source or go a little higher: 192 kbps MP3 for a 160 kbps Vorbis file, and 128 kbps for a 64 kbps voice message.',
      },
      {
        q: 'Are the tags kept?',
        a: 'Title, artist, album and other standard tags are kept. Custom fields, chapters and some cover art can be lost.',
      },
    ],
    related: ['opus-to-mp3', 'm4a-to-mp3', 'flac-to-mp3', 'audio-converter', 'audio-joiner'],
    updated: '2026-12-28',
  },
  {
    slug: 'flac-to-mp3',
    title: 'FLAC to MP3 Converter',
    h1: 'Convert FLAC to MP3',
    description:
      'Convert FLAC to MP3 for phones and car stereos at up to 320 kbps. Add a whole album at once. Title, artist and track tags are copied.',
    keywords: ['flac to mp3', 'convert flac', 'flac converter', 'lossless to mp3', 'flac batch'],
    category: 'media',
    icon: 'Disc3',
    accepts: ['flac'],
    faqs: [
      {
        q: 'What bitrate should I use for a FLAC album?',
        a: '320 kbps for good headphones, 256 kbps for a very close match in 20% less space, and 192 kbps for a phone or a car.',
      },
      {
        q: 'How much smaller will the files get?',
        a: 'A five-minute track of about 30 MB becomes about 12 MB at 320 kbps or 7 MB at 192 kbps. An album goes from about 300 MB to 70–120 MB.',
      },
      {
        q: 'Can I convert a whole album in one go?',
        a: 'Yes. Select every track. The queue holds 50 files and gives one ZIP.',
      },
      {
        q: 'Are album art and track numbers kept?',
        a: 'Title, artist, album and track number are kept, and usually the cover art too. Very large images can be dropped.',
      },
    ],
    related: ['wav-to-mp3', 'm4a-to-mp3', 'mp3-to-wav', 'audio-converter', 'ogg-to-mp3'],
    updated: '2026-12-28',
  },
  {
    slug: 'aac-to-mp3',
    title: 'AAC to MP3 Converter',
    h1: 'Convert AAC to MP3',
    description:
      'Convert AAC to MP3 for car stereos, DJ software and players that read only MP3. Reads raw .aac files and AAC in .m4a or .mp4 files.',
    keywords: ['aac to mp3', 'convert aac', 'aac converter', 'adts to mp3', 'aac file to mp3'],
    category: 'media',
    icon: 'Music4',
    accepts: ['aac', 'm4a', 'mp4'],
    faqs: [
      {
        q: 'What is the difference between .aac and .m4a?',
        a: 'They usually hold the same audio. A raw .aac file has no tags, chapters or cover art, and an .m4a file can have them. Both work here.',
      },
      {
        q: 'Why convert AAC to MP3?',
        a: 'Only for devices and programs that read only MP3, such as older car stereos and DJ software. AAC sounds better at the same bitrate.',
      },
      {
        q: 'Does converting twice make it worse?',
        a: 'Yes, a little each time. At 256 or 320 kbps most people do not hear one conversion. Always start from the original.',
      },
      {
        q: 'Why does my .aac file not play?',
        a: 'Files captured from a broadcast are often cut short. If FFmpeg reports invalid data, the file is damaged. Download it again.',
      },
    ],
    related: ['m4a-to-mp3', 'ogg-to-mp3', 'audio-converter', 'wav-to-mp3', 'audio-joiner'],
    updated: '2026-12-28',
  },
  {
    slug: 'opus-to-mp3',
    title: 'Opus to MP3 Converter',
    h1: 'Convert Opus to MP3',
    description:
      'Convert Opus to MP3 for WhatsApp, Telegram and Discord voice messages. Select a whole chat export and get all files back in one ZIP.',
    keywords: [
      'opus to mp3',
      'convert opus',
      'whatsapp audio to mp3',
      'telegram voice to mp3',
      'opus converter',
    ],
    category: 'media',
    icon: 'Radio',
    accepts: ['opus', 'ogg', 'oga'],
    faqs: [
      {
        q: 'Why are WhatsApp voice notes Opus files?',
        a: 'Opus stores clear speech in very small files (16–32 kbps). Windows Media Player, older iPhones and many transcription tools cannot open it.',
      },
      {
        q: 'What bitrate should I choose for a voice message?',
        a: '96 or 128 kbps. A higher bitrate makes the file larger and sounds the same.',
      },
      {
        q: 'Does a .ogg file from Telegram work?',
        a: 'Yes. Telegram uses .ogg or .oga and WhatsApp uses .opus for the same audio. All three work.',
      },
      {
        q: 'Can I convert a whole WhatsApp export at once?',
        a: 'Yes. Unzip the chat export and select the audio files, up to 50 at a time. You get one ZIP.',
      },
    ],
    related: ['ogg-to-mp3', 'amr-to-mp3', 'm4a-to-mp3', 'audio-joiner', 'voice-recorder'],
    updated: '2026-12-28',
  },
  {
    slug: 'amr-to-mp3',
    title: 'AMR to MP3 Converter',
    h1: 'Convert AMR to MP3',
    description:
      'Convert AMR to MP3: call recordings, voicemail and voice notes from older phones. Also reads .3ga and .3gp files, and converts many at once.',
    keywords: ['amr to mp3', 'convert amr', 'amr player', 'call recording to mp3', '3ga to mp3'],
    category: 'media',
    icon: 'Voicemail',
    accepts: ['amr', '3ga', '3gp'],
    faqs: [
      {
        q: 'What is an AMR file?',
        a: 'The speech format of GSM phone calls. Call recorders, older phones and voicemail systems save it, and most computers cannot play it.',
      },
      {
        q: 'Will the recording sound better as an MP3?',
        a: 'No. AMR stores only telephone-quality sound (300–3400 Hz). The MP3 is easier to play and edit, but not clearer. 64–96 kbps is enough.',
      },
      {
        q: 'Are my recordings uploaded?',
        a: 'No. The conversion runs in this browser tab.',
      },
      {
        q: 'What about .3ga and .3gp files?',
        a: 'They work too. A .3ga file is a Samsung recording with AMR audio. From a .3gp video, only the sound is converted.',
      },
    ],
    related: ['opus-to-mp3', 'm4a-to-mp3', 'voice-recorder', 'audio-converter', 'audio-joiner'],
    updated: '2026-12-28',
  },
  {
    slug: 'mp3-to-wav',
    title: 'MP3 to WAV Converter',
    h1: 'Convert MP3 to WAV',
    description:
      'Convert MP3 to WAV at 16, 24 or 32-bit for editing, sampling and music software. A minute of 16-bit stereo is 10.1 MB.',
    keywords: ['mp3 to wav', 'convert mp3 to wav', 'wav converter', 'mp3 to pcm', 'wav for daw'],
    category: 'media',
    icon: 'AudioWaveform',
    accepts: ['mp3'],
    faqs: [
      {
        q: 'Does converting to WAV improve the quality?',
        a: 'No. The WAV sounds the same as the MP3. You can edit and save it many times without more loss.',
      },
      {
        q: 'Which bit depth should I pick?',
        a: '16-bit for playing and burning. 24-bit for a mix with effects. 32-bit float if your audio software uses it.',
      },
      {
        q: 'How big will the WAV be?',
        a: 'Stereo at 44.1 kHz and 16-bit is 10.1 MB per minute, so a four-minute track is about 40 MB. 24-bit is 50% larger.',
      },
      {
        q: 'Why does the WAV start with a moment of silence?',
        a: 'MP3 encoders add a few milliseconds of silence. Most files say how much, and FFmpeg removes it. If some remains, trim the start in your editor.',
      },
    ],
    related: ['wav-to-mp3', 'flac-to-mp3', 'audio-converter', 'trim-audio', 'audio-joiner'],
    updated: '2026-12-28',
  },
  {
    slug: 'wav-to-mp3',
    title: 'WAV to MP3 Converter',
    h1: 'Convert WAV to MP3',
    description:
      'Convert WAV to MP3 and see how much smaller each file gets: a 192 kbps MP3 is about 14% of a 16-bit stereo WAV. Also reads AIFF files.',
    keywords: [
      'wav to mp3',
      'convert wav',
      'compress wav',
      'wav converter',
      'large wav to mp3',
      'daw export to mp3',
    ],
    category: 'media',
    icon: 'Waves',
    accepts: ['wav', 'wave', 'aiff', 'aif'],
    faqs: [
      {
        q: 'Can it convert a 900 MB WAV?',
        a: 'Yes, on a computer. The browser allows about 2 GB of memory. On a phone, files above a few hundred megabytes can fail.',
      },
      {
        q: 'How much smaller will it get?',
        a: 'At 192 kbps, the MP3 is about 14% of a CD-quality WAV, and at 320 kbps about 23%. A one-hour interview goes from about 600 MB to 82 MB at 192 kbps.',
      },
      {
        q: 'What bitrate for a podcast or interview?',
        a: '96–128 kbps mono for speech. Use 192 kbps or higher when there is music or a stereo recording with several microphones.',
      },
      {
        q: 'Should I normalize the loudness?',
        a: 'Turn it on for interviews and voice recordings with uneven levels. Leave it off for mastered music.',
      },
    ],
    related: ['mp3-to-wav', 'flac-to-mp3', 'audio-joiner', 'audio-converter', 'trim-audio'],
    updated: '2026-12-28',
  },

  /* ---------------------------------------------------------------- *
   * Joining and capture
   * ---------------------------------------------------------------- */
  {
    slug: 'audio-joiner',
    title: 'Audio Joiner',
    h1: 'Join and merge audio files',
    description:
      'Join MP3, WAV and M4A files into one track. Drag them into order, trim each piece on its waveform and add a crossfade.',
    keywords: [
      'audio joiner',
      'merge mp3',
      'combine audio files',
      'join audio',
      'mp3 merger',
      'concatenate audio',
    ],
    category: 'media',
    icon: 'ListMusic',
    accepts: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac'],
    faqs: [
      {
        q: 'Does joining re-encode my files?',
        a: 'Only when necessary. Files with the same format are copied without loss if you set no trim and no crossfade. Otherwise everything becomes 44.1 kHz stereo and is encoded once.',
      },
      {
        q: 'How does the crossfade change the total length?',
        a: 'Each crossfade makes the result shorter by its own length. Three tracks with a 2-second crossfade are 4 seconds shorter.',
      },
      {
        q: 'Why does a track have no waveform?',
        a: 'Your browser cannot decode that format, for example Opus in Safari. Trimming and joining still work.',
      },
      {
        q: 'Is there a length or track limit?',
        a: 'Up to thirty tracks. Their length and size are limited by the memory of your device.',
      },
    ],
    related: ['trim-audio', 'wav-to-mp3', 'audio-converter', 'voice-recorder', 'm4a-to-mp3'],
    updated: '2026-12-28',
  },
  {
    slug: 'voice-recorder',
    title: 'Online Voice Recorder',
    h1: 'Record your voice',
    description:
      'Record your voice with a live waveform, pause and resume. Save the recording as WebM, MP3 or WAV, with no time limit.',
    keywords: [
      'voice recorder',
      'online voice recorder',
      'audio recorder',
      'record voice online',
      'mic recorder',
      'record audio browser',
    ],
    category: 'media',
    icon: 'Mic',
    faqs: [
      {
        q: 'Is my recording uploaded anywhere?',
        a: 'No. The recording stays in the memory of this tab until you download it.',
      },
      {
        q: 'Is there a time limit?',
        a: 'No. An hour takes about 30 MB of memory. For very long sessions, start a new take from time to time.',
      },
      {
        q: 'What format do I get, and should I convert it?',
        a: 'Chrome, Edge and Firefox record WebM (Opus), and Safari records MP4 (AAC). Convert to MP3 for older software, or to WAV for an audio editor.',
      },
      {
        q: 'Should I leave noise suppression on?',
        a: 'For speech, yes. Turn it off, with echo cancellation and automatic gain, for singing or an instrument.',
      },
      {
        q: 'Can I record what is playing on my computer?',
        a: 'Not here, because this tool records only the microphone. Use the Screen Recorder with shared audio in Chrome or Edge.',
      },
    ],
    related: ['microphone-test', 'audio-joiner', 'trim-audio', 'wav-to-mp3', 'audio-converter'],
    updated: '2026-12-28',
  },
  {
    slug: 'microphone-test',
    title: 'Microphone Test',
    h1: 'Test your microphone',
    description:
      'Test your microphone with a live level meter, a device list and a five-second recording that plays back. The meter shows the raw signal.',
    keywords: [
      'microphone test',
      'mic test',
      'test my microphone',
      'audio input test',
      'check microphone',
      'mic not working',
    ],
    category: 'device',
    icon: 'MicVocal',
    faqs: [
      {
        q: 'Why can a meeting app not hear me when the meter moves?',
        a: 'That app uses another microphone. Open its audio settings and choose the one shown in the device list here.',
      },
      {
        q: 'What if the meter does not move?',
        a: 'Check the mute button, the selected device, the microphone permission of your system, and the input volume, in this order.',
      },
      {
        q: 'Why is noise suppression off?',
        a: 'So that you see what the microphone sends. Noise suppression can hide a bad signal or silence a quiet microphone.',
      },
      {
        q: 'Is the five-second recording saved or sent anywhere?',
        a: 'No. It stays in the memory of this tab and is gone when you reload or close the page.',
      },
    ],
    related: ['voice-recorder', 'webcam-test', 'speaker-test', 'audio-converter', 'audio-joiner'],
    updated: '2026-12-28',
  },
  {
    slug: 'webcam-test',
    title: 'Webcam Test',
    h1: 'Test your webcam',
    description:
      'Test your webcam with a live preview, the measured frame rate and the real resolution. Save a snapshot as PNG or mirror the picture.',
    keywords: [
      'webcam test',
      'camera test',
      'test my camera',
      'check webcam',
      'webcam not working',
      'online camera test',
    ],
    category: 'device',
    icon: 'Webcam',
    faqs: [
      {
        q: 'Is my video streamed to a server?',
        a: 'No. The picture stays in this browser tab.',
      },
      {
        q: 'Why is the frame rate lower than my camera claims?',
        a: 'Cameras slow down in low light. A busy computer, a shared USB hub or another app that uses the camera has the same effect.',
      },
      {
        q: 'Is my camera wrong if the picture is mirrored?',
        a: 'No. Video-call apps also mirror your own picture, and other people see the true one. This page has a switch for it.',
      },
      {
        q: 'Why do I get 720p when I ask for 1080p?',
        a: 'If the camera cannot send 1080p, it sends the closest size. Many laptop cameras are 720p.',
      },
      {
        q: 'How do I turn off the camera light when I finish?',
        a: 'Press “Stop and release the camera”. The light goes out within a second. If it stays on, another program or tab still uses the camera.',
      },
    ],
    related: ['microphone-test', 'voice-recorder', 'screen-resolution', 'video-converter', 'compress-video'],
    updated: '2026-12-28',
  },
]
