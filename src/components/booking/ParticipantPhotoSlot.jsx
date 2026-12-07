import { useState } from 'react'
import { compressImageFile } from './IdentityVerificationFields'

/** Kamera/şəkil seçimi, sıxılma və önbaxış ilə tək foto sahəsi (endirim sənədləri üçün). */
export default function ParticipantPhotoSlot({ label, value, onChange }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErr('Yalnız şəkil faylı seçin.')
      return
    }
    setErr('')
    setBusy(true)
    try {
      const compressed = await compressImageFile(file)
      onChange(compressed)
    } catch (error) {
      setErr(error?.message || 'Şəkil oxuna bilmədi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-white/12 bg-night-900/70 p-3">
      <p className="text-xs font-bold text-white">{label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="btn-ghost cursor-pointer !px-3 !py-1.5 text-[11px]">
          {busy ? 'Hazırlanır…' : value ? 'Dəyişdir' : 'Kamera / Şəkil seç'}
          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFile}
            className="hidden"
          />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] font-semibold text-red-200 hover:text-red-100"
          >
            Sil
          </button>
        )}
      </div>
      {err && <p className="mt-1 text-[11px] text-red-200">{err}</p>}
      {value && (
        <img
          src={value}
          alt={label}
          className="mt-2 max-h-32 w-full rounded-lg border border-white/10 object-contain"
        />
      )}
    </div>
  )
}