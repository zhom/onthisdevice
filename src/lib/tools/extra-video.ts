import type { Tool } from './types'

/**
 * Round-2 batch `video` — FFmpeg (WebAssembly) video tools, remux-first.
 *
 * Every entry here is a real page under `src/pages/` backed by an island in
 * `src/components/tools/media/`. Sibling slugs (e.g. `mkv-to-mp4` sharing the
 * `VideoRemux` island with `mov-to-mp4`) get their own entry, their own
 * description and their own FAQs — a shared component is not a shared page.
 */

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  /* ------------------------------------------------------------------ *
   * Container conversion — remux when the codecs already fit
   * ------------------------------------------------------------------ */
  {
    slug: 'mov-to-mp4',
    title: 'MOV to MP4',
    h1: 'Convert MOV to MP4',
    description:
      'Convert MOV to MP4. When the file holds H.264 video, the tool copies it in seconds with no quality loss. Works with iPhone and camera files.',
    keywords: [
      'mov to mp4 converter',
      'quicktime to mp4',
      'iphone mov to mp4',
      'convert mov file',
      'mov mp4 no upload',
    ],
    category: 'media',
    icon: 'FileVideo',
    accepts: ['mov', 'qt', 'm4v'],
    faqs: [
      {
        q: 'Why is MOV to MP4 sometimes so fast?',
        a: 'Most MOV files from an iPhone, a camera or QuickTime hold H.264 or HEVC video, which MP4 also supports. The tool copies the video without a new encode, so a 2 GB clip takes a few seconds.',
      },
      {
        q: 'When does it have to re-encode instead?',
        a: 'When MP4 cannot hold what is in the MOV: Apple ProRes, Animation or uncompressed audio. The page tells you before it starts.',
      },
      {
        q: 'Is there a file size limit?',
        a: 'The limit is about 2 GB of browser memory. A copy needs much less of it than a re-encode.',
      },
      {
        q: 'Does the audio stay in sync?',
        a: 'Yes. The tool keeps the original timing, also for iPhone video with a variable frame rate.',
      },
      {
        q: 'Will the MP4 play on Windows and Android?',
        a: 'H.264 MP4 plays on almost every device since about 2008. HEVC needs a recent device. If a player refuses the file, set the method to “always re-encode”.',
      },
    ],
    related: ['mkv-to-mp4', 'avi-to-mp4', 'mp4-to-mov', 'video-converter', 'compress-video'],
    updated: UPDATED,
  },
  {
    slug: 'mkv-to-mp4',
    title: 'MKV to MP4',
    h1: 'Convert MKV to MP4',
    description:
      'Convert MKV to MP4 for TVs, phones and editors. The video is usually copied without re-encoding, which takes seconds and loses no quality.',
    keywords: [
      'mkv to mp4 converter',
      'matroska to mp4',
      'convert mkv',
      'mkv player fix',
      'mkv to mp4 no upload',
    ],
    category: 'media',
    icon: 'Film',
    accepts: ['mkv', 'webm'],
    faqs: [
      {
        q: 'Why does my TV not play MKV?',
        a: 'Many TVs, consoles and phones do not support the MKV container. The video inside is often H.264, which they can play from an MP4.',
      },
      {
        q: 'What happens to subtitles and extra audio tracks?',
        a: 'The tool keeps the first video and audio track. Subtitles and other tracks are dropped. To keep subtitles visible, use Burn Subtitles into Video.',
      },
      {
        q: 'Can it handle a 4 GB or 8 GB film?',
        a: 'Often not. The browser allows about 2 GB of memory for the input and the output. Very large files can fail, and the page then shows an error.',
      },
      {
        q: 'Does converting MKV to MP4 reduce quality?',
        a: 'Not when the video is copied. Quality is lost only when the MKV holds something MP4 cannot, such as VP9 video or FLAC audio. The page tells you first.',
      },
    ],
    related: ['mov-to-mp4', 'avi-to-mp4', 'mkv-to-mp3', 'video-converter', 'trim-video'],
    updated: UPDATED,
  },
  {
    slug: 'avi-to-mp4',
    title: 'AVI to MP4',
    h1: 'Convert AVI to MP4',
    description:
      'Convert AVI to MP4 that plays on phones and in browsers. Old DivX and Xvid video is encoded again as H.264, and the sound as AAC.',
    keywords: [
      'avi to mp4 converter',
      'divx to mp4',
      'xvid to mp4',
      'convert old avi',
      'avi mp4 offline',
    ],
    category: 'media',
    icon: 'Clapperboard',
    accepts: ['avi', 'divx'],
    faqs: [
      {
        q: 'Will my AVI file convert in seconds like MOV files do?',
        a: 'Usually not. Old AVI files hold DivX or Xvid video and often have errors that only a re-encode fixes. The page checks your file and tells you.',
      },
      {
        q: 'Why does my AVI have no sound on a phone?',
        a: 'The AVI probably has AC-3 or ADPCM sound, which phones cannot play. The MP4 gets AAC sound.',
      },
      {
        q: 'Can the tool fix interlaced video?',
        a: 'No. Lines on fast motion come from interlaced camcorder or TV video, and this tool does not remove them.',
      },
      {
        q: 'How long does a re-encode take?',
        a: 'About real time for old standard-definition video: 10 minutes for a 10-minute clip. You can cancel at any time.',
      },
    ],
    related: ['mkv-to-mp4', 'mov-to-mp4', 'avi-to-mp3', 'compress-video', 'video-converter'],
    updated: UPDATED,
  },
  {
    slug: 'mp4-to-mov',
    title: 'MP4 to MOV',
    h1: 'Convert MP4 to MOV',
    description:
      'Convert MP4 to MOV for Final Cut, iMovie and QuickTime Player. The video and audio are copied into the MOV without re-encoding.',
    keywords: [
      'mp4 to mov converter',
      'mp4 to quicktime',
      'final cut mp4 import',
      'imovie mov',
      'convert mp4 mac',
    ],
    category: 'media',
    icon: 'MonitorPlay',
    accepts: ['mp4', 'm4v'],
    faqs: [
      {
        q: 'What is the difference between MP4 and MOV?',
        a: 'Very little. They share the same structure. MOV also allows ProRes, timecode and uncompressed audio. For normal H.264 video, both hold the same data.',
      },
      {
        q: 'Why does Final Cut or iMovie want MOV then?',
        a: 'The Apple editors are stricter than a player, and a new MOV file often fixes a failed import. If it does not, the clip needs a ProRes conversion in a desktop encoder.',
      },
      {
        q: 'Does this change the video quality?',
        a: 'No. The video and audio are copied unchanged.',
      },
      {
        q: 'Is a MOV file bigger than an MP4?',
        a: 'No, the difference is less than one percent. MOV files from cameras are often large because they hold ProRes.',
      },
    ],
    related: ['mov-to-mp4', 'mp4-to-webm', 'video-converter', 'resize-video', 'trim-video'],
    updated: UPDATED,
  },
  {
    slug: 'webm-to-mp4',
    title: 'WebM to MP4',
    h1: 'Convert WebM to MP4',
    description:
      'Convert WebM to MP4 for screen recordings, Discord clips and web videos. VP8 and VP9 video becomes H.264, which plays on phones and in editors.',
    keywords: [
      'webm to mp4 converter',
      'vp9 to h264',
      'obs webm to mp4',
      'discord clip to mp4',
      'convert webm offline',
    ],
    category: 'media',
    icon: 'Video',
    accepts: ['webm'],
    faqs: [
      {
        q: 'Why is WebM to MP4 slower than MKV to MP4?',
        a: 'WebM holds VP8 or VP9 video, which many MP4 players cannot play, so every frame is encoded again as H.264.',
      },
      {
        q: 'How long will a 10-minute screen recording take?',
        a: 'About 8–15 minutes on a modern laptop at the default settings. For screen recordings, “small file” is faster and loses little quality.',
      },
      {
        q: 'Why does my WebM have no sound after converting?',
        a: 'The WebM has no sound. The usual cause is a screen recording made without “share audio”.',
      },
      {
        q: 'Why will my browser-recorded WebM not seek?',
        a: 'Browsers record WebM without a length in the file, so you cannot drag the timeline. The MP4 has a correct timeline.',
      },
    ],
    related: ['mp4-to-webm', 'screen-recorder', 'webm-to-mp3', 'compress-video', 'mkv-to-mp4'],
    updated: UPDATED,
  },
  {
    slug: 'mp4-to-webm',
    title: 'MP4 to WebM',
    h1: 'Convert MP4 to WebM',
    description:
      'Convert MP4 to WebM with VP8 video and Opus audio for a web page or a player that needs it. Encoding takes about real time for 720p.',
    keywords: [
      'mp4 to webm converter',
      'h264 to vp8',
      'webm for website',
      'html5 video webm',
      'convert mp4 webm free',
    ],
    category: 'media',
    icon: 'Globe',
    accepts: ['mp4', 'mov', 'm4v'],
    faqs: [
      {
        q: 'Is WebM smaller than MP4?',
        a: 'Not here. This page uses VP8, which needs about the same size as H.264 for the same quality. Use WebM when a player or site asks for it.',
      },
      {
        q: 'Why does this take so much longer than converting to MP4?',
        a: 'Your processor encodes every frame as VP8. A one-minute 720p clip takes about a minute. Trim the video first if you need only a part.',
      },
      {
        q: 'Which browsers play WebM?',
        a: 'Current versions of Chrome, Edge, Firefox, Opera and Safari. Older iOS devices and some TVs do not, so add an MP4 as a second source in the <video> element.',
      },
      {
        q: 'Can I control the file size directly?',
        a: 'No. You set the quality, and the size follows. A lower resolution gives the largest saving.',
      },
    ],
    related: ['webm-to-mp4', 'compress-video', 'video-converter', 'gif-to-mp4', 'resize-video'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ *
   * Audio extraction
   * ------------------------------------------------------------------ */
  {
    slug: 'mp4-to-mp3',
    title: 'MP4 to MP3',
    h1: 'Convert MP4 to MP3',
    description:
      'Convert MP4 to MP3: extract the sound of a video at up to 320 kbps. Add many files at once and download them one by one or as a ZIP.',
    keywords: [
      'mp4 to mp3 converter',
      'extract audio from mp4',
      'video to mp3 320kbps',
      'mp4 audio only',
      'batch mp4 to mp3',
    ],
    category: 'media',
    icon: 'Music',
    popular: true,
    accepts: ['mp4', 'm4v', 'mov'],
    faqs: [
      {
        q: 'Does converting to MP3 lose quality?',
        a: 'A little, because the sound in an MP4 is already compressed. At 192 kbps you will not hear it on most material. For no loss, copy the sound with Extract Audio from Video.',
      },
      {
        q: 'Which bitrate should I choose?',
        a: '192 kbps for music, or 320 kbps for the best quality. For a lecture or an interview, 128 kbps, or 96 kbps mono.',
      },
      {
        q: 'Can I convert several videos at once?',
        a: 'Yes. They convert one after another, and you can download them as one ZIP.',
      },
      {
        q: 'Does it keep the artist and title tags?',
        a: 'No. The MP3 has no tags. Add them in your music player.',
      },
    ],
    related: ['mkv-to-mp3', 'webm-to-mp3', 'video-to-mp3', 'audio-converter', 'trim-audio'],
    updated: UPDATED,
  },
  {
    slug: 'mkv-to-mp3',
    title: 'MKV to MP3',
    h1: 'Convert MKV to MP3',
    description:
      'Convert MKV to MP3: extract the audio of concerts, lectures and recordings. Reads FLAC, DTS, AC-3, Opus and AAC tracks, with a choice of bitrate.',
    keywords: [
      'mkv to mp3 converter',
      'extract audio from mkv',
      'matroska audio',
      'mkv soundtrack',
      'mkv to mp3 batch',
    ],
    category: 'media',
    icon: 'FileAudio',
    accepts: ['mkv', 'webm'],
    faqs: [
      {
        q: 'Which audio track is used when my MKV has several?',
        a: 'The first one, which is the default track in nearly every file. You cannot choose another track here.',
      },
      {
        q: 'Does it work with FLAC or DTS audio?',
        a: 'Yes, and with AC-3, Opus, Vorbis and AAC. Choose 320 kbps if the source is lossless.',
      },
      {
        q: 'Why is the MP3 so much smaller than the MKV?',
        a: 'The video, which is usually 95% of the file, is removed. A 4 GB film of two hours becomes about 165 MB at 192 kbps.',
      },
      {
        q: 'Is anything uploaded while it works?',
        a: 'No. The conversion runs in this tab, and it also works offline after the first run.',
      },
    ],
    related: ['mp4-to-mp3', 'mkv-to-mp4', 'avi-to-mp3', 'audio-converter', 'extract-audio-from-video'],
    updated: UPDATED,
  },
  {
    slug: 'avi-to-mp3',
    title: 'AVI to MP3',
    h1: 'Convert AVI to MP3',
    description:
      'Convert AVI to MP3: extract the audio from old AVI videos, choose the bitrate, and convert a whole folder of files into one ZIP download.',
    keywords: [
      'avi to mp3 converter',
      'extract audio from avi',
      'old video audio rip',
      'avi soundtrack mp3',
      'convert avi audio',
    ],
    category: 'media',
    icon: 'AudioLines',
    accepts: ['avi', 'divx'],
    faqs: [
      {
        q: 'Is it lossless when the AVI already contains MP3 audio?',
        a: 'No. The audio is decoded and encoded again. At 320 kbps you will not hear the difference.',
      },
      {
        q: 'Why does my old AVI give no sound?',
        a: 'Some AVI files from the 2000s use audio codecs that no modern program can decode. The page tells you when this happens.',
      },
      {
        q: 'Can I convert a whole folder of AVI files?',
        a: 'Yes. They convert one after another, and you get one ZIP.',
      },
      {
        q: 'How large can the AVI be?',
        a: 'Files of several gigabytes can fail, because the browser allows about 2 GB of memory. Smaller files are fast, because the video is skipped.',
      },
    ],
    related: ['avi-to-mp4', 'mp4-to-mp3', 'mkv-to-mp3', 'audio-converter', 'video-to-mp3'],
    updated: UPDATED,
  },
  {
    slug: 'webm-to-mp3',
    title: 'WebM to MP3',
    h1: 'Convert WebM to MP3',
    description:
      'Convert WebM to MP3 for players and car stereos that do not play WebM. Works with WebM video, .weba audio and browser voice recordings.',
    keywords: [
      'webm to mp3 converter',
      'opus to mp3',
      'webm audio extract',
      'convert webm sound',
      'webm mp3 batch',
    ],
    category: 'media',
    icon: 'Headphones',
    accepts: ['webm', 'weba'],
    faqs: [
      {
        q: 'What is inside a WebM audio track?',
        a: 'Almost always Opus, sometimes Vorbis. Use 192 kbps or higher for music, so you do not hear the second compression.',
      },
      {
        q: 'Will this work on a .weba file?',
        a: 'Yes. A .weba file is a WebM file with only sound.',
      },
      {
        q: 'Can I convert a browser voice recording?',
        a: 'Yes. Mono at 96–128 kbps is enough for speech.',
      },
      {
        q: 'Does the length of the file matter?',
        a: 'Only for the time it takes.',
      },
    ],
    related: ['webm-to-mp4', 'mp4-to-mp3', 'screen-recorder', 'audio-converter', 'trim-audio'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ *
   * Editing
   * ------------------------------------------------------------------ */
  {
    slug: 'crop-video',
    title: 'Crop Video',
    h1: 'Crop a video',
    description:
      'Crop a video by dragging a box over the picture. Use a preset for 9:16, 1:1 or 4:5, or press one button to find and remove black bars.',
    keywords: [
      'crop video online',
      'crop mp4',
      'video aspect ratio crop',
      'remove black bars video',
      'crop video for instagram',
    ],
    category: 'media',
    icon: 'Crop',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi'],
    faqs: [
      {
        q: 'Does cropping re-encode the video?',
        a: 'Yes, as H.264. At the default CRF 23 you will not see the loss in normal viewing.',
      },
      {
        q: 'How do I crop for TikTok, Reels or Shorts?',
        a: 'Choose the 9:16 preset and drag the rectangle to the subject. The result is a vertical MP4 without black bars.',
      },
      {
        q: 'What does “remove black bars” do?',
        a: 'It measures the dark edges in the first seconds of the clip and sets the rectangle to the picture. Check the edges if the clip starts with a fade from black.',
      },
      {
        q: 'Can I crop without using a mouse?',
        a: 'Yes. Type the crop in the four number fields, or select the rectangle and use the arrow keys. Shift moves it ten pixels, and Alt resizes it.',
      },
      {
        q: 'Why are the width and height rounded to even numbers?',
        a: 'H.264 needs even numbers, so the tool rounds down by one pixel.',
      },
    ],
    related: ['rotate-video', 'resize-video', 'trim-video', 'merge-videos', 'compress-video'],
    updated: UPDATED,
  },
  {
    slug: 'rotate-video',
    title: 'Rotate Video',
    h1: 'Rotate a video',
    description:
      'Rotate a video by 90° or 180° to fix sideways phone clips. Change only the rotation flag in seconds, or write the rotation into every frame.',
    keywords: [
      'rotate video online',
      'fix sideways video',
      'rotate mp4 90 degrees',
      'turn video upright',
      'rotate iphone video',
    ],
    category: 'media',
    icon: 'RotateCw',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi'],
    faqs: [
      {
        q: 'Why is my video sideways?',
        a: 'Phones record in landscape and add a rotation flag. Many upload forms, editors and TVs ignore the flag.',
      },
      {
        q: 'What is the difference between the two methods?',
        a: 'Changing the flag takes seconds and loses nothing. Writing the rotation into the pixels encodes the video again, which is slower and loses a little quality, but works in every player.',
      },
      {
        q: 'Which one should I pick?',
        a: 'Try the flag first. If the video is still sideways, write the rotation into the pixels.',
      },
      {
        q: 'Why is the flag option unavailable for my file?',
        a: 'Only MP4, MOV and 3GP files have a rotation flag. Other files are encoded again, and you get an MP4.',
      },
      {
        q: 'Does rotating change the resolution?',
        a: 'A quarter turn swaps width and height: 1920×1080 becomes 1080×1920. A 180° turn keeps them.',
      },
    ],
    related: ['flip-video', 'crop-video', 'resize-video', 'trim-video', 'video-converter'],
    updated: UPDATED,
  },
  {
    slug: 'flip-video',
    title: 'Flip Video',
    h1: 'Flip or mirror a video',
    description:
      'Flip a video horizontally or vertically, for example to fix a mirrored selfie or webcam clip, and save the result as an H.264 MP4.',
    keywords: [
      'flip video online',
      'mirror video',
      'unmirror selfie video',
      'flip video horizontally',
      'reverse mirror webcam',
    ],
    category: 'media',
    icon: 'FlipHorizontal',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi'],
    faqs: [
      {
        q: 'What is the difference between flipping and rotating?',
        a: 'Flipping mirrors the picture, so text reads backward. Rotating turns it. For a sideways clip, use rotation.',
      },
      {
        q: 'Why does my webcam video look mirrored?',
        a: 'Video-call apps show your own camera mirrored, and some record it that way. A horizontal flip corrects it.',
      },
      {
        q: 'Does flipping lose quality?',
        a: 'A little, because the video is encoded again. You will not see it at the default quality. Choose “high quality” if you will edit the clip again.',
      },
      {
        q: 'Can I flip and rotate in one pass?',
        a: 'No. Flip the video here first, then use Rotate Video.',
      },
    ],
    related: ['rotate-video', 'crop-video', 'video-speed-changer', 'trim-video', 'mute-video'],
    updated: UPDATED,
  },
  {
    slug: 'video-speed-changer',
    title: 'Video Speed Changer',
    h1: 'Change video speed',
    description:
      'Speed up or slow down a video from 0.25× to 4× with a live preview. The sound changes speed but keeps its pitch, so voices sound natural.',
    keywords: [
      'change video speed',
      'speed up video online',
      'slow motion video',
      'video timelapse converter',
      '2x video speed',
    ],
    category: 'media',
    icon: 'Gauge',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi'],
    faqs: [
      {
        q: 'Do voices get higher when I speed the video up?',
        a: 'No. The tool changes the tempo and keeps the pitch.',
      },
      {
        q: 'Why does slow motion look jerky?',
        a: 'The tool adds no frames. A 30 fps clip at 0.25× shows 7.5 frames per second. For smooth slow motion, record at 60, 120 or 240 fps.',
      },
      {
        q: 'How is the new length calculated?',
        a: 'Original length ÷ speed. A 6-minute clip becomes 3 minutes at 2× and 12 minutes at 0.5×.',
      },
      {
        q: 'Can I make a time lapse from a long video?',
        a: 'Yes. Set 4×, and run the tool again on the result for 16×.',
      },
    ],
    related: ['trim-video', 'crop-video', 'mute-video', 'compress-video', 'video-to-gif'],
    updated: UPDATED,
  },
  {
    slug: 'merge-videos',
    title: 'Merge Videos',
    h1: 'Merge videos into one file',
    description:
      'Merge videos into one file and drag the clips into order. Clips with the same format and size join without quality loss. Others are scaled to fit.',
    keywords: [
      'merge videos online',
      'combine mp4 files',
      'join video clips',
      'concatenate video',
      'video merger free',
    ],
    category: 'media',
    icon: 'Combine',
    accepts: ['mp4', 'mov', 'webm', 'mkv', 'avi'],
    faqs: [
      {
        q: 'Why are some merges fast and others slow?',
        a: 'Clips from one camera or phone usually match, and the tool joins them without re-encoding. Clips with different sizes or formats must be encoded again.',
      },
      {
        q: 'What happens to clips of different shapes?',
        a: 'They are scaled to fit the largest frame, with black bars where needed.',
      },
      {
        q: 'What if one clip has no sound?',
        a: 'The tool adds silence of the same length, so the sound of later clips stays in sync.',
      },
      {
        q: 'How many videos can I join?',
        a: 'As many as fit into the memory of your device. For a large set, merge a few at a time and then merge the results.',
      },
      {
        q: 'Can I reorder the clips?',
        a: 'Yes. Drag a row, or use its arrow buttons.',
      },
    ],
    related: ['trim-video', 'crop-video', 'compress-video', 'video-converter', 'audio-converter'],
    updated: UPDATED,
  },
  {
    slug: 'gif-to-mp4',
    title: 'GIF to MP4',
    h1: 'Convert GIF to MP4',
    description:
      'Convert GIF to MP4 for Discord, WhatsApp and X. The MP4 is often 10 to 50 times smaller, and a silent audio track lets iOS autoplay it.',
    keywords: [
      'gif to mp4 converter',
      'gif to video',
      'compress gif as mp4',
      'discord gif too big',
      'animated gif to mp4',
    ],
    category: 'media',
    icon: 'Repeat',
    accepts: ['gif'],
    faqs: [
      {
        q: 'Why is the MP4 so much smaller than the GIF?',
        a: 'A GIF stores every frame as an image. H.264 stores mostly the differences between frames, and it has no limit of 256 colors.',
      },
      {
        q: 'What is the silent audio track for?',
        a: 'iOS Safari and some chat apps do not autoplay a video without an audio track. The silent track adds a few kilobytes and is on by default.',
      },
      {
        q: 'Will the MP4 loop like the GIF did?',
        a: 'The player decides. X, Discord and an HTML <video loop> element loop it. For other platforms, use the repeat option.',
      },
      {
        q: 'Does the timing of the frames stay the same?',
        a: 'Yes, with the default “source timing”. A fixed frame rate can change the pauses.',
      },
    ],
    related: ['video-to-gif', 'mp4-to-webm', 'compress-video', 'crop-video', 'video-converter'],
    updated: UPDATED,
  },
  {
    slug: 'screen-recorder',
    title: 'Screen Recorder',
    h1: 'Record your screen',
    description:
      'Record a screen, window or tab with your microphone and the computer sound. Save the video as WebM or MP4, with no watermark or time limit.',
    keywords: [
      'screen recorder online',
      'record screen no watermark',
      'browser screen recording',
      'record tab with audio',
      'free screen capture',
    ],
    category: 'media',
    icon: 'ScreenShare',
    popular: true,
    faqs: [
      {
        q: 'Is my screen recording uploaded anywhere?',
        a: 'No. The recording stays in the memory of this tab until you save it.',
      },
      {
        q: 'Is there a time limit or a watermark?',
        a: 'There is no watermark. The length is limited by the memory of your device, at about 30 MB per minute with the balanced quality.',
      },
      {
        q: 'How do I record the sound from a tab or from my computer?',
        a: 'In Chrome and Edge, turn on “Share tab audio” for a tab, or “Share system audio” for a screen on Windows. Firefox and Safari cannot record the computer sound.',
      },
      {
        q: 'Why is the file a WebM, and should I convert it?',
        a: 'Browsers record WebM. Convert it to MP4 for editors and iPhones, or if you cannot drag the timeline. Recent Chrome versions can also record MP4 directly.',
      },
      {
        q: 'Does it work on a phone?',
        a: 'No. Mobile browsers cannot record the screen. Use the recorder of your phone, then crop, trim or convert the file here.',
      },
    ],
    related: ['webm-to-mp4', 'crop-video', 'trim-video', 'compress-video', 'mp4-to-mp3'],
    updated: UPDATED,
  },
]
