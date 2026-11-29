import { useCallback, useEffect, useRef, useState } from 'react'
import { Maximize, Pause, Play, ScanSearch } from 'lucide-react'
import { cn } from '@/lib/utils'
import clips from './clips.json'
import { actors, type useCases } from './use-cases'

type Clip = {
  duration: number
  steps: { id: string; actor: string; t: number }[]
  camera: { t: number; rect: number[] | null }[]
}
const CLIPS = clips as unknown as Record<string, Clip>
const MAX_ZOOM = 1.6

/** Transform that frames a normalised region without leaving the picture. */
function cameraTransform(rect: number[] | null) {
  if (!rect) return 'none'
  const [x, y, w, h] = rect
  const scale = Math.min(MAX_ZOOM, 1 / Math.max(w, h))
  if (scale < 1.04) return 'none'
  const clamp = (centre: number) =>
    Math.min(0, Math.max(1 - scale, 0.5 - centre * scale))
  const tx = clamp(x + w / 2) * 100
  const ty = clamp(y + h / 2) * 100
  return `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${scale.toFixed(3)})`
}

export function DemoPlayer({
  useCase,
}: {
  useCase: (typeof useCases)[number]
}) {
  const clip = CLIPS[useCase.id]
  const stage = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [follow, setFollow] = useState(true)
  // A pause by the viewer is respected when the clip scrolls back into view.
  const held = useRef(
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  useEffect(() => {
    const el = video.current
    if (!el || !stage.current) return
    let raf = 0
    const tick = () => {
      setTime(el.currentTime)
      raf = requestAnimationFrame(tick)
    }
    const onPlay = () => {
      setPlaying(true)
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(tick)
    }
    const onPause = () => {
      setPlaying(false)
      cancelAnimationFrame(raf)
      setTime(el.currentTime)
    }
    const onSeeked = () => setTime(el.currentTime)
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    el.addEventListener('seeked', onSeeked)
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !held.current) el.play().catch(() => {})
        else if (!entry.isIntersecting) el.pause()
      },
      { threshold: 0.5 }
    )
    io.observe(stage.current)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
      el.removeEventListener('seeked', onSeeked)
    }
  }, [])

  const toggle = useCallback(() => {
    const el = video.current
    if (!el) return
    held.current = !el.paused
    if (el.paused) el.play().catch(() => {})
    else el.pause()
  }, [])
  const seek = (t: number) => {
    const el = video.current
    if (!el) return
    el.currentTime = t + 0.01
    held.current = false
    el.play().catch(() => {})
  }

  let index = 0
  clip.steps.forEach((s, i) => {
    if (time >= s.t - 0.05) index = i
  })
  const step = clip.steps[index]
  let rect: number[] | null = null
  for (const c of clip.camera) if (time >= c.t) rect = c.rect
  // At rest the poster shows the whole screen.
  const transform =
    follow && (playing || time > 0) ? cameraTransform(rect) : 'none'

  return (
    <div className='lp-player'>
      <div className='lp-stage-col'>
        <div
          className='lp-actors'
          aria-label={`Acting: ${actors
            .filter((a) => step.actor === a.id || step.actor === 'both')
            .map((a) => a.name)
            .join(', ')}`}
        >
          {actors.map((a) => (
            <span
              key={a.id}
              data-actor={a.id}
              className={cn(
                'lp-actor',
                (step.actor === a.id ||
                  (step.actor === 'both' && a.id !== 'auditor')) &&
                  'is-on'
              )}
            >
              {a.name}
            </span>
          ))}
        </div>
        <div className='lp-stage' ref={stage}>
          <video
            ref={video}
            src={`/demos/${useCase.id}.mp4`}
            poster={`/demos/${useCase.id}.jpg`}
            muted
            loop
            playsInline
            preload='none'
            tabIndex={-1}
            aria-label={useCase.title}
            style={{ transform }}
            onClick={toggle}
          />
        </div>
        <div className='lp-controls'>
          <button
            type='button'
            onClick={toggle}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <div className='lp-bar'>
            {clip.steps.map((s, i) => {
              const end = clip.steps[i + 1]?.t ?? clip.duration
              const fill = Math.min(1, Math.max(0, (time - s.t) / (end - s.t)))
              return (
                <button
                  key={s.id}
                  type='button'
                  aria-label={`Go to step ${i + 1}: ${useCase.steps[s.id].title}`}
                  style={{ flexGrow: end - s.t }}
                  onClick={() => seek(s.t)}
                >
                  <i style={{ transform: `scaleX(${fill})` }} />
                </button>
              )
            })}
          </div>
          <button
            type='button'
            aria-pressed={follow}
            aria-label='Follow the action'
            title={follow ? 'Show the whole screen' : 'Follow the action'}
            className={cn(follow && 'is-on')}
            onClick={() => setFollow(!follow)}
          >
            <ScanSearch />
          </button>
          <button
            type='button'
            aria-label='Full screen'
            title='Full screen'
            onClick={() => stage.current?.requestFullscreen?.().catch(() => {})}
          >
            <Maximize />
          </button>
        </div>
      </div>
      <ol className='lp-steps'>
        {clip.steps.map((s, i) => (
          <li key={s.id} className={cn(i === index && 'is-on')}>
            <button
              type='button'
              onClick={() => seek(s.t)}
              aria-current={i === index ? 'step' : undefined}
            >
              <b>{i + 1}</b>
              <span>
                <strong>{useCase.steps[s.id].title}</strong>
                <span>{useCase.steps[s.id].text}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
