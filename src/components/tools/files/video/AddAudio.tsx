import { useState } from 'react'
import { Music } from 'lucide-react'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { Button } from '@/components/ui/button'
import { inputName, probeWithEngine } from '@/components/tools/media/_ffmpeg'
import { EngineNotice, JobError, JobStatus, MediaPreview, ResultPanel, SourceSummary, useMediaJob, useSourceFile } from '@/components/tools/media/_shared'
import { UserError } from '@/lib/files/jobs'
import { soundtrackJob, type SoundtrackSettings } from '@/lib/files/video/soundtrack'
import { formatBytes, stripExtension } from '@/lib/utils'
import { MoreOptions, NumberField, RangeField, SelectField, SourceRow, SwitchField } from '../shared/fields'

const MODES = [
  { value: 'replace', label: 'Replace the old sound' },
  { value: 'mix', label: 'Play under or over the old sound' },
] as const
const percent = (v: number) => `${v}%`

export default function AddAudio() {
  const video = useSourceFile('video')
  const [audio, setAudio] = useState<File | null>(null)
  const job = useMediaJob()
  const [s, setS] = useState<SoundtrackSettings>({ mode: 'replace', newVolume: 100, oldVolume: 100, skip: 0, startAt: 0, loop: true, fadeOut: 2 })
  const set = (patch: Partial<SoundtrackSettings>) => setS((o) => ({ ...o, ...patch }))

  const file = video.file
  const start = () => {
    if (!file || !audio) return
    const videoName = inputName(file, 'video')
    const audioName = inputName(audio, 'sound')
    void job.run(async () => {
      const probe = await probeWithEngine(file)
      const duration = probe.duration || (video.info?.duration ?? 0)
      if (!probe.videoCodec || duration <= 0) throw new UserError('FFmpeg found no video in the first file. Choose a video such as MP4, MOV, MKV or WebM.')
      const plan = soundtrackJob({ duration, videoCodec: probe.videoCodec, hasAudio: probe.audioCodec !== null }, s, videoName, audioName)
      return {
        inputs: [
          { name: videoName, data: file },
          { name: audioName, data: audio },
        ],
        commands: [plan.args],
        output: plan.output,
        mime: plan.mime,
        filename: `${stripExtension(file.name)}-with-audio.${plan.ext}`,
        durationSec: duration,
        inputBytes: file.size + audio.size,
      }
    })
  }

  const add = (files: File[]) => {
    job.reset()
    const isAudio = (f: File) => f.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|opus|flac|aiff?|wma)$/i.test(f.name)
    const sound = files.find(isAudio)
    const picture = files.find((f) => !isAudio(f))
    if (sound) setAudio(sound)
    if (picture) video.select([picture])
  }

  const missing = !file && !audio ? null : !file ? 'Now add the video.' : !audio ? 'Now add the audio file.' : null
  return (
    <div className="space-y-4">
      <FileDropzone accept=".mp4,.mov,.m4v,.webm,.mkv,.avi,.mpg,.mpeg,.3gp,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.aiff,.aif,.wma,video/*,audio/*" multiple onFiles={add} title="Drop a video and an audio file" hint="Both at once or one after the other." disabled={job.busy} />
      {file ? <SourceSummary file={file} duration={video.info?.duration} width={video.info?.width} height={video.info?.height} onClear={video.clear} /> : null}
      {audio ? (
        <SourceRow
          name={audio.name}
          facts={formatBytes(audio.size)}
          action={
            <Button type="button" variant="ghost" size="sm" onClick={() => setAudio(null)}>
              Remove
            </Button>
          }
        />
      ) : null}
      {missing ? (
        <p className="text-[0.9375rem] font-[600]" role="status">
          {missing}
        </p>
      ) : null}

      {file && audio ? (
        <div className="space-y-5 rounded-xl bg-card p-4 sm:p-5">
          <MediaPreview source={audio} kind="audio" />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField label="Sound of the video" value={s.mode} onChange={(mode) => set({ mode, newVolume: mode === 'mix' ? 40 : 100 })} options={MODES} disabled={job.busy} />
            <RangeField label="Volume of the new sound" value={s.newVolume} onChange={(newVolume) => set({ newVolume })} min={0} max={200} step={5} format={percent} disabled={job.busy} />
            {s.mode === 'mix' ? <RangeField label="Volume of the old sound" value={s.oldVolume} onChange={(oldVolume) => set({ oldVolume })} min={0} max={200} step={5} format={percent} disabled={job.busy} /> : null}
            <SwitchField label="Repeat until the video ends" checked={s.loop} onChange={(loop) => set({ loop })} hint="For music that is shorter than the video." disabled={job.busy} className="self-center" />
          </div>
          <MoreOptions>
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label="Start in the video at" value={s.startAt} onChange={(startAt) => set({ startAt })} min={0} step="any" suffix="seconds" disabled={job.busy} />
              <NumberField label="Skip in the audio file" value={s.skip} onChange={(skip) => set({ skip })} min={0} step="any" suffix="seconds" disabled={job.busy} />
              <NumberField label="Fade out at the end" value={s.fadeOut} onChange={(fadeOut) => set({ fadeOut })} min={0} max={30} step="any" suffix="seconds" disabled={job.busy} />
            </div>
          </MoreOptions>
          <Button type="button" onClick={start} disabled={job.busy}>
            <Music className="size-4" aria-hidden="true" />
            Add the audio
          </Button>
        </div>
      ) : null}

      <JobStatus job={job} label="Adding the audio" />
      <JobError job={job} onRetry={start} />
      {job.result ? (
        <ResultPanel
          result={job.result}
          kind="video"
          downloadLabel="Download the video"
          resetLabel="Start again"
          onReset={() => {
            job.reset()
            video.clear()
            setAudio(null)
          }}
        />
      ) : (
        <EngineNotice />
      )}
    </div>
  )
}
