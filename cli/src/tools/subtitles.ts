/** SRT and VTT subtitles. */
import { changeTime, toPlainText, type TimeChange } from '@/lib/files/subtitles/edit'
import { convertCues, parseSubtitles, writeSubtitles, type SubtitleFormat, type Subtitles } from '@/lib/files/subtitles/format'
import { detectEncoding } from '@/lib/files/text/encoding'
import { InputError, bytesOf, parseSeconds, plural, stem, tool, type FileTool } from '../tool'

const ACCEPTS = ['srt', 'vtt', 'txt'] as const

async function read(file: File): Promise<Subtitles> {
  const bytes = await bytesOf(file)
  return parseSubtitles(new TextDecoder(detectEncoding(bytes, false).encoding).decode(bytes))
}

const converter = (to: SubtitleFormat, name: string): FileTool =>
  tool({
    name,
    group: 'media',
    about: `Turn subtitles into ${to.toUpperCase()}.`,
    accepts: ACCEPTS,
    takes: 'each',
    options: {},
    async run([file]) {
      const done = convertCues(await read(file), to)
      return { files: [{ name: `${stem(file.name)}.${to}`, data: new Blob([writeSubtitles(done)]) }], summary: `Converted ${plural(done.cues.length, 'subtitle')}.` }
    },
  })

/** "25:23.976" to the two frame rates. */
function rates(text: string): TimeChange {
  const [from, to] = text.split(':').map(Number)
  if (!(from > 0) || !(to > 0)) throw new InputError(`"${text}" is not a pair of frame rates. Write it as 25:23.976.`)
  return { type: 'rate', from, to }
}

export const subtitleTools = [
  converter('vtt', 'srt-to-vtt'),
  converter('srt', 'vtt-to-srt'),
  tool({
    name: 'shift-subtitles',
    group: 'media',
    about: 'Move subtitles in time, or fit them to another frame rate.',
    accepts: ACCEPTS,
    takes: 'each',
    options: {
      by: { type: 'text', example: '-1.5', about: 'Seconds, or a time such as 1:30. A minus shows them earlier.' },
      rate: { type: 'text', example: '25:23.976', about: 'Frame rate of the subtitles and of the video.' },
      from: { type: 'text', example: '10:00', about: 'With by: move only what starts at this time or later.' },
    },
    async run([file], { by, rate, from }) {
      if ((by === undefined) === (rate === undefined)) throw new InputError('Give --by or --rate.')
      const change: TimeChange = by === undefined ? rates(rate ?? '') : { type: 'shift', ms: Math.round(parseSeconds(by.replace(/^[-+]/, '')) * (by.startsWith('-') ? -1000 : 1000)) }
      const { subtitles, dropped } = changeTime(await read(file), change, from === undefined ? 0 : parseSeconds(from) * 1000)
      return {
        files: [{ name: `${stem(file.name)}-synced.${subtitles.format}`, data: new Blob([writeSubtitles(subtitles)]) }],
        summary: `Moved ${plural(subtitles.cues.length, 'subtitle')}.`,
        notes: dropped ? [`Left out ${plural(dropped, 'subtitle')} that would end before the start of the video.`] : [],
      }
    },
  }),
  tool({
    name: 'srt-to-text',
    group: 'media',
    about: 'Read the spoken text of subtitles as paragraphs, without times.',
    accepts: ACCEPTS,
    takes: 'each',
    options: { times: { type: 'flag', about: 'Put the time before each paragraph.' }, lines: { type: 'flag', about: 'One line for each subtitle.' }, sounds: { type: 'flag', about: 'Keep notes such as [music].' } },
    async run([file], { times, lines, sounds }) {
      const subtitles = await read(file)
      return { text: { name: `${stem(file.name)}.txt`, value: `${toPlainText(subtitles, { layout: lines ? 'lines' : 'sentences', times, skipSounds: !sounds })}\n` }, summary: `Read ${plural(subtitles.cues.length, 'subtitle')}.` }
    },
  }),
]
