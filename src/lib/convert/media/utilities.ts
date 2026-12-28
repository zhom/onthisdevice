/** The audio utility pages and the subtitle burner: registry entries and explainer text. */
import type { Tool } from '@/lib/tools/types'

export type UtilityId = 'reverse' | 'speed' | 'volume' | 'normalize' | 'fade' | 'pitch' | 'ringtone' | 'subtitles'

export interface ExplainerSection {
  h2: string
  p: string[]
  table?: { head: string[]; rows: string[][] }
}

export interface Utility {
  id: UtilityId
  tool: Tool
  explainer: ExplainerSection[]
}

const UPDATED = '2026-11-07'
const PRIVACY = {
  q: 'Is my file uploaded?',
  a: 'No. FFmpeg runs in this browser tab.',
}
const FORMATS_FAQ = {
  q: 'Which formats can I use?',
  a: 'MP3, WAV, M4A, AAC, OGG, Opus, FLAC, AIFF, WMA and AMR, and the sound of MP4, MOV, WebM and MKV videos. The result has the same format as the input unless you choose another.',
}

const audio = (
  id: UtilityId,
  slug: string,
  title: string,
  description: string,
  keywords: string[],
  icon: string,
  faqs: { q: string; a: string }[],
  related: string[],
  explainer: ExplainerSection[],
): Utility => ({
  id,
  tool: { slug, title, description, keywords, category: 'media', icon, accepts: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'opus', 'aac'], faqs, related, updated: UPDATED },
  explainer,
})

export const UTILITIES: Utility[] = [
  audio(
    'reverse',
    'reverse-audio',
    'Reverse Audio',
    'Play a song, voice note or sound effect backward. Reverse MP3, WAV, M4A and other audio in your browser and save the result in any format.',
    ['play audio backwards', 'reverse mp3', 'reverse a song', 'backwards audio'],
    'Undo2',
    [
      { q: 'How is audio reversed?', a: 'The samples are written from the last to the first. Length, pitch and loudness stay the same.' },
      FORMATS_FAQ,
      PRIVACY,
    ],
    ['audio-speed-changer', 'audio-pitch-changer', 'trim-audio', 'audio-converter'],
    [
      { h2: 'How it works', p: ['FFmpeg decodes the file, reverses it with the areverse filter and encodes it in the format you choose. This needs about 10 MB of memory per minute of stereo audio.', 'Long recordings work too, as long as the browser has enough memory.'] },
      { h2: 'Uses', p: ['Hidden messages in songs, reversed cymbals and reverb swells for sound design, and language games.'] },
    ],
  ),
  audio(
    'speed',
    'audio-speed-changer',
    'Audio Speed Changer',
    'Speed up or slow down audio from 0.5× to 3×, with the pitch kept or shifted. Works with MP3, WAV, M4A and more, in your browser.',
    ['speed up audio', 'slow down audio', 'change audio tempo', 'audio speed', 'podcast speed'],
    'FastForward',
    [
      { q: 'Does the voice sound higher when I speed it up?', a: 'Not with Keep the pitch on. Turn it off to change speed and pitch together, like a tape played faster.' },
      { q: 'What speed should I use for a podcast or lecture?', a: '1.25× to 1.5× is easy to follow for most speech. Above 2×, words become hard to understand.' },
      FORMATS_FAQ,
      PRIVACY,
    ],
    ['audio-pitch-changer', 'video-speed-changer', 'reverse-audio', 'trim-audio'],
    [
      {
        h2: 'Two ways to change speed',
        p: ["With the pitch kept, FFmpeg's atempo filter moves short pieces of sound closer together or further apart. Each step works from 0.5× to 2×, and larger changes use two steps.", 'Without it, the samples play at a different rate (asetrate), which changes speed and pitch together.'],
        table: {
          head: ['Speed', 'New length of 10 min', 'Pitch change without Keep the pitch'],
          rows: [
            ['0.75×', '13 min 20 s', '−5 semitones'],
            ['1.25×', '8 min', '+3.9 semitones'],
            ['1.5×', '6 min 40 s', '+7 semitones'],
            ['2×', '5 min', '+12 semitones (one octave)'],
          ],
        },
      },
    ],
  ),
  audio(
    'volume',
    'volume-booster',
    'Volume Booster',
    'Make quiet audio louder or loud audio quieter by up to 24 dB. A peak limiter stops distortion. Works with MP3, WAV, M4A and more.',
    ['increase volume of audio', 'make mp3 louder', 'audio volume booster', 'amplify audio'],
    'Volume2',
    [
      { q: 'How much louder is +6 dB?', a: 'It doubles the amplitude of the signal. Most people hear about +10 dB as twice as loud.' },
      { q: 'Why use the limiter?', a: 'A boost can push peaks past the maximum level, which sounds harsh. The limiter turns down only those peaks.' },
      FORMATS_FAQ,
      PRIVACY,
    ],
    ['normalize-audio', 'fade-in-fade-out-audio', 'audio-converter', 'trim-audio'],
    [
      {
        h2: 'Decibels and amplitude',
        p: ['The gain multiplies every sample: amplitude × 10^(dB/20).'],
        table: { head: ['Change', 'Amplitude'], rows: [['−6 dB', '0.50×'], ['+3 dB', '1.41×'], ['+6 dB', '2.00×'], ['+12 dB', '3.98×'], ['+20 dB', '10.0×']] },
      },
      { h2: 'Boost or normalize?', p: ['A boost adds the same gain to the whole file. To give several files the same loudness, use Normalize Audio.'] },
    ],
  ),
  audio(
    'normalize',
    'normalize-audio',
    'Normalize Audio',
    'Make audio files equally loud: normalize to −14, −16 or −23 LUFS with the EBU R128 loudness filter. Works with MP3, WAV, M4A and more.',
    ['loudness normalization', 'lufs normalize', 'normalize mp3', 'podcast loudness', 'ebu r128'],
    'AudioWaveform',
    [
      { q: 'Which target should I choose?', a: 'Music streaming services play at about −14 LUFS, podcasts aim for −16 LUFS (−19 for mono speech), and EU broadcast uses −23 LUFS.' },
      { q: 'Is this peak normalization?', a: 'No. Peak normalization looks only at the loudest sample. Loudness normalization measures how loud the audio sounds over time, so two files match.' },
      FORMATS_FAQ,
      PRIVACY,
    ],
    ['volume-booster', 'fade-in-fade-out-audio', 'audio-converter', 'audio-joiner'],
    [
      {
        h2: 'How loudness is measured',
        p: ["Loudness in LUFS follows ITU-R BS.1770: frequencies the ear hears best count more, and quiet passages are left out. FFmpeg's loudnorm filter measures it and adjusts the gain, with the true peak below −1.5 dBTP."],
        table: { head: ['Target', 'Used by'], rows: [['−14 LUFS', 'Music streaming'], ['−16 LUFS', 'Podcasts (stereo)'], ['−19 LUFS', 'Podcasts (mono speech)'], ['−23 LUFS', 'EU television (EBU R128)'], ['−24 LKFS', 'US television (ATSC A/85)']] },
      },
    ],
  ),
  audio(
    'fade',
    'fade-in-fade-out-audio',
    'Fade In and Fade Out Audio',
    'Add a fade in at the start and a fade out at the end of an audio file, from half a second to a minute. MP3, WAV, M4A and more, in your browser.',
    ['fade audio', 'add fade in', 'add fade out', 'fade out mp3', 'audio fade'],
    'Activity',
    [
      { q: 'How long should a fade be?', a: 'Half a second to 1 second removes clicks at a cut. 3 to 5 seconds suits the end of a song, and 10 seconds or more gives a slow fade.' },
      FORMATS_FAQ,
      PRIVACY,
    ],
    ['volume-booster', 'trim-audio', 'ringtone-maker', 'normalize-audio'],
    [{ h2: 'How it works', p: ["FFmpeg's afade filter raises the volume from 0 to full over the fade in and lowers it to 0 over the fade out, which ends at the end of the file. The curve is linear."] }],
  ),
  audio(
    'pitch',
    'audio-pitch-changer',
    'Audio Pitch Changer',
    'Shift the pitch of a song or voice up or down by up to 12 semitones while the tempo stays the same. Change the key of music in your browser.',
    ['change pitch of audio', 'pitch shifter', 'change key of song', 'transpose audio'],
    'Music2',
    [
      { q: 'Does the song get faster or slower?', a: 'No. The length stays the same.' },
      { q: 'How many semitones is a key change?', a: 'Each semitone is one step on a piano. Two semitones move a song from C to D, and twelve make one octave.' },
      FORMATS_FAQ,
      PRIVACY,
    ],
    ['audio-speed-changer', 'reverse-audio', 'audio-converter', 'trim-audio'],
    [
      {
        h2: 'How the pitch shift works',
        p: ['A shift of n semitones multiplies every frequency by 2^(n/12). FFmpeg plays the samples at that rate (asetrate) and then stretches the time back to the original length (atempo).'],
        table: { head: ['Shift', 'Frequency factor'], rows: [['−12', '0.5'], ['−5', '0.749'], ['+1', '1.059'], ['+2', '1.122'], ['+7', '1.498'], ['+12', '2.0']] },
      },
    ],
  ),
  audio(
    'ringtone',
    'ringtone-maker',
    'Ringtone Maker',
    'Cut a ringtone from any song: choose the start and length, add fades, and save as M4R for iPhone or MP3 for Android. Runs in your browser.',
    ['make ringtone', 'm4r maker', 'iphone ringtone maker', 'mp3 to m4r', 'android ringtone'],
    'BellRing',
    [
      { q: 'How do I put the ringtone on an iPhone?', a: 'Copy the M4R file to the phone with the music app or device manager on your computer, then choose it in Settings, Sounds. An iPhone ringtone can be up to 40 seconds long.' },
      { q: 'How do I use it on Android?', a: 'Save the MP3 to the Ringtones folder, or open it in the Files app and set it as the ringtone.' },
      PRIVACY,
    ],
    ['trim-audio', 'fade-in-fade-out-audio', 'mp3-to-m4a', 'audio-converter'],
    [{ h2: 'What an M4R file is', p: ['An M4R file is AAC audio with the .m4r extension, the format of iPhone ringtones. The page encodes it at 192 kbps.'] }],
  ),
  {
    id: 'subtitles',
    tool: {
      slug: 'burn-subtitles-into-video',
      title: 'Burn Subtitles Into Video',
      h1: 'Burn subtitles into a video',
      description: 'Add an SRT, VTT or ASS subtitle file to a video as permanent text, with the size, position and background you choose. Runs in your browser.',
      keywords: ['add subtitles to video', 'hardcode subtitles', 'srt to video', 'embed subtitles permanently', 'open captions'],
      category: 'media',
      icon: 'Captions',
      accepts: ['mp4', 'mov', 'mkv', 'webm', 'srt', 'vtt', 'ass'],
      faqs: [
        { q: 'What is the difference between burned-in and soft subtitles?', a: 'Burned-in subtitles are part of the picture. They show on every player and social site, and nobody can turn them off. Soft subtitles are a separate track that viewers switch on.' },
        { q: 'Where do I get an SRT file?', a: 'Write one in a text editor, export it from a video editor, or make one from the speech with the Subtitle Generator on this site.' },
        { q: 'Why does it take longer than other conversions?', a: 'Every frame changes, so the whole video is encoded again. Shorter and smaller videos finish faster.' },
        PRIVACY,
      ],
      related: ['subtitle-generator', 'trim-video', 'compress-video', 'video-converter'],
      updated: UPDATED,
    },
    explainer: [
      { h2: 'How it works', p: ['FFmpeg draws each line onto the frames at its time and encodes the video as H.264 MP4 with AAC sound. The font comes with this page.'] },
      {
        h2: 'Subtitle formats',
        p: ['SRT is the simplest: numbered lines of text with start and end times. VTT is similar and made for the web. ASS has its own fonts, colors and positions. The style settings here apply to SRT and VTT.'],
        table: { head: ['Format', 'Timing line'], rows: [['SRT', '00:00:01,000 --> 00:00:04,000'], ['VTT', '00:00:01.000 --> 00:00:04.000'], ['ASS', 'Dialog: 0,0:00:01.00,0:00:04.00,Default,,0,0,0,,Text']] },
      },
    ],
  },
]

export const UTILITY_BY_SLUG: Map<string, Utility> = new Map(UTILITIES.map((u) => [u.tool.slug, u]))
export const utilityTools: Tool[] = UTILITIES.map((u) => u.tool)
