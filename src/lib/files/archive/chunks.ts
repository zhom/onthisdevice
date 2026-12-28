/** Reads and collects big data in pieces, so a file of several gigabytes never sits in memory at once. */

export const CHUNK = 4 * 1024 * 1024

export async function readRange(blob: Blob, start: number, end: number): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await blob.slice(start, end).arrayBuffer())
}

/** Collects output. Full pieces go into a Blob, which the browser can keep on disk. */
export class BlobSink {
  size = 0
  private parts: Blob[] = []
  private waiting: Uint8Array<ArrayBuffer>[] = []
  private waitingSize = 0

  write(data: Uint8Array): void {
    if (data.length === 0) return
    this.waiting.push(data.slice())
    this.waitingSize += data.length
    this.size += data.length
    if (this.waitingSize >= 4 * CHUNK) this.flush()
  }

  append(blob: Blob): void {
    this.flush()
    this.parts.push(blob)
    this.size += blob.size
  }

  private flush(): void {
    if (this.waiting.length > 0) this.parts.push(new Blob(this.waiting))
    this.waiting = []
    this.waitingSize = 0
  }

  toBlob(type = ''): Blob {
    this.flush()
    return new Blob(this.parts, { type })
  }
}
