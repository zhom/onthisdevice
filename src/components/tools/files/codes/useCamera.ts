import { useCallback, useEffect, useRef, useState } from 'react'
import { describeCaptureError } from '@/components/tools/media/_gif-audio-capture'

interface TorchTrack {
  getCapabilities?: () => MediaTrackCapabilities & { torch?: boolean }
}

export interface Camera {
  stream: MediaStream | null
  error: string | null
  starting: boolean
  cameras: MediaDeviceInfo[]
  cameraId: string
  hasLight: boolean
  light: boolean
  start: (deviceId?: string) => Promise<void>
  stop: () => void
  setLight: (on: boolean) => Promise<void>
}

/** One camera stream for scanning: the back camera first, stopped when the page goes away. */
export function useCamera(): Camera {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [cameraId, setCameraId] = useState('')
  const [hasLight, setHasLight] = useState(false)
  const [light, setLightState] = useState(false)
  const current = useRef<MediaStream | null>(null)
  const turn = useRef(0)

  const release = () => {
    current.current?.getTracks().forEach((t) => t.stop())
    current.current = null
  }

  const stop = useCallback(() => {
    turn.current++
    release()
    setStream(null)
    setStarting(false)
    setHasLight(false)
    setLightState(false)
  }, [])

  const start = useCallback(async (deviceId?: string) => {
    const mine = ++turn.current
    release()
    setError(null)
    setStarting(true)
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 1920 }, height: { ideal: 1080 }, ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } }) },
      })
      if (mine !== turn.current) {
        next.getTracks().forEach((t) => t.stop())
        return
      }
      current.current = next
      const track = next.getVideoTracks()[0]
      track.addEventListener('ended', stop)
      setCameraId(track.getSettings().deviceId ?? '')
      setHasLight(Boolean((track as TorchTrack).getCapabilities?.().torch))
      setLightState(false)
      setStream(next)
      const devices = await navigator.mediaDevices.enumerateDevices()
      setCameras(devices.filter((d) => d.kind === 'videoinput'))
    } catch (err) {
      if (mine !== turn.current) return
      setStream(null)
      setError(describeCaptureError(err, 'camera'))
    } finally {
      if (mine === turn.current) setStarting(false)
    }
  }, [stop])

  const setLight = useCallback(async (on: boolean) => {
    const track = current.current?.getVideoTracks()[0]
    try {
      await track?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] })
      setLightState(on)
    } catch {
      setHasLight(false)
    }
  }, [])

  useEffect(
    () => () => {
      turn.current++
      release()
    },
    [],
  )

  return { stream, error, starting, cameras, cameraId, hasLight, light, start, stop, setLight }
}
