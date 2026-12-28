import { decodeText, detectEncoding } from '../../src/lib/files/text/encoding.ts'
import { convertCues, formatTime, parseSubtitles, parseTime, writeSubtitles } from '../../src/lib/files/subtitles/format.ts'
import { changeTime, toPlainText } from '../../src/lib/files/subtitles/edit.ts'

const bytes = (...b) => Uint8Array.from(b)
const utf16 = (s, little, bom) => {
  const out = bom ? (little ? [0xff, 0xfe] : [0xfe, 0xff]) : []
  for (const ch of s) out.push(...(little ? [ch.charCodeAt(0) & 255, ch.charCodeAt(0) >> 8] : [ch.charCodeAt(0) >> 8, ch.charCodeAt(0) & 255]))
  return Uint8Array.from(out)
}

export async function run(t) {
  const enc = new TextEncoder()
  t.eq('utf-8', decodeText(enc.encode('é')), { encoding: 'utf-8', guessed: false, text: 'é' })
  t.eq('utf-8 mark goes away', decodeText(bytes(0xef, 0xbb, 0xbf, 0x41)).text, 'A')
  for (const little of [true, false]) for (const bom of [true, false]) t.eq(`utf-16 ${little} ${bom}`, decodeText(utf16('1\n00:00:01,000 é', little, bom)).text, '1\n00:00:01,000 é')
  t.eq('windows-1252', decodeText(bytes(0x63, 0x61, 0x66, 0xe9, 0x20, 0x80, 0x93)), { encoding: 'windows-1252', guessed: true, text: 'café €“' })
  t.eq('chosen encoding', decodeText(bytes(0xcf, 0xf0), 'windows-1251').text, 'Пр')
  t.eq('empty', detectEncoding(bytes()).encoding, 'utf-8')

  t.eq('time parse', ['1:02:03.5', '2:03', '63.25', '00:00:01,007', 'x', '1:2:3:4'].map(parseTime), [3723500, 123000, 63250, 1007, null, null])
  t.eq('time format', [formatTime(3723007, 'srt'), formatTime(360000000, 'vtt'), formatTime(-5, 'srt')], ['01:02:03,007', '100:00:00.000', '00:00:00,000'])

  const srt = '1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>Hello</i> & <font color="#fff">you</font>\r\nline two\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n{\\an8}Top a < b\r\n'
  const s = parseSubtitles(srt)
  t.eq('srt', s.cues.map((c) => [c.start, c.end, c.text]), [[1000, 2500, '<i>Hello</i> & <font color="#fff">you</font>\nline two'], [3000, 4000, '{\\an8}Top a < b']])
  t.eq('srt round trip', writeSubtitles(s), srt)
  t.eq('srt to vtt', writeSubtitles(convertCues(s, 'vtt')), 'WEBVTT\n\n00:00:01.000 --> 00:00:02.500\n<i>Hello</i> &amp; you\nline two\n\n00:00:03.000 --> 00:00:04.000 line:0\nTop a &lt; b\n')

  t.eq('no empty lines', parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\nA\n2\n00:00:03,000 --> 00:00:04,000\nB').cues.map((c) => c.text), ['A', 'B'])
  t.eq('empty line inside a cue', parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\nA\n\nstill A\n\n2\n00:00:03,000 --> 00:00:04,000\nB').cues.map((c) => c.text), ['A\nstill A', 'B'])
  t.eq('number as text', parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\n2024\n\n2\n00:00:03,000 --> 00:00:04,000\n7').cues.map((c) => c.text), ['2024', '7'])
  t.eq('sloppy times', parseSubtitles('1\n0:0:1.5 -> 0:0:2,25\nA').cues.map((c) => [c.start, c.end]), [[1500, 2250]])
  t.eq('empty cue stays', parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\n\n2\n00:00:03,000 --> 00:00:04,000\nB').cues.map((c) => c.text), ['', 'B'])
  await t.fails('not subtitles', () => parseSubtitles('hello'), /no subtitle times/)

  const vtt = 'WEBVTT - Title\n\nSTYLE\n::cue { color: red }\n\nNOTE a comment\n\nintro\n00:01.000 --> 00:02.000 line:0 align:start\n<v Ann>Hi &amp; <c.loud>bye</c> <00:00:01.500><b>now</b>\n\n01:00:00.000 --> 01:00:01.000\nx\n\nNOTE end\n'
  const v = parseSubtitles(vtt)
  t.eq('vtt', v.cues.map((c) => [c.start, c.id, c.settings, c.text]), [[1000, 'intro', 'line:0 align:start', '<v Ann>Hi &amp; <c.loud>bye</c> <00:00:01.500><b>now</b>'], [3600000, '', '', 'x']])
  t.eq('vtt to srt', writeSubtitles(convertCues(v, 'srt')), '1\r\n00:00:01,000 --> 00:00:02,000\r\n{\\an8}Hi & bye <b>now</b>\r\n\r\n2\r\n01:00:00,000 --> 01:00:01,000\r\nx\r\n')

  let r = changeTime(v, { type: 'shift', ms: 250 })
  const out = writeSubtitles(r.subtitles)
  t.check('vtt shift keeps style and moves inner times', out.startsWith('WEBVTT - Title\n\nSTYLE\n::cue { color: red }\n\nNOTE a comment\n\nintro\n00:00:01.250 --> 00:00:02.250 line:0') && out.includes('<00:00:01.750>'), out)
  r = changeTime(s, { type: 'shift', ms: -2000 })
  t.eq('shift back', [r.dropped, r.subtitles.cues.map((c) => [c.start, c.end])], [0, [[0, 500], [1000, 2000]]])
  t.eq('shift past the start drops', changeTime(s, { type: 'shift', ms: -2500 }).dropped, 1)
  t.eq('only from', changeTime(s, { type: 'shift', ms: 500 }, 2900).subtitles.cues.map((c) => c.start), [1000, 3500])
  t.eq('two points', changeTime(s, { type: 'points', from: [1000, 3000], to: [2000, 6000] }).subtitles.cues.map((c) => [c.start, c.end]), [[2000, 5000], [6000, 8000]])
  t.eq('frame rate', changeTime(s, { type: 'rate', from: 23.976, to: 25 }).subtitles.cues[1].start, 2877)

  const auto = parseSubtitles('WEBVTT\n\n00:00.000 --> 00:02.000\nso today\n\n00:02.000 --> 00:02.010\nso today\n\n00:02.010 --> 00:04.000\nso today\nwe start.\n\n00:08.000 --> 00:09.000\n[Music]\n\n00:09.000 --> 00:10.000\nNext part')
  t.eq('text from rolling captions', toPlainText(auto, { layout: 'sentences', times: false, skipSounds: true }), 'so today we start.\n\nNext part')
  t.eq('text lines with times', toPlainText(auto, { layout: 'lines', times: true, skipSounds: false }), '[0:00] so today\n[0:02] we start.\n[0:08] [Music]\n[0:09] Next part')
}
