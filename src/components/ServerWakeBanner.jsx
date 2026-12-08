import { useEffect, useState } from 'react'
import { SERVER_WAKE_EVENT } from '../api/client'

/**
 * Sorğu uzun çəkəndə (backend pulsuz hostinqdə yuxudan oyananda) istifadəçiyə gözləməyi bildirir,
 * əks halda boş ekran və ya "cavab vermədi" xətası səhv təəssürat yaradır.
 */
export default function ServerWakeBanner() {
  const [waking, setWaking] = useState(false)

  useEffect(() => {
    const onWake = (event) => setWaking(Boolean(event.detail?.waking))
    window.addEventListener(SERVER_WAKE_EVENT, onWake)
    return () => window.removeEventListener(SERVER_WAKE_EVENT, onWake)
  }, [])

  if (!waking) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[140] mx-auto flex max-w-md items-start gap-3 rounded-xl border border-ice-300/35 bg-night-900/95 px-4 py-3 text-sm text-frost/85 shadow-2xl backdrop-blur sm:bottom-5"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-ice-300 border-t-transparent"
      />
      <span>
        <b className="block text-white">Server oyanır…</b>
        <span className="text-xs text-frost/65">
          Bir müddət istifadə olunmayanda server yatır və oyanması 1–3 dəqiqə çəkə bilər. Səhifəni bağlamayın, məlumat avtomatik yüklənəcək.
        </span>
      </span>
    </div>
  )
}
