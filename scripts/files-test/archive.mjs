import { gzipSync, deflateRawSync } from 'node:zlib'
import { crc32 as nodeCrc } from 'node:zlib'
import { cleanName, uniqueNames } from '../../src/lib/files/archive/names.ts'
import { crc32 } from '../../src/lib/files/archive/crc32.ts'
import { openArchive } from '../../src/lib/files/archive/open.ts'
import { writeZip } from '../../src/lib/files/archive/zip-write.ts'
import { isLarge } from '../../src/lib/files/archive/types.ts'

const enc = (s) => new TextEncoder().encode(s)

/** A minimal ZIP builder for hostile files that no normal tool writes. */
function rawZip(files) {
  const parts = []
  const dir = []
  let at = 0
  for (const f of files) {
    const name = typeof f.name === 'string' ? Buffer.from(f.name) : Buffer.from(f.name)
    const body = Buffer.from(f.body ?? '')
    const data = f.data ?? deflateRawSync(body)
    const h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0)
    h.writeUInt16LE(f.method ?? 8, 8)
    h.writeUInt16LE(name.length, 26)
    const offset = f.offset ?? at
    if (f.offset === undefined) {
      parts.push(h, name, data)
      at += 30 + name.length + data.length
    }
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0)
    c.writeUInt16LE(f.flags ?? 0, 8)
    c.writeUInt16LE(f.method ?? 8, 10)
    c.writeUInt32LE(f.crc ?? nodeCrc(body), 16)
    c.writeUInt32LE(data.length, 20)
    c.writeUInt32LE(f.size ?? body.length, 24)
    c.writeUInt16LE(name.length, 28)
    c.writeUInt32LE(offset, 42)
    dir.push(c, name)
  }
  const d = Buffer.concat(dir)
  const e = Buffer.alloc(22)
  e.writeUInt32LE(0x06054b50, 0)
  e.writeUInt16LE(files.length, 8)
  e.writeUInt16LE(files.length, 10)
  e.writeUInt32LE(d.length, 12)
  e.writeUInt32LE(at, 16)
  return new Blob([Buffer.concat([...parts, d, e])])
}

function tarHeader(name, size, type = '0') {
  const h = Buffer.alloc(512)
  h.write(name, 0)
  h.write('0000644\0', 100)
  h.write(size.toString(8).padStart(11, '0') + '\0', 124)
  h.write('15000000000\0', 136)
  h.write('        ', 148)
  h.write(type, 156)
  h.write('ustar\0' + '00', 257)
  const sum = h.reduce((a, b) => a + b, 0)
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148)
  return h
}
const pad = (b) => Buffer.concat([b, Buffer.alloc((512 - (b.length % 512)) % 512)])
const textOf = async (archive, id) => (await archive.extract(id)).text()

export async function run(t) {
  t.eq('plain name', cleanName('a/b.txt'), { path: 'a/b.txt', changed: false })
  t.eq('traversal', cleanName('../../etc/passwd'), { path: 'etc/passwd', changed: true })
  t.eq('windows traversal', cleanName('..\\..\\x.dll'), { path: 'x.dll', changed: true })
  t.eq('absolute', cleanName('/etc/x'), { path: 'etc/x', changed: true })
  t.eq('drive', cleanName('C:\\Windows\\x'), { path: 'Windows/x', changed: true })
  t.eq('only dots', cleanName('../..'), { path: 'unnamed', changed: true })
  t.eq('reserved', cleanName('a/CON.txt').path, 'a/_CON.txt')
  t.eq('direction mark', cleanName('photo\u202egpj.exe').path, 'photo_gpj.exe')
  t.eq('unique', uniqueNames(['a.txt', 'A.txt', 'd/a.txt', 'a.txt', '.env', '.env']), ['a.txt', 'A (2).txt', 'd/a.txt', 'a (3).txt', '.env', '.env (2)'])

  const big = Buffer.alloc(300_001, 'the quick brown fox ')
  t.eq('crc32', crc32(big), nodeCrc(big))
  t.eq('crc32 in chunks', crc32(big.subarray(1003), crc32(big.subarray(0, 1003))), nodeCrc(big))

  // Round trip through the own writer.
  const noise = crypto.getRandomValues(new Uint8Array(50_000))
  const when = Date.UTC(2026, 2, 4, 5, 6, 7)
  const zip = await writeZip([{ path: 'docs/ä ü.txt', file: new Blob([big]), modified: when }, { path: 'noise.bin', file: new Blob([noise]), modified: when }, { path: 'empty', file: new Blob([]), modified: when }], 6)
  let a = await openArchive(zip, 'x.zip')
  t.eq('zip names', a.info.entries.map((e) => e.path), ['docs/ä ü.txt', 'noise.bin', 'empty'])
  t.eq('zip time', a.info.entries[0].modified, when)
  t.check('text is smaller', a.info.entries[0].packedSize < 3000)
  t.eq('noise is stored', a.info.entries[1].packedSize, 50_000)
  t.check('zip text', (await textOf(a, 0)) === big.toString())
  t.check('zip noise', Buffer.from(await (await a.extract(1)).arrayBuffer()).equals(Buffer.from(noise)))
  t.eq('zip empty', (await a.extract(2)).size, 0)

  a = await openArchive(rawZip([{ name: '../../evil.sh', body: 'x' }, { name: [0x81, 0x2e, 0x74], body: 'y' }]), 'x.zip')
  t.eq('hostile name', a.info.entries[0].path, 'evil.sh')
  t.eq('hostile notice', a.info.notices, ['renamed'])
  t.eq('cp437 name', a.info.entries[1].path, 'ü.t')
  await t.fails('grows past its header', async () => (await openArchive(rawZip([{ name: 'a', body: 'x'.repeat(100_000), size: 10 }]), 'x')).extract(0), /more than the size/)
  await t.fails('bad crc', async () => (await openArchive(rawZip([{ name: 'a', body: 'abc', crc: 1 }]), 'x')).extract(0), /check sum/)
  await t.fails('overlap', () => openArchive(rawZip([{ name: 'a', body: 'abc' }, { name: 'b', body: 'abc', offset: 0 }]), 'x'), /ZIP bombs/)
  await t.fails('encrypted', async () => (await openArchive(rawZip([{ name: 'a', body: 'abc', flags: 1 }]), 'x')).extract(0), /password/)
  await t.fails('lzma', async () => (await openArchive(rawZip([{ name: 'a', body: 'abc', method: 14 }]), 'x')).extract(0), /method 14/)
  await t.fails('cut zip', () => openArchive(zip.slice(0, zip.size - 40), 'x.zip'), /damaged/)
  await t.fails('not an archive', () => openArchive(new Blob([enc('hello')]), 'x.zip'), /damaged/)
  await t.fails('rar', () => openArchive(new Blob([enc('Rar!\x1a\x07\x00')]), 'x.rar'), /RAR/)
  // A self-extracting ZIP has a program in front.
  a = await openArchive(new Blob([new Uint8Array(777), zip]), 'x.exe')
  t.check('zip after other data', (await textOf(a, 0)) === big.toString())

  t.eq('large ratio', isLarge(200 * 1024 ** 2, 1024 ** 2), true)
  t.eq('normal ratio', isLarge(200 * 1024 ** 2, 20 * 1024 ** 2), false)

  const long = 'long/'.repeat(30) + 'name.txt'
  const pax = (() => {
    const body = `path=${long}\n`
    let n = body.length + 3
    if (String(n).length !== 2) n = body.length + 4
    return Buffer.from(`${n} ${body}`)
  })()
  const tar = Buffer.concat([
    tarHeader('dir/', 0, '5'),
    tarHeader('dir/a.txt', 5), pad(Buffer.from('hello')),
    tarHeader('pax', pax.length, 'x'), pad(pax),
    tarHeader('short', 3), pad(Buffer.from('abc')),
    tarHeader('../up', 1), pad(Buffer.from('u')),
    tarHeader('link', 0, '2'),
    Buffer.alloc(1024),
  ])
  a = await openArchive(new Blob([tar]), 'x.tar')
  t.eq('tar names', a.info.entries.map((e) => e.path), ['dir/', 'dir/a.txt', long, 'up', 'link'])
  t.eq('tar content', [await textOf(a, 1), await textOf(a, 2)], ['hello', 'abc'])
  t.eq('tar link', a.info.entries[4].blocked, 'link')
  a = await openArchive(new Blob([gzipSync(tar)]), 'x.tgz')
  t.eq('tar.gz', [a.info.format, await textOf(a, 1)], ['tar.gz', 'hello'])
  a = await openArchive(new Blob([tar.subarray(0, 1026)]), 'x.tar')
  t.eq('cut tar', [a.info.notices, a.info.entries.length], [['truncated'], 1])

  a = await openArchive(new Blob([gzipSync(big)]), 'log.txt.gz')
  t.eq('gz name', [a.info.format, a.info.entries[0].path, a.info.entries[0].size], ['gz', 'log.txt', big.length])
  a = await openArchive(new Blob([gzipSync('one '), gzipSync('two')]), 'm.gz')
  t.eq('gz with two members', await textOf(a, 0), 'one two')
  const cut = gzipSync(big)
  await t.fails('cut gz', () => openArchive(new Blob([cut.subarray(0, cut.length - 30)]), 'x.gz'), /damaged/)
}
