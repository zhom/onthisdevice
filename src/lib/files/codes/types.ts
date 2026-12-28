export interface FoundCode {
  text: string
  /** Format id of the decoder, for example "QRCode" or "EAN13". */
  format: string
  formatLabel: string
  binary: boolean
  /** Corner points in source pixels, clockwise from the top left. */
  corners: { x: number; y: number }[]
  /** Error correction level of a QR code, or an empty string. */
  ecLevel: string
}

export type ScanRequest =
  | { type: 'file'; file: Blob }
  /** One camera frame. A single quick pass, because the next frame comes soon. */
  | { type: 'frame'; bitmap: ImageBitmap }

export interface ScanResult {
  codes: FoundCode[]
  width: number
  height: number
}
