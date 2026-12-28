import { serveJobs } from '../jobs'
import { EXTENSION, lockFile, unlockFile } from './format'

export interface CryptRequest {
  type: 'lock' | 'unlock'
  file: File
  password: string
}

export interface CryptResult {
  name: string
  blob: Blob
}

serveJobs<CryptRequest, CryptResult>(async ({ type, file, password }, report) =>
  type === 'unlock' ? unlockFile(file, password, report) : { name: `${file.name}${EXTENSION}`, blob: await lockFile(file, file.name, password, report) },
)
