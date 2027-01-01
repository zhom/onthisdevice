/** The orientation number in an Exif block: 1 is upright. */
export function exifOrientation(exif: Uint8Array | null): number {
  if (!exif || exif.length < 14) return 1
  const v = new DataView(exif.buffer, exif.byteOffset, exif.byteLength)
  const little = v.getUint16(0) === 0x4949
  const at = v.getUint32(4, little)
  if (at + 2 > exif.length) return 1
  const count = v.getUint16(at, little)
  for (let i = 0; i < count && at + 14 + i * 12 <= exif.length; i++) {
    const entry = at + 2 + i * 12
    if (v.getUint16(entry, little) === 0x0112) return v.getUint16(entry + 8, little)
  }
  return 1
}
