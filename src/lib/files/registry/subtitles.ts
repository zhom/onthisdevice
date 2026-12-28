import type { Tool } from '@/lib/tools/types'

const UPDATED = '2026-12-28'
const ENCODING = { q: 'Why do some letters look wrong?', a: 'Old subtitle files do not say which character set they use. The page finds UTF-8 and UTF-16 by itself and takes Windows-1252 for the rest. Choose another one, such as Windows-1251 for Russian, and the preview changes at once.' }

export const tools: Tool[] = [
  {
    slug: 'srt-to-vtt',
    title: 'SRT to VTT',
    h1: 'Convert SRT to VTT',
    description: 'Convert SRT subtitles to WebVTT for HTML video. Times stay exact to the millisecond, old encodings become UTF-8, and many files work at once.',
    keywords: ['srt to webvtt', 'convert srt to vtt online', 'subtitle converter', 'srt to vtt batch', 'vtt file maker', 'html5 video subtitles', 'webvtt converter', 'captions to vtt', 'srt vtt converter'],
    category: 'media',
    icon: 'Captions',
    accepts: ['srt', 'txt'],
    faqs: [
      { q: 'What is the difference between SRT and VTT?', a: 'Both are text files with times and lines. WebVTT starts with the word WEBVTT, uses a period before the milliseconds, and can hold positions and styles. Browsers read only WebVTT.' },
      { q: 'Can I only change the file extension?', a: 'No. Browsers reject a file without the WEBVTT header, and they do not read times with a comma.' },
      ENCODING,
      { q: 'Are bold and italic kept?', a: 'Yes, and underline too. Font colors are removed, because WebVTT sets them with CSS.' },
    ],
    related: ['vtt-to-srt', 'shift-subtitles', 'srt-to-text', 'burn-subtitles-into-video', 'subtitle-generator'],
    updated: UPDATED,
  },
  {
    slug: 'vtt-to-srt',
    title: 'VTT to SRT',
    h1: 'Convert VTT to SRT',
    description: 'Convert WebVTT captions to SRT for video editors, TVs and players. The times stay exact, tags are cleaned up, and many files work at once.',
    keywords: ['webvtt to srt', 'convert vtt to srt online', 'vtt subtitle converter', 'vtt to srt batch', 'captions to srt', 'youtube vtt to srt', 'vtt file to srt', 'subtitle format converter', 'vtt srt converter'],
    category: 'media',
    icon: 'Captions',
    accepts: ['vtt', 'txt'],
    faqs: [
      { q: 'Do the times change?', a: 'No. Every start and end keeps its milliseconds. Only the period before them becomes a comma.' },
      { q: 'What happens to speaker names and colors?', a: 'SRT has no fields for them. The spoken text stays, and bold, italic and underline stay too.' },
      { q: 'Why is each line in the SRT twice?', a: 'Automatic captions repeat the older line in the next subtitle, and the conversion keeps that. The SRT to Text tool removes the repeats.' },
      { q: 'Which encoding does the SRT have?', a: 'UTF-8, which current players and editors read. If a very old TV shows wrong letters, look for a UTF-8 setting in its subtitle menu.' },
    ],
    related: ['srt-to-vtt', 'shift-subtitles', 'srt-to-text', 'burn-subtitles-into-video', 'subtitle-generator'],
    updated: UPDATED,
  },
  {
    slug: 'shift-subtitles',
    title: 'Shift Subtitles',
    h1: 'Shift subtitles to match a video',
    description: 'Fix subtitles that are early, late or drift away. Move all lines, match the first and last line, or change the frame rate of SRT and VTT files.',
    keywords: ['subtitle sync', 'sync subtitles online', 'subtitle shifter', 'delay subtitles', 'srt time shift', 'subtitles out of sync', 'resync srt file', 'subtitle offset', 'change subtitle frame rate', 'adjust subtitle timing'],
    category: 'media',
    icon: 'TimerReset',
    accepts: ['srt', 'vtt'],
    faqs: [
      { q: 'My subtitles come 3 seconds too late. What do I enter?', a: 'Enter -3. A negative number shows the text earlier, and a positive number shows it later.' },
      { q: 'Why do the subtitles fit at the start but not at the end?', a: 'Your copy of the video runs at another speed. Choose to match the first and the last line, or change the frame rate, for example from 23.976 to 25.' },
      { q: 'Can I shift only a part?', a: 'Yes. Under More options, set the time after which the lines move. Everything before it stays.' },
      ENCODING,
    ],
    related: ['srt-to-vtt', 'vtt-to-srt', 'burn-subtitles-into-video', 'subtitle-generator', 'video-speed-changer'],
    updated: UPDATED,
  },
  {
    slug: 'srt-to-text',
    title: 'SRT to Text',
    h1: 'Convert SRT or VTT subtitles to plain text',
    description: 'Turn SRT and VTT subtitles into clean paragraphs without times, tags and repeated lines. Copy the text or save it as a TXT file.',
    keywords: ['srt to txt', 'subtitles to text', 'vtt to text', 'convert srt to plain text', 'remove timestamps from srt', 'subtitle to transcript', 'extract text from srt', 'srt to word', 'youtube captions to text', 'vtt to txt'],
    category: 'text',
    icon: 'CaptionsOff',
    accepts: ['srt', 'vtt', 'txt'],
    faqs: [
      { q: 'Can I keep the times?', a: 'Yes. Turn on Show the times, and every paragraph or line starts with its minute and second.' },
      { q: 'Does it remove the repeated lines of automatic captions?', a: 'Yes. A line that was already in the subtitle before is left out.' },
      { q: 'How do I get the text into Word?', a: 'Press Copy and paste it into a document, or open the TXT file with Word.' },
      { q: 'What happens to [music] and (laughs)?', a: 'They are left out. Turn off the setting to keep them.' },
    ],
    related: ['srt-to-vtt', 'vtt-to-srt', 'video-to-text', 'word-counter', 'remove-line-breaks'],
    updated: UPDATED,
  },
]
