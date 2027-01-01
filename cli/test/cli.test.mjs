/** Runs every tool of the built program on real files. Needs ffmpeg for the audio and video tools. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { before, describe, test } from 'node:test'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { PDFDocument } from 'pdf-lib'
import { at, connect, ok, read, run, write } from './program.mjs'

const TABLE = 'id,name,email,address.city,zip,active\n1,Ada Lovelace,ada@example.com,London,01234,true\n2,Grace Hopper,grace@example.com,New York,10001,false\n3,"Ann, B",ann@example.com,London,00501,true\n'
const LOG = 'Mail anna.berg@example.com, card 4111 1111 1111 1111, call +1 415-555-0134.\nAWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY\n'
const MARKDOWN = (title) => `# ${title}\n\nHello **world**. This is a *test*.\n\n- one\n- two\n\n| Name | City |\n| --- | --- |\n| Ada | London |\n| Grace | New York |\n\nContact: ada@example.com\n`
const SRT = '1\n00:00:02,000 --> 00:00:03,000\nHello there.\n\n2\n00:00:04,000 --> 00:00:06,500\n[music] <i>How</i> are you?\n'

const pagesIn = async (name) => (await PDFDocument.load(read(name))).getPages()
const sizeOf = async (name) => {
  const { width, height } = await loadImage(read(name))
  return `${width}x${height}`
}

const USED = new Set()
const tool = (name, ...args) => {
  USED.add(name)
  return ok(name, ...args)
}

let list
before(async () => {
  list = JSON.parse(await ok('list', '--json'))
  write('a.md', MARKDOWN('Report'))
  write('b.md', MARKDOWN('Annex'))
  write('people.csv', TABLE)
  write('log.txt', LOG)
  write('s.srt', SRT)
  const canvas = createCanvas(400, 200)
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createLinearGradient(0, 0, 400, 200)
  gradient.addColorStop(0, '#e33')
  gradient.addColorStop(1, '#33e')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 400, 200)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 40, 40)
  write('photo.jpg', canvas.toBuffer('image/jpeg', 95))
  write('picture.png', canvas.toBuffer('image/png'))
  write('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#08c"/></svg>')
  const form = await PDFDocument.create()
  const page = form.addPage([400, 300])
  form.getForm().createTextField('Name').addToPage(page, { x: 20, y: 200 })
  form.getForm().createCheckBox('Agree').addToPage(page, { x: 20, y: 150 })
  const country = form.getForm().createDropdown('Country')
  country.addOptions(['Norway', 'Japan'])
  country.addToPage(page, { x: 20, y: 100 })
  write('form.pdf', await form.save())
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=15:duration=4', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', at('clip.mp4')])
  await Promise.all([ok('markdown-to-pdf', 'a.md', 'b.md'), ok('mp4-to-mp3', 'clip.mp4')])
  await ok('merge-pdf', 'a.pdf', 'b.pdf', '-o', 'all.pdf')
})

describe('tools', { concurrency: 4 }, () => {
  test('pages of a PDF', async () => {
    await tool('merge-pdf', 'all.pdf', 'a.pdf', '--pages', '2', '--pages', 'all', '-o', 'picked.pdf')
    assert.match(await tool('pdf-to-text', 'picked.pdf'), /Annex[\s\S]*Report/)
    assert.equal((await tool('split-pdf', 'all.pdf', '-o', 'split')).trim().split('\n').length, 2)
    await tool('split-pdf', 'all.pdf', '--ranges', '1-2', '-o', 'whole.pdf')
    assert.equal((await pagesIn('whole.pdf')).length, 2)
    await tool('extract-pdf-pages', 'all.pdf', '--pages', 'last', '-o', 'last.pdf')
    assert.match(await ok('pdf-to-text', 'last.pdf'), /Annex/)
    await tool('delete-pages-from-pdf', 'all.pdf', '--pages', '2', '-o', 'first.pdf')
    assert.match(await ok('pdf-to-text', 'first.pdf'), /Report/)
    await tool('organize-pdf', 'all.pdf', '--order', '2', '-o', 'turned.pdf')
    assert.match(await ok('pdf-to-text', 'turned.pdf'), /Annex[\s\S]*Report/)
    await tool('rotate-pdf', 'all.pdf', '--angle', '-90', '--pages', '1', '-o', 'rotated.pdf')
    assert.deepEqual((await pagesIn('rotated.pdf')).map((p) => p.getRotation().angle), [270, 0])
  })

  test('changes to a PDF', async () => {
    await tool('add-page-numbers-to-pdf', 'all.pdf', '--format', 'Sheet {n} of {total}', '--start', '5', '-o', 'numbers.pdf')
    assert.match(await ok('pdf-to-text', 'numbers.pdf'), /Sheet 5 of 6[\s\S]*Sheet 6 of 6/)
    await tool('watermark-pdf', 'all.pdf', '--text', 'DRAFT', '--pages', '2', '-o', 'marked.pdf')
    assert.equal((await ok('pdf-to-text', 'marked.pdf')).match(/DRAFT/g).length, 1)
    await ok('watermark-pdf', 'a.pdf', '--image', 'picture.png', '-o', 'stamped.pdf')
    await tool('extract-images-from-pdf', 'stamped.pdf', '-o', 'out-images')
    await tool('fill-pdf-form', 'form.pdf', '--data', '{"Name":"Ada","Agree":true,"Country":"Japan"}')
    const fields = JSON.parse(await ok('fill-pdf-form', 'form-filled.pdf'))
    assert.deepEqual(fields.map((f) => f.value), ['Ada', true, 'Japan'])
    await tool('flatten-pdf', 'form-filled.pdf', '-o', 'flat.pdf')
    assert.match((await run('fill-pdf-form', 'flat.pdf')).err, /no form fields/)
    await tool('pdf-metadata-editor', 'a.pdf', '--title', 'New title', '--clear')
    const details = JSON.parse(await ok('pdf-metadata-editor', 'a-metadata.pdf'))
    assert.deepEqual([details.title, details.producer, details.created], ['New title', '', null])
  })

  test('a smaller PDF', async () => {
    const noise = createCanvas(1600, 2200)
    const ctx = noise.getContext('2d')
    const image = ctx.createImageData(1600, 2200)
    for (let i = 0; i < image.data.length; i++) image.data[i] = i % 4 === 3 ? 255 : (i * 2654435761) >>> 24
    ctx.putImageData(image, 0, 0)
    write('noise.jpg', noise.toBuffer('image/jpeg', 90))
    await tool('images-to-pdf', 'noise.jpg', '--page', 'a4', '-o', 'noise.pdf')
    await tool('compress-pdf', 'noise.pdf', '--level', 'strong', '-o', 'strong.pdf')
    assert.ok(read('strong.pdf').length < read('noise.pdf').length / 2)
    await ok('compress-pdf-to-200kb', 'noise.pdf', '-o', 'small.pdf')
    assert.ok(read('small.pdf').length <= 200 * 1024)
  })

  test('passwords', async () => {
    await tool('password-protect-pdf', 'a.pdf', '--password', 'key')
    assert.match((await run('pdf-to-text', 'a-protected.pdf')).err, /needs its password/)
    assert.match((await run('unlock-pdf', 'a-protected.pdf', '--password', 'no')).err, /wrong/)
    assert.match(await ok('pdf-to-text', 'a-protected.pdf', '--password', 'key'), /Report/)
    await tool('unlock-pdf', 'a-protected.pdf', '--password', 'key', '-o', 'open.pdf')
    assert.match(await ok('pdf-to-text', 'open.pdf'), /Report/)
    await tool('encrypt-file', 'a.md', '--password', 'key')
    assert.ok(!read('a.md.locked').includes('Hello'))
    await ok('encrypt-file', 'a.md.locked', '--password', 'key', '-o', 'back.md')
    assert.deepEqual(read('back.md'), read('a.md'))
  })

  test('a PDF into other files', async () => {
    const markdown = await tool('pdf-to-markdown', 'a.pdf')
    assert.match(markdown, /^# Report\n\nHello world\. This is a test\./)
    assert.match(markdown, /\| Ada \| London \|/)
    await tool('pdf-to-jpg', 'all.pdf', '--dpi', '72', '-o', 'jpg')
    assert.equal(await sizeOf('jpg/all-page-2.jpg'), '595x841')
    await tool('pdf-to-png', 'a.pdf', '--dpi', '72', '-o', 'a.png')
    assert.equal(await sizeOf('a.png'), '595x841')
    await tool('pdf-to-word', 'a.pdf', '-o', 'from-pdf.docx')
    assert.match(await tool('docx-to-text', 'from-pdf.docx'), /Report/)
    await tool('pdf-to-excel', 'a.pdf', '-o', 'from-pdf.xlsx')
    assert.match(await tool('excel-to-csv', 'from-pdf.xlsx'), /Ada,London|Ada,,London/)
    assert.match(await tool('pdf-to-csv', 'a.pdf'), /Ada/)
    await tool('pdf-to-powerpoint', 'a.pdf')
    assert.match(await ok('unzip-files', 'a.pptx', '--list'), /ppt\/slides\/slide1\.xml/)
    const changes = await tool('compare-pdf', 'a.pdf', 'b.pdf', '--report')
    assert.match(changes, /- Report\n.*\+ Annex/s)
    assert.ok(fs.existsSync(at('b-changes.pdf')))
  })

  test('documents', async () => {
    await tool('markdown-to-word', 'a.md')
    assert.match(await tool('docx-to-markdown', 'a.docx'), /# Report[\s\S]*Hello \*\*world\*\*[\s\S]*\| Ada \| London \|/)
    await tool('word-to-pdf', 'a.docx', '-o', 'word.pdf')
    assert.match(await ok('pdf-to-text', 'word.pdf'), /Hello world/)
    await tool('markdown-to-pdf', 'a.md', '-o', 'md.pdf')
    assert.match(await tool('markdown-to-html', 'a.md'), /<h1>Report<\/h1>/)
    write('page.html', '<html><body><h2>Title</h2><p>Some <b>bold</b> text</p></body></html>')
    assert.equal(await tool('html-to-markdown', 'page.html'), '## Title\n\nSome **bold** text\n')
    await tool('text-to-pdf', 'log.txt')
    assert.match(await ok('pdf-to-text', 'log.pdf'), /anna\.berg/)
    await tool('csv-to-excel', 'people.csv')
    await tool('excel-to-pdf', 'people.xlsx', '-o', 'people.pdf')
    assert.match(await ok('pdf-to-text', 'people.pdf'), /Grace Hopper/)
  })

  test('tables and data', async () => {
    const rows = JSON.parse(await tool('csv-to-json', 'people.csv'))
    assert.deepEqual(rows[0], { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', address: { city: 'London' }, zip: '01234', active: true })
    await ok('csv-to-json', 'people.csv', '-o', 'people.json')
    assert.equal(await tool('json-to-csv', 'people.json'), TABLE)
    await ok('csv-to-excel', 'people.csv', '-o', 'typed.xlsx')
    assert.equal(JSON.parse(await tool('excel-to-json', 'typed.xlsx'))[2].zip, '00501')
    await tool('json-to-yaml', 'people.json', '-o', 'people.yaml')
    assert.deepEqual(JSON.parse(await tool('yaml-to-json', 'people.yaml')), rows)
    write('more.csv', 'name,id\nNew,4\nNew,4\n')
    await tool('merge-csv-files', 'people.csv', 'more.csv', '--unique')
    assert.equal(read('merged.csv').toString().trim().split(/\r?\n/).length, 5)
    await tool('split-csv', 'people.csv', '--column', 'address.city', '-o', 'parts')
    assert.deepEqual(fs.readdirSync(at('parts')).sort(), ['people-London.csv', 'people-New York.csv'])
  })

  test('images', async () => {
    for (const to of ['png', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'ico', 'svg']) await tool('image-converter', 'photo.jpg', '--to', to, '-o', `made/photo.${to}`)
    assert.equal(await sizeOf('made/photo.webp'), '400x200')
    await ok('tiff-to-jpg', 'made/photo.tiff', '-o', 'made/again.jpg')
    assert.equal(await sizeOf('made/again.jpg'), '400x200')
    // The icon is the middle of the picture, so its corner is not the white corner of the picture.
    const icon = read('made/photo.ico')
    assert.deepEqual([icon.readUInt16LE(4), icon[6], icon[22]], [4, 16, 32])
    await ok('svg-to-png', 'logo.svg', '--width', '600', '-o', 'logo.png')
    assert.equal(await sizeOf('logo.png'), '600x300')
    await tool('compress-image', 'photo.jpg', '--quality', '40', '-o', 'low.jpg')
    assert.ok(read('low.jpg').length < read('photo.jpg').length)
    await ok('compress-image', 'photo.jpg', '--size', '3kb', '-o', '3kb.jpg')
    assert.ok(read('3kb.jpg').length <= 3 * 1024)
    await tool('resize-image', 'photo.jpg', '--width', '100', '-o', 'thumb.jpg')
    assert.equal(await sizeOf('thumb.jpg'), '100x50')
    await tool('crop-image', 'photo.jpg', '--area', '50x40+10+20', '-o', 'cut.jpg')
    assert.equal(await sizeOf('cut.jpg'), '50x40')
    await tool('rotate-image', 'photo.jpg', '-o', 'upright.jpg')
    assert.equal(await sizeOf('upright.jpg'), '200x400')
    await tool('flip-image', 'picture.png', '-o', 'mirror.png')
    const canvas = createCanvas(400, 200)
    canvas.getContext('2d').drawImage(await loadImage(read('mirror.png')), 0, 0)
    assert.deepEqual([...canvas.getContext('2d').getImageData(395, 5, 1, 1).data], [255, 255, 255, 255])
  })

  test('codes', async () => {
    await tool('qr-code-generator', '--text', 'https://onthisdevice.com', '-o', 'qr.png')
    assert.equal(await tool('qr-code-scanner', 'qr.png'), 'https://onthisdevice.com\n')
    await ok('qr-code-generator', '--text', 'WIFI:T:WPA;S:home;P:pass;;', '--format', 'svg', '-o', 'qr.svg')
    assert.equal(JSON.parse(await ok('qr-code-scanner', 'qr.svg', '--details'))[0].content.kind, 'wifi')
  })

  test('personal data and secrets', async () => {
    const hidden = await tool('redact-text', 'log.txt')
    assert.equal(hidden, 'Mail [EMAIL 1], card [CARD 1], call [PHONE 1].\nAWS_SECRET_ACCESS_KEY=[SECRET 1]\n')
    assert.ok(!/berg|example\.com/i.test(await ok('redact-text', 'log.txt', '--hide', 'berg')))
    const scrubbed = await tool('secrets-scrubber', 'log.txt')
    assert.ok(scrubbed.includes('anna.berg') && !scrubbed.includes('wJalr'))
    await tool('redact-pdf', 'a.pdf', '--hide', 'London', '-o', 'hidden.pdf')
    assert.ok(!/London|ada@/.test((await run('pdf-to-text', 'hidden.pdf')).out))
    assert.match(await tool('pdf-redaction-checker', 'hidden.pdf'), /No hidden or covered text found/)
    await tool('anonymize-csv', 'people.csv', '--column', 'name=drop', '--column', 'email=hash', '--column', 'id=keep')
    const [header, first] = read('people-anonymized.csv').toString().split(/\r?\n/)
    assert.equal(header, 'id,email,address.city,zip,active')
    assert.match(first, /^1,[0-9a-f]{16},/)
    write('net.har', JSON.stringify({ log: { entries: [{ request: { url: 'https://a.example/?token=abc123', headers: [{ name: 'Cookie', value: 'sid=77' }] }, response: {} }] } }))
    await tool('har-sanitizer', 'net.har')
    assert.ok(!/abc123|sid=77/.test(read('net-clean.har').toString()))
  })

  test('hidden data of a photo', async () => {
    // A JPG with the camera "Cam" and the orientation 6 in its EXIF block.
    const tiff = Buffer.from('49492a0008000000' + '0200' + '0f01020004000000' + '43616d00' + '1201030001000000' + '06000000' + '00000000', 'hex')
    const exif = Buffer.concat([Buffer.from([0xff, 0xe1, 0, tiff.length + 8]), Buffer.from('Exif\0\0'), tiff])
    const jpg = read('photo.jpg')
    write('camera.jpg', Buffer.concat([jpg.subarray(0, 2), exif, jpg.subarray(2)]))
    assert.equal(JSON.parse(await tool('image-metadata-viewer', 'camera.jpg')).Make, 'Cam')
    await tool('remove-metadata', 'camera.jpg')
    assert.equal(JSON.parse(await ok('image-metadata-viewer', 'camera-clean.jpg')).Make, undefined)
    assert.equal(await sizeOf('camera-clean.jpg'), '200x400')
  })

  test('archives', async () => {
    write('folder/one.txt', 'one')
    write('folder/deep/two.txt', 'two')
    await tool('zip-files', 'folder', 'a.md', '-o', 'pack.zip')
    await tool('unzip-files', 'pack.zip', '-o', 'unpacked')
    assert.equal(read('unpacked/pack/folder/deep/two.txt').toString(), 'two')
    assert.equal((await ok('unzip-files', 'pack.zip', '--only', 'one', '-o', 'some')).trim().split('\n').length, 1)
  })

  test('subtitles', async () => {
    await tool('srt-to-vtt', 's.srt')
    assert.match(read('s.vtt').toString(), /^WEBVTT\n\n00:00:02\.000 --> 00:00:03\.000/)
    await tool('vtt-to-srt', 's.vtt', '-o', 'again.srt')
    await tool('shift-subtitles', 'again.srt', '--by', '-1.5', '-o', 'early.srt')
    assert.match(read('early.srt').toString(), /00:00:00,500 --> 00:00:01,500/)
    assert.equal(await tool('srt-to-text', 's.srt'), 'Hello there. How are you?\n')
  })

  test('video', async () => {
    await tool('video-converter', 'clip.mp4', '--to', 'gif', '--end', '1', '--width', '160', '-o', 'clip.gif')
    assert.equal(await sizeOf('clip.gif'), '160x90')
    await tool('compress-video', 'clip.mp4', '--size', '100kb', '-o', '100kb.mp4')
    assert.ok(read('100kb.mp4').length <= 100 * 1024)
    await tool('trim-video', 'clip.mp4', '--start', '1', '--end', '0:02', '-o', 'part.mp4')
    await tool('mute-video', 'part.mp4', '-o', 'silent.mp4')
    assert.match((await run('mp4-to-mp3', 'silent.mp4')).err, /has no sound/)
    assert.equal((await tool('extract-frames-from-video', 'clip.mp4', '--at', '0.5,0:02', '-o', 'frames')).trim().split('\n').length, 2)
  })

  test('sound', async () => {
    const seconds = (name) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', at(name)]))
    await tool('audio-converter', 'clip.mp3', '--to', 'wav', '--mono', '--rate', '16000', '-o', 'clip.wav')
    assert.ok(Math.abs(read('clip.wav').length - 128_000) < 4000)
    await tool('trim-audio', 'clip.mp3', '--start', '1', '--end', '3', '-o', 'two.mp3')
    assert.ok(Math.abs(seconds('two.mp3') - 2) < 0.2)
    await tool('audio-speed-changer', 'clip.wav', '--speed', '2', '-o', 'fast.wav')
    assert.ok(Math.abs(seconds('fast.wav') - 2) < 0.2)
    for (const [name, ...args] of [['normalize-audio'], ['volume-booster', '--db', '-6'], ['reverse-audio']]) await tool(name, 'clip.wav', ...args, '-o', `${name}.wav`)
  })

  test('the command line', async () => {
    write('keep.pdf', 'mine')
    const taken = await run('merge-pdf', 'a.pdf', 'b.pdf', '-o', 'keep.pdf')
    assert.deepEqual([taken.code, read('keep.pdf').toString()], [2, 'mine'])
    await ok('merge-pdf', 'a.pdf', 'b.pdf', '-o', 'keep.pdf', '--force')
    assert.equal((await pagesIn('keep.pdf')).length, 2)
    const result = JSON.parse(await ok('rotate-pdf', 'a.pdf', '--json', '-o', 'r.pdf'))
    assert.equal(fs.realpathSync(result.files[0].path), fs.realpathSync(at('r.pdf')))
    assert.match((await run('merge-pdff', 'a.pdf')).err, /Did you mean merge-pdf/)
    assert.match((await run('remove-background', 'photo.jpg')).err, /https:\/\/onthisdevice\.com\/remove-background/)
    assert.match((await run('merge-pdf', 'a.pdf', 'photo.jpg')).err, /does not take \.jpg files/)
    assert.match((await run('split-pdf', 'nothing.pdf')).err, /There is no file nothing\.pdf/)
    assert.equal((await run('resize-image', 'photo.jpg', '--width', 'wide')).code, 2)
    assert.match(await ok('help', 'merge-pdf'), /onthisdevice merge-pdf <files\.\.\.>/)
  })

  test('the MCP server', async (t) => {
    fs.symlinkSync(at('log.txt'), write('room/a.md', MARKDOWN('Inside')).replace('a.md', 'link.txt'))
    const [client, limited] = await Promise.all([connect(t), connect(t, '--allow', at('room'), '--only', 'privacy,document')])
    assert.equal(client.server.serverInfo.name, 'onthisdevice')
    const { tools } = (await client.request('tools/list', {})).result
    assert.deepEqual(tools.map((t) => t.name), list.map((t) => t.name.replaceAll('-', '_')))
    assert.ok(tools.every((t) => t.description && t.inputSchema.type === 'object'))
    const merged = await client.call('merge_pdf', { files: [at('a.pdf'), at('b.pdf')], output: at('mcp.pdf') })
    assert.match(merged.text, /Merged 2 files into 2 pages/)
    assert.equal((await client.call('merge_pdf', { files: [at('a.pdf'), at('b.pdf')], output: at('mcp.pdf') })).isError, true)
    assert.match((await client.call('pdf_to_text', { files: [at('a.pdf')] })).text, /Hello world/)
    assert.equal((await client.call('redact_text', { files: ['-'] })).isError, true)
    assert.equal((await client.call('merge_pdf', { files: [at('a.pdf')] })).isError, true)

    const names = (await limited.request('tools/list', {})).result.tools.map((t) => t.name)
    assert.ok(names.includes('redact_text') && !names.includes('merge_pdf'))
    assert.equal((await limited.call('redact_text', { files: [at('room', 'a.md')] })).isError, false)
    for (const file of [at('log.txt'), at('room', 'link.txt'), at('room', '..', 'log.txt')]) assert.match((await limited.call('redact_text', { files: [file] })).text, /outside the allowed folders/)
    assert.match((await limited.call('redact_text', { files: [at('room', 'a.md')], output: at('leak.txt') })).text, /outside the allowed folders/)
  })
})

test('the package and its entry in the MCP Registry agree', () => {
  const json = (file) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8'))
  const [manifest, entry] = [json('../package.json'), json('../server.json')]
  assert.deepEqual([entry.name, entry.version, entry.packages[0].identifier, entry.packages[0].version], [manifest.mcpName, manifest.version, manifest.name, manifest.version])
  assert.ok(entry.description.length <= 100)
})

test('every tool has a test and a page on the site', () => {
  const pages = new Set(JSON.parse(fs.readFileSync(new URL('../dist/site-tools.json', import.meta.url), 'utf8')))
  const names = list.map((t) => t.name)
  assert.equal(new Set(names).size, names.length)
  // These two tools do the work of several pages.
  const grouped = new Set(['images-to-pdf', 'image-converter'])
  assert.deepEqual(names.filter((n) => !pages.has(n) && !grouped.has(n)), [])
  assert.deepEqual(names.filter((n) => !USED.has(n)), [])
  assert.deepEqual(list.filter((t) => !t.about.endsWith('.')).map((t) => t.name), [])
})
