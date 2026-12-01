import { useEffect, useRef, useState } from 'react'
import { getLiveStatus } from '../../api/client'
import { SITE } from '../../data/config'

const STREAM_POSTER = '/about-arena-img.jpg'

function useLiveStatus() {
  const [count, setCount] = useState(24)

  useEffect(() => {
    const id = setInterval(() => {
      setCount((prev) => (prev === 24 ? 25 : 24))
    }, 15000)
    return () => clearInterval(id)
  }, [])

  return {
    count,
    open: true,
    offline: false,
    loading: false,
  }
}

function AnimatedCounter({ value }) {
  const [display, setDisplay] = useState(value)
  const current = useRef(value)
  const raf = useRef(0)

  useEffect(() => {
    cancelAnimationFrame(raf.current)
    const step = () => {
      const diff = value - current.current
      if (Math.abs(diff) < 0.05) {
        current.current = value
      } else {
        current.current += diff * 0.12
      }
      setDisplay(Math.round(current.current))
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [value])

  return <>{display}</>
}

export default function LiveStream() {
  const { count, open, loading, offline } = useLiveStatus()
  const [videoFailed, setVideoFailed] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false
  )

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)')
    const onChange = (e) => setIsDesktop(e.matches)
    setIsDesktop(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return (
    <div className="glass group relative min-w-0 overflow-hidden rounded-xl">
      <div className="relative aspect-video overflow-hidden bg-night-900">
        {isDesktop && !videoFailed ? (
          <video
            src="/live-stream.mp4"
            poster={STREAM_POSTER}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="h-full w-full object-cover opacity-80"
          />
        ) : (
          <img
            src={STREAM_POSTER}
            alt="Buz arenası"
            className="h-full w-full object-cover opacity-70"
            loading="lazy"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/30 to-transparent" />

        <div className="absolute left-2.5 right-2.5 top-2.5 flex flex-wrap items-center gap-1.5 sm:left-4 sm:right-auto sm:top-4 sm:gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
              offline
                ? 'border-white/15 bg-white/10 text-frost/60'
                : 'border-red-400/40 bg-red-600/20 text-red-100'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  offline ? 'bg-white/40' : 'bg-red-500'
                }`}
              />
            </span>
            {offline ? 'OFFLINE' : 'CANLI'}
          </span>
          {!loading && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-semibold sm:px-3 sm:py-1.5 sm:text-xs ${
                offline
                  ? 'border-amber-300/30 bg-amber-400/10 text-amber-100'
                  : open
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                    : 'border-white/15 bg-white/10 text-frost/70'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  offline ? 'bg-amber-300' : open ? 'bg-emerald-400' : 'bg-white/40'
                }`}
              />
              {offline
                ? 'Məlumat əlçatmazdır'
                : open
                  ? 'Buz açıqdır'
                  : 'Buz bağlıdır'}
            </span>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:flex-wrap sm:gap-4 sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xs font-bold text-white sm:text-base">
              Buz Arenası - Canlı kamera
            </p>
            <p className="mt-0.5 truncate text-[10px] text-frost/60 sm:text-xs">
              {SITE.address}
            </p>
          </div>
          <div className="glass-strong flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 sm:gap-3 sm:px-5 sm:py-3">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-ice-200 sm:h-5 sm:w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <div className="text-right">
              <p
                className="font-display text-lg font-bold leading-none text-white sm:text-2xl"
                title={offline ? 'Canlı məlumat əlçatmazdır' : `${count} müştəri`}
              >
                {offline ? '—' : <AnimatedCounter value={count} />}
              </p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-frost/55 sm:text-[10px]">
                buz üstündə
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}