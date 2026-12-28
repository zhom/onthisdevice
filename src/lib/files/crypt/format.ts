/**
 * The encrypted file format "OTDFILE1".
 *
 * Header, 64 bytes, numbers big-endian:
 *    0   8  "OTDFILE1"
 *    8   4  Argon2id memory in KiB
 *   12   4  Argon2id passes
 *   16   4  Argon2id lanes
 *   20   4  chunk size: plain bytes in each chunk but the last
 *   24  16  salt
 *   40   7  nonce prefix
 *   47   1  zero
 *   48  16  password check
 *
 * Argon2id (password as NFKC UTF-8, salt) gives 48 bytes: 32 for the AES-256 key, then 16 for
 * the password check. The check costs an attacker as much per guess as trying the first chunk.
 *
 * The plain stream is: 2 bytes length of the name, the name in UTF-8, the content of the file.
 * It is cut into chunks. Each chunk is AES-256-GCM with
 *   nonce = nonce prefix (7) + chunk number (4) + 1 for the last chunk, else 0 (1)
 *   additional data = the header
 * and is stored as cipher text followed by the 16-byte tag. A chunk that is moved, removed or
 * cut off does not open, because its number and the last-chunk mark are part of the nonce.
 */
import { argon2id } from 'hash-wasm'
import { BlobSink, readRange } from '../archive/chunks'
import { cleanName } from '../archive/names'
import { UserError, type Report } from '../jobs'

const MAGIC = 'OTDFILE1'
export const HEADER_BYTES = 64
const TAG = 16
export const EXTENSION = '.locked'

export interface Cost {
  memoryKiB: number
  passes: number
  lanes: number
}

/** The second recommended setting of RFC 9106: about half a second on a laptop. */
export const DEFAULT_COST: Cost = { memoryKiB: 65_536, passes: 3, lanes: 4 }
const CHUNK_BYTES = 1024 * 1024

export async function isLocked(file: Blob): Promise<boolean> {
  return new TextDecoder().decode(await readRange(file, 0, 8)) === MAGIC
}

interface Keys {
  key: CryptoKey
  check: Uint8Array
}

async function deriveKeys(password: string, salt: Uint8Array, cost: Cost): Promise<Keys> {
  const out = await argon2id({ password: password.normalize('NFKC'), salt, memorySize: cost.memoryKiB, iterations: cost.passes, parallelism: cost.lanes, hashLength: 48, outputType: 'binary' })
  const key = await crypto.subtle.importKey('raw', out.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt'])
  return { key, check: out.slice(32, 48) }
}

function nonce(header: Uint8Array, index: number, last: boolean): Uint8Array<ArrayBuffer> {
  const n = new Uint8Array(12)
  n.set(header.subarray(40, 47))
  new DataView(n.buffer).setUint32(7, index)
  n[11] = last ? 1 : 0
  return n
}

export interface LockOptions {
  cost?: Cost
  chunkBytes?: number
}

export async function lockFile(file: Blob, name: string, password: string, report?: Report, { cost = DEFAULT_COST, chunkBytes = CHUNK_BYTES }: LockOptions = {}): Promise<Blob> {
  const header = new Uint8Array(HEADER_BYTES)
  const v = new DataView(header.buffer)
  header.set(new TextEncoder().encode(MAGIC))
  v.setUint32(8, cost.memoryKiB)
  v.setUint32(12, cost.passes)
  v.setUint32(16, cost.lanes)
  v.setUint32(20, chunkBytes)
  crypto.getRandomValues(header.subarray(24, 47))
  const { key, check } = await deriveKeys(password, header.slice(24, 40), cost)
  header.set(check, 48)

  let nameBytes = new TextEncoder().encode(name)
  if (nameBytes.length > 1024) nameBytes = new TextEncoder().encode('file')
  const intro = new Uint8Array(2 + nameBytes.length)
  new DataView(intro.buffer).setUint16(0, nameBytes.length)
  intro.set(nameBytes, 2)

  const plain = new Blob([intro, file])
  const out = new BlobSink()
  out.write(header)
  const chunks = Math.ceil(plain.size / chunkBytes)
  for (let i = 0; i < chunks; i++) {
    const data = await readRange(plain, i * chunkBytes, Math.min(plain.size, (i + 1) * chunkBytes))
    const iv = nonce(header, i, i === chunks - 1)
    out.write(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, data)))
    report?.((i + 1) / chunks)
  }
  return out.toBlob('application/octet-stream')
}

const DAMAGED = 'The password is right, but the file was changed or damaged after it was locked. Use another copy of it.'

export async function unlockFile(file: Blob, password: string, report?: Report): Promise<{ name: string; blob: Blob }> {
  const header = await readRange(file, 0, HEADER_BYTES)
  if (header.length < HEADER_BYTES || !(await isLocked(file))) throw new UserError('This file was not locked with this page, or its start is damaged.')
  const v = new DataView(header.buffer)
  const cost: Cost = { memoryKiB: v.getUint32(8), passes: v.getUint32(12), lanes: v.getUint32(16) }
  const chunkBytes = v.getUint32(20)
  // Limits keep a hostile header from taking all the memory or time of the page.
  const sane = cost.memoryKiB >= 8 * cost.lanes && cost.memoryKiB <= 1_048_576 && cost.passes >= 1 && cost.passes <= 20 && cost.lanes >= 1 && cost.lanes <= 16 && chunkBytes >= 1 && chunkBytes <= 64 * 1024 * 1024
  if (!sane) throw new UserError('The header of this file has values that this page does not accept. The file is damaged.')
  const { key, check } = await deriveKeys(password, header.slice(24, 40), cost)
  if (check.reduce((diff, b, i) => diff | (b ^ header[48 + i]), 0) !== 0) throw new UserError('The password is wrong. Check capital letters, spaces and the keyboard language.')

  const step = chunkBytes + TAG
  const chunks = Math.ceil((file.size - HEADER_BYTES) / step)
  if (chunks < 1) throw new UserError(DAMAGED)
  const out = new BlobSink()
  let name = ''
  let skip = -1
  for (let i = 0; i < chunks; i++) {
    const at = HEADER_BYTES + i * step
    const data = await readRange(file, at, Math.min(file.size, at + step))
    let plain: Uint8Array
    try {
      plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce(header, i, i === chunks - 1), additionalData: header }, key, data))
    } catch {
      throw new UserError(DAMAGED)
    }
    if (skip < 0) {
      if (chunkBytes < 1026 && chunks > 1) throw new UserError('The chunk size of this file is too small for this page.')
      const length = plain.length >= 2 ? new DataView(plain.buffer).getUint16(0) : plain.length
      if (2 + length > plain.length) throw new UserError(DAMAGED)
      name = new TextDecoder().decode(plain.subarray(2, 2 + length))
      skip = 2 + length
      plain = plain.subarray(skip)
    }
    out.write(plain)
    report?.((i + 1) / chunks)
  }
  return { name: cleanName(name).path.split('/').pop() || 'file', blob: out.toBlob('application/octet-stream') }
}

/** 20 characters in groups of 4, about 98 bits. Letters and digits that look alike are left out. */
export function strongPassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789'
  const out: string[] = []
  while (out.length < 20) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && out.length < 20) out.push(letters[b % 31])
  }
  return out.join('').replace(/(.{4})(?=.)/g, '$1-')
}
