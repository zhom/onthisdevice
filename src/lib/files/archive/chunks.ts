/** Reads and collects big data in pieces, so a file of several gigabytes never sits in memory at once. */

export const CHUNK = 4 * 1024 * 1024

export async function readRange(blob: Blob, start: number, end: number): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await blob.slice(start, end).arrayBuffer())
}

const BUFFER = 1024 * 1024

/** Collects output. Full pieces go into a Blob, which the browser can keep on disk. */
export class BlobSink {
  size = 0
  private parts: Blob[] = []
  private waiting: Uint8Array<ArrayBuffer>[] = []
  private waitingSize = 0
  /** Small writes gather here, so a million short rows do not become a million arrays. */
  private buffer = new Uint8Array(0)
  private used = 0

  write(data: Uint8Array): void {
    this.size += data.length
    if (data.length < BUFFER / 4) {
      if (this.used + data.length > BUFFER) this.closeBuffer()
      this.reserve(this.used + data.length)
      this.buffer.set(data, this.used)
      this.used += data.length
      return
    }
    this.closeBuffer()
    this.keep(data.slice())
  }

  append(blob: Blob): void {
    this.flush()
    this.parts.push(blob)
    this.size += blob.size
  }

  /** The buffer starts small, because a split can have thousands of sinks at once. */
  private reserve(size: number): void {
    if (this.buffer.length >= size) return
    const next = new Uint8Array(Math.min(BUFFER, Math.max(4096, this.buffer.length * 2, size)))
    next.set(this.buffer.subarray(0, this.used))
    this.buffer = next
  }

  private closeBuffer(): void {
    if (this.used > 0) this.keep(this.used === this.buffer.length ? this.buffer : this.buffer.slice(0, this.used))
    this.buffer = new Uint8Array(0)
    this.used = 0
  }

  private keep(data: Uint8Array<ArrayBuffer>): void {
    this.waiting.push(data)
    this.waitingSize += data.length
    if (this.waitingSize >= 4 * CHUNK) this.release()
  }

  private release(): void {
    if (this.waiting.length > 0) this.parts.push(new Blob(this.waiting))
    this.waiting = []
    this.waitingSize = 0
  }

  private flush(): void {
    this.closeBuffer()
    this.release()
  }

  toBlob(type = ''): Blob {
    this.flush()
    return new Blob(this.parts, { type })
  }
}
