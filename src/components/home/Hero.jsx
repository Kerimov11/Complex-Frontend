import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

// Poster kimi xarici şəkil istifadə etmirik: keçid zamanı 1 saniyəlik
// yanlış şəkil (qızın fotosu) yanıb-sönməsinə yol verirdi. Bunun əvəzinə
// video konteynerinə dizayna uyğun tünd buz gradienti qoyulub.
const VIDEO_SOURCES = [
  'https://videos.pexels.com/video-files/2985182/2985182-hd_1920_1080_25fps.mp4',
  'https://videos.pexels.com/video-files/4611794/4611794-hd_1920_1080_25fps.mp4',
]

const STATS = [
  { value: '4000+', label: 'm² buz səthi' },
  { value: '500+', label: 'eyni anda giriş' },
  { value: '365', label: 'gün aktiv buz' },
]

export default function Hero() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false
  )
  const [videoFailed, setVideoFailed] = useState(false)

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)')
    const onChange = (e) => setIsDesktop(e.matches)
    setIsDesktop(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return (
    <section className="relative flex min-h-svh flex-col justify-end overflow-hidden lg:min-h-dvh">
      <div className="absolute inset-0 bg-night-900">
        {isDesktop && !videoFailed && (
          <video
            className="h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
          >
            {VIDEO_SOURCES.map((src) => (
              <source key={src} src={src} type="video/mp4" />
            ))}
          </video>
        )}
        <div className="absolute inset-0 bg-night-950/60" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-12 pt-24 sm:px-6 sm:pb-24 sm:pt-36 lg:pb-40 lg:pt-40">
        <div className="max-w-3xl">
          <div className="flex flex-wrap gap-2">
            <span className="chip">HƏİKK - Buz Arenası</span>
            <span className="chip chip-ice">Nizami metrosu yaxınlığında</span>
          </div>

          <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-white sm:mt-6 sm:text-5xl lg:text-6xl">
            Buz Arenası -{' '}
            <span className="text-gradient-ice">
              buzda sürüşün ritmini hiss et
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-frost/75 sm:mt-6 sm:text-lg">
            Beynəlxalq standartlara cavab verən buz səthimizdə açıq konkisürmə,
            məşğələlər və xüsusi tədbirlər. Canlı yayımı izlə, konki ölçünü
            rezervasiya et və vaxtını buza ayır.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 sm:mt-8 sm:gap-4">
            <Link to="/bilet" className="btn-primary">
              Bilet al
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14" />
                <path d="M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link to="/canli" className="btn-ghost">
              <span className="relative flex h-2.5 w-2.5">
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
              Canlı yayım
            </Link>
          </div>

          <div className="mt-8 grid max-w-lg grid-cols-3 gap-2 sm:mt-12 sm:gap-4">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="glass min-w-0 rounded-lg px-2 py-3 text-center sm:px-4 sm:py-4"
              >
                <p className="font-display text-lg font-bold text-white sm:text-2xl">
                  {s.value}
                </p>
                <p className="mt-1 break-words text-[10px] font-medium uppercase tracking-wider text-frost/55 sm:text-[11px]">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}