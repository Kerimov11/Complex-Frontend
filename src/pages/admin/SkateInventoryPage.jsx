import { useCallback, useEffect, useState } from 'react'
import AdminNotice from '../../components/admin/AdminNotice'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import { formatNumber } from '../../components/admin/formatters'
import { adminApi } from '../../services/api/adminApi'
import { useEscapeKey } from '../../utils/useEscapeKey'

const EMPTY_FORM = { size: '', quantity: '20' }

export default function SkateInventoryPage() {
  const [skates, setSkates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busyId, setBusyId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  // Stok düzəliş modalı
  const [editingSkate, setEditingSkate] = useState(null)
  useEscapeKey(Boolean(editingSkate), () => setEditingSkate(null))
  const [editForm, setEditForm] = useState({
    totalQuantity: '0',
    availableQuantity: '0',
    damagedQuantity: '0',
  })

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      setSkates(await adminApi.getSkates())
    } catch (err) {
      if (!silent) setError(err?.message || 'Konki stoku yüklənmədi.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(() => load(true), 10000)
    const onFocus = () => load(true)
    const onVisibility = () => {
      if (!document.hidden) load(true)
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [load])

  const handleCleanCreateQuantity = (value) => {
    let cleaned = value.replace(/\D/g, '')
    if (cleaned.length > 1 && cleaned.startsWith('0')) {
      cleaned = cleaned.replace(/^0+/, '') || '0'
    }
    setForm((prev) => ({ ...prev, quantity: cleaned }))
  }

  async function createSkate(event) {
    event.preventDefault()
    setBusyId('create')
    setError('')
    setSuccess('')
    try {
      const created = await adminApi.createSkate({
        size: Number(form.size),
        quantity: Math.max(0, parseInt(form.quantity, 10) || 0),
      })
      setSkates((prev) =>
        [...prev, created].sort(
          (a, b) => (a.sortKey ?? parseInt(a.size, 10)) - (b.sortKey ?? parseInt(b.size, 10))
        )
      )
      setSuccess(`${created.size} ölçü anbara əlavə edildi.`)
      setForm(EMPTY_FORM)
      setShowForm(false)
    } catch (err) {
      setError(err?.message || 'Yeni ölçü yaradılmadı.')
    } finally {
      setBusyId('')
    }
  }

  function startEdit(skate) {
    setEditingSkate(skate)
    setEditForm({
      totalQuantity: String(skate.totalQuantity ?? 0),
      availableQuantity: String(skate.availableQuantity ?? 0),
      damagedQuantity: String(skate.damagedQuantity ?? 0),
    })
    setError('')
    setSuccess('')
  }

  const handleCleanNumberInput = (field, value) => {
    // Yalnız müsbət rəqəmlər; qeyri-rəqəm və mənfi işarəsi silinir
    let cleaned = value.replace(/\D/g, '')
    // 0-ın yanına rəqəm yazıldıqda (məs: "05"), başdakı sıfırı silirik ("5")
    if (cleaned.length > 1 && cleaned.startsWith('0')) {
      cleaned = cleaned.replace(/^0+/, '') || '0'
    }
    setEditForm((prev) => ({
      ...prev,
      [field]: cleaned,
    }))
  }

  async function handleSaveEdit(event) {
    event.preventDefault()
    if (!editingSkate) return

    const total = Math.max(0, parseInt(editForm.totalQuantity, 10) || 0)
    const available = Math.max(0, parseInt(editForm.availableQuantity, 10) || 0)
    const damaged = Math.max(0, parseInt(editForm.damagedQuantity, 10) || 0)

    setBusyId(`edit:${editingSkate.id}`)
    setError('')
    setSuccess('')
    try {
      const updated = await adminApi.updateSkateStock(editingSkate.id, {
        totalQuantity: total,
        availableQuantity: available,
        damagedQuantity: damaged,
      })
      setSkates((prev) => prev.map((item) => (item.id === editingSkate.id ? updated : item)))
      setSuccess(`${editingSkate.size} ölçünün stoku uğurla yeniləndi.`)
      setEditingSkate(null)
    } catch (err) {
      setError(err?.message || 'Stok düzəlişi saxlanılmadı.')
    } finally {
      setBusyId('')
    }
  }

  async function changeStock(skate, type) {
    const verb = type === 'restock' ? 'əlavə ediləcək' : 'zədəli kimi silinəcək'
    const raw = window.prompt(`${skate.size} ölçü üçün ${verb} say:`, '1')
    if (raw === null) return
    const quantity = Number(raw)
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Say müsbət tam ədəd olmalıdır.')
      return
    }
    setBusyId(`${type}:${skate.id}`)
    setError('')
    setSuccess('')
    try {
      const updated =
        type === 'restock'
          ? await adminApi.restockSkate(skate.id, quantity)
          : await adminApi.writeOffSkate(skate.id, quantity)
      setSkates((prev) => prev.map((item) => (item.id === skate.id ? updated : item)))
      setSuccess(
        type === 'restock'
          ? `${quantity} ədəd ${skate.size} ölçü stoka əlavə edildi.`
          : `${quantity} ədəd ${skate.size} ölçü zədəli kimi silindi.`
      )
    } catch (err) {
      setError(err?.message || 'Stok əməliyyatı alınmadı.')
    } finally {
      setBusyId('')
    }
  }

  async function deleteSkate(skate) {
    if (!window.confirm(`${skate.size} ölçü inventardan tam silinsin?`)) return
    setBusyId(`delete:${skate.id}`)
    setError('')
    try {
      await adminApi.deleteSkate(skate.id)
      setSkates((prev) => prev.filter((item) => item.id !== skate.id))
      setSuccess(`${skate.size} ölçü silindi.`)
    } catch (err) {
      setError(err?.message || 'Ölçü silinmədi.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Konki stok və icarə"
        title="İnventar idarəetməsi"
        description="Razmerlər üzrə canlı stok, yeni partiya və zədələnmiş konkilərin inventardan çıxarılması."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => load()}
              className="btn-ghost !px-4 !py-2.5 text-sm"
            >
              Yenilə
            </button>
            <button
              type="button"
              onClick={() => setShowForm((value) => !value)}
              className="btn-primary !px-5 !py-2.5 text-sm"
            >
              {showForm ? 'Formanı bağla' : '+ Yeni ölçü'}
            </button>
          </div>
        }
      />

      {error && <div className="mb-3"><AdminNotice tone="error">{error}</AdminNotice></div>}
      {success && <div className="mb-3"><AdminNotice tone="success">{success}</AdminNotice></div>}

      {showForm && (
        <form onSubmit={createSkate} className="glass mb-5 rounded-xl p-5">
          <h3 className="font-display text-lg font-bold text-white">Yeni ölçü əlavə et</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-frost/45">
                Ölçü
              </span>
              <input
                type="number"
                min="20"
                max="50"
                value={form.size}
                onKeyDown={(e) => {
                  if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) e.preventDefault()
                }}
                onChange={(event) => setForm((prev) => ({ ...prev, size: event.target.value.replace(/\D/g, '') }))}
                className="w-full rounded-xl border border-white/10 bg-night-900/60 px-3 py-2.5 text-base text-white outline-none focus:border-ice-300/50 sm:text-sm"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-frost/45">
                İlkin say
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={form.quantity}
                onKeyDown={(e) => {
                  if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) e.preventDefault()
                }}
                onChange={(event) => handleCleanCreateQuantity(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-night-900/60 px-3 py-2.5 text-base text-white outline-none focus:border-ice-300/50 sm:text-sm"
                required
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busyId === 'create'}
            className="btn-primary mt-4 !px-5 !py-2.5 text-sm disabled:opacity-50"
          >
            {busyId === 'create' ? 'Əlavə olunur...' : 'Əlavə et'}
          </button>
        </form>
      )}

      {/* Düzəliş modalı */}
      {editingSkate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konki stokunun düzəlişi"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-night-950 p-6 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-white">
              {editingSkate.size} ölçü üçün stok düzəlişi
            </h3>
            <p className="mt-1 text-xs text-frost/50">
              Konki sayını birbaşa təyin edin (mənfi rəqəm qadağandır).
            </p>

            <div className="mt-5 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-frost/50">
                  Ümumi say (Total)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={editForm.totalQuantity}
                  onKeyDown={(e) => {
                    if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) {
                      e.preventDefault()
                    }
                  }}
                  onChange={(e) => handleCleanNumberInput('totalQuantity', e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-night-900/80 px-3 py-2.5 text-base text-white outline-none focus:border-ice-300/50 sm:text-sm"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-frost/50">
                  Boşda olan / Mövcud say (Available)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={editForm.availableQuantity}
                  onKeyDown={(e) => {
                    if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) {
                      e.preventDefault()
                    }
                  }}
                  onChange={(e) => handleCleanNumberInput('availableQuantity', e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-night-900/80 px-3 py-2.5 text-base text-white outline-none focus:border-ice-300/50 sm:text-sm"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-frost/50">
                  Zədəli say (Damaged)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={editForm.damagedQuantity}
                  onKeyDown={(e) => {
                    if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) {
                      e.preventDefault()
                    }
                  }}
                  onChange={(e) => handleCleanNumberInput('damagedQuantity', e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-night-900/80 px-3 py-2.5 text-base text-white outline-none focus:border-ice-300/50 sm:text-sm"
                  required
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSkate(null)}
                className="btn-ghost !px-4 !py-2 text-xs"
              >
                Ləğv et
              </button>
              <button
                type="submit"
                disabled={Boolean(busyId)}
                className="btn-primary !px-5 !py-2 text-xs disabled:opacity-50"
              >
                {busyId.startsWith('edit:') ? 'Saxlanılır…' : 'Yadda saxla'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {loading && <div className="glass rounded-xl p-8 text-sm text-frost/45">Yüklənir...</div>}
        {!loading && skates.length === 0 && (
          <div className="glass rounded-xl p-8 text-sm text-frost/45">İnventar boşdur.</div>
        )}
        {!loading &&
          skates.map((skate) => {
            const total = Number(skate.totalQuantity) || 0
            const available = Number(skate.availableQuantity) || 0
            const damaged = Number(skate.damagedQuantity) || 0
            const used = Math.max(0, total - available)
            const rate = total === 0 ? 0 : (available / total) * 100
            return (
              <div key={skate.id} className="glass rounded-xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-2xl font-bold text-white">{skate.size}</p>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-frost/35">
                      {String(skate.size).includes('-') ? 'Tənzimlənən razmer' : 'Razmer'}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
                      available === 0
                        ? 'bg-red-400/10 text-red-200'
                        : available <= 5
                          ? 'bg-amber-400/10 text-amber-200'
                          : 'bg-emerald-400/10 text-emerald-200'
                    }`}
                  >
                    {available === 0 ? 'Bitib' : available <= 5 ? 'Azalır' : 'Stokda'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white/[0.04] px-2 py-2">
                    <p className="font-display text-lg font-bold text-white">{formatNumber(total)}</p>
                    <p className="text-[10px] text-frost/40">Ümumi</p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] px-2 py-2">
                    <p className="font-display text-lg font-bold text-emerald-200">{formatNumber(available)}</p>
                    <p className="text-[10px] text-frost/40">Boşda</p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] px-2 py-2">
                    <p className="font-display text-lg font-bold text-violet-200">{formatNumber(damaged)}</p>
                    <p className="text-[10px] text-frost/40">Zədəli</p>
                  </div>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-ice-400"
                    style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-frost/35">
                  İstifadədə: {formatNumber(used)} · Mövcudluq: {rate.toFixed(0)}%
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => startEdit(skate)}
                    className="rounded-md border border-ice-300/30 bg-ice-400/15 px-3 py-1.5 text-[11px] font-bold text-ice-200 hover:bg-ice-400/25 disabled:opacity-40"
                  >
                    ✏️ Düzəliş et
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => changeStock(skate, 'restock')}
                    className="rounded-md border border-emerald-300/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-bold text-emerald-200 disabled:opacity-40"
                  >
                    + Stok
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => changeStock(skate, 'writeoff')}
                    className="rounded-md border border-amber-300/25 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-200 disabled:opacity-40"
                  >
                    Zədəli sil
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => deleteSkate(skate)}
                    className="rounded-md border border-red-300/20 bg-red-400/10 px-3 py-1.5 text-[11px] font-bold text-red-200 disabled:opacity-40"
                  >
                    Sil
                  </button>
                </div>
              </div>
            )
          })}
      </div>
    </div>
  )
}
