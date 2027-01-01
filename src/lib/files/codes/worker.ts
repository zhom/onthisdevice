/** Decodes codes off the main thread. */
import { serveJobs } from '../jobs'
import { openPicture, scan } from './scan'
import type { ScanRequest, ScanResult } from './types'

serveJobs<ScanRequest, ScanResult>(async (request) => {
  const bitmap = request.type === 'frame' ? request.bitmap : await openPicture(request.file)
  try {
    return await scan(bitmap, request.type === 'frame')
  } finally {
    bitmap.close()
  }
})
