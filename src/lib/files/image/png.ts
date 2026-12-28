/** Puts an ICC color profile into a finished PNG file. */
import { zlibSync } from 'fflate'
import { crc32 } from '../archive/crc32'

export function withPngProfile(png: Uint8Array, profile: Uint8Array): Uint8Array<ArrayBuffer>[] {
  const packed = zlibSync(profile)
  const name = new TextEncoder().encode('icc')
  const body = new Uint8Array(4 + name.length + 2 + packed.length)
  body.set(new TextEncoder().encode('iCCP'))
  body.set(name, 4)
  body.set(packed, 4 + name.length + 2)
  const chunk = new Uint8Array(body.length + 8)
  const v = new DataView(chunk.buffer)
  v.setUint32(0, body.length - 4)
  chunk.set(body, 4)
  v.setUint32(4 + body.length, crc32(body))
  // The profile belongs right after the header chunk, which ends at byte 33.
  return [png.slice(0, 33), chunk, png.slice(33)]
}
