/** The live camera picture. Sends a frame to the reader, waits for the answer, then sends the next. */
import { useEffect, useRef, useState } from 'react'
import { Flashlight, FlashlightOff, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { JobWorker } from '@/lib/files/jobs'
import type { FoundCode, ScanRequest, ScanResult } from '@/lib/files/codes/types'
import { SelectField, SwitchField } from '../shared/fields'
import { Outlines } from './Outlines'
import type { Camera } from './useCamera'

/** Pause between two frames. The reader itself takes 5 to 40 ms. */
const FRAME_GAP_MS = 90

export function CameraView({ camera, reader, keepGoing, onKeepGoing, onCodes }: { camera: Camera; reader: JobWorker<ScanRequest, ScanResult>; keepGoing: boolean; onKeepGoing: (on: boolean) => void; onCodes: (codes: FoundCode[]) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [seen, setSeen] = useState<ScanResult | null>(null)
  const latest = useRef(onCodes)
  useEffect(() => {
    latest.current = onCodes
  })

  useEffect(() => {
    const video = videoRef.current
    if (!video || !camera.stream) return
    video.srcObject = camera.stream
    void video.play().catch(() => {})
    let stopped = false
    let timer = 0
    const next = () => {
      if (!stopped) timer = window.setTimeout(() => void tick(), FRAME_GAP_MS)
    }
    const tick = async () => {
      if (document.hidden || video.videoWidth === 0) return next()
      try {
        const bitmap = await createImageBitmap(video)
        if (stopped) return bitmap.close()
        const result = await reader.run({ type: 'frame', bitmap }, { transfer: [bitmap] })
        if (stopped) return
        setSeen(result.codes.length > 0 ? result : null)
        if (result.codes.length > 0) latest.current(result.codes)
      } catch {
        // A dropped frame does not matter; the next one follows.
      }
      next()
    }
    next()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      video.srcObject = null
    }
  }, [camera.stream, reader])

  return (
    <div className="space-y-4 rounded-xl bg-card p-4 sm:p-5">
      <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg bg-muted">
        <video ref={videoRef} muted playsInline className="block max-h-[60vh] max-w-full" aria-label="Camera picture" />
        {seen ? <Outlines codes={seen.codes} width={seen.width} height={seen.height} /> : null}
      </div>
      <p className="text-center text-sm text-muted-foreground" role="status">
        Hold the code flat and fill about half of the picture with it.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {camera.cameras.length > 1 ? (
          <SelectField label="Camera" value={camera.cameraId} onChange={(id) => void camera.start(id)} options={camera.cameras.filter((c) => c.deviceId).map((c, i) => ({ value: c.deviceId, label: c.label || `Camera ${i + 1}` }))} />
        ) : null}
        <SwitchField label="Keep scanning" checked={keepGoing} onChange={onKeepGoing} hint="Collect many codes in one list." className="self-center" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={camera.stop}>
          <Square className="size-4" aria-hidden="true" />
          Stop the camera
        </Button>
        {camera.hasLight ? (
          <Button type="button" variant="outline" onClick={() => void camera.setLight(!camera.light)} aria-pressed={camera.light}>
            {camera.light ? <FlashlightOff className="size-4" aria-hidden="true" /> : <Flashlight className="size-4" aria-hidden="true" />}
            {camera.light ? 'Light off' : 'Light on'}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
