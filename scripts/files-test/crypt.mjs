import { HEADER_BYTES, isLocked, lockFile, strongPassword, unlockFile } from '../../src/lib/files/crypt/format.ts'

const cost = { memoryKiB: 64, passes: 1, lanes: 1 }
const bytes = async (b) => new Uint8Array(await b.arrayBuffer())

export async function run(t) {
  const data = crypto.getRandomValues(new Uint8Array(10_000))
  const opts = { cost, chunkBytes: 2048 }
  const locked = await lockFile(new Blob([data]), 'rapport é.pdf', 'pässword', undefined, opts)
  t.eq('is locked', [await isLocked(locked), await isLocked(new Blob(['plain text']))], [true, false])
  const intro = 2 + new TextEncoder().encode('rapport é.pdf').length
  t.eq('size', locked.size, HEADER_BYTES + data.length + intro + Math.ceil((data.length + intro) / 2048) * 16)
  const back = await unlockFile(locked, 'pässword')
  t.eq('name', back.name, 'rapport é.pdf')
  t.check('content', Buffer.from(await bytes(back.blob)).equals(Buffer.from(data)))
  t.check('NFD password opens NFC lock', (await unlockFile(locked, 'pässword'.normalize('NFD'))).blob.size === data.length)
  t.check('the name is not readable', !new TextDecoder().decode(await bytes(locked)).includes('rapport'))
  await t.fails('wrong password', () => unlockFile(locked, 'password'), /password is wrong/)

  const raw = await bytes(locked)
  const damaged = async (name, change) => t.fails(name, () => unlockFile(new Blob([change(raw.slice())]), 'pässword'), /changed or damaged/)
  const step = 2048 + 16
  await damaged('one bit flipped', (b) => ((b[HEADER_BYTES + 5000] ^= 1), b))
  await damaged('cut at a chunk edge', (b) => b.slice(0, HEADER_BYTES + step * 2))
  await damaged('cut to the header', (b) => b.slice(0, HEADER_BYTES))
  await damaged('two chunks swapped', (b) => {
    const a = b.slice(HEADER_BYTES, HEADER_BYTES + step)
    b.copyWithin(HEADER_BYTES, HEADER_BYTES + step, HEADER_BYTES + step * 2)
    b.set(a, HEADER_BYTES + step)
    return b
  })
  await damaged('bytes added', (b) => Buffer.concat([b, Buffer.alloc(40)]))
  await damaged('chunk size changed', (b) => (new DataView(b.buffer).setUint32(20, 4096), b))
  await t.fails('hostile memory cost', () => {
    const b = raw.slice()
    new DataView(b.buffer).setUint32(8, 4_000_000)
    return unlockFile(new Blob([b]), 'pässword')
  }, /does not accept/)
  await t.fails('other file', () => unlockFile(new Blob([new Uint8Array(200)]), 'x'), /not locked/)

  for (const size of [0, 2048 - 6, 2048 - 5, 4096]) {
    const f = await unlockFile(await lockFile(new Blob([data.slice(0, size)]), 'abcd', 'x', undefined, opts), 'x')
    t.eq(`size ${size}`, f.blob.size, size)
  }
  t.check('names cannot leave the folder', (await unlockFile(await lockFile(new Blob(['a']), '../../x.sh', 'x', undefined, opts), 'x')).name === 'x.sh')
  t.check('strong password', /^([a-z2-9]{4}-){4}[a-z2-9]{4}$/.test(strongPassword()) && strongPassword() !== strongPassword())
}
