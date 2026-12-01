import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNotice from '../../components/admin/AdminNotice'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import StatCard from '../../components/admin/StatCard'
import { formatDateTime } from '../../components/admin/formatters'
import { adminApi } from '../../services/api/adminApi'
import { useRealtimeEvents } from '../../utils/realtime'
import { downloadCsvRows } from '../../utils/ticketExport'

const CATEGORIES = [
  { key: 'ALL', label: 'Hamısı' },
  { key: 'Təklif', label: 'Təklif' },
  { key: 'Təşəkkür', label: 'Təşəkkür' },
  { key: 'Şikayət', label: 'Şikayət' },
  { key: 'Xidmət keyfiyyəti', label: 'Xidmət keyfiyyəti' },
  { key: 'Digər', label: 'Digər' },
]

const PAGE_SIZE = 8

export default function AdminFeedbacksPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [category, setCategory] = useState('ALL')
  const [ratingFilter, setRatingFilter] = useState(0)
  const [unrepliedOnly, setUnrepliedOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [replyDrafts, setReplyDrafts] = useState({})
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const list = await adminApi.getFeedbacks()
      setItems(Array.isArray(list) ? list : [])
    } catch (err) {
      if (!silent) setError(err?.message || 'Müştəri rəyləri yüklənə bilmədi.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useRealtimeEvents(['FEEDBACK_CREATED', 'FEEDBACK_REPLIED'], () => {
    load(true)
  })

  const stats = useMemo(() => {
    const total = items.length
    const unreplied = items.filter((f) => !f.adminReply).length
    const replied = total - unreplied
    const avg =
      total > 0
        ? (
            items.reduce((sum, f) => sum + (Number(f.rating) || 5), 0) / total
          ).toFixed(1)
        : '0.0'
    return { total, unreplied, replied, avg }
  }, [items])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((f) => {
      if (category !== 'ALL' && f.category !== category) return false
      if (ratingFilter > 0 && Number(f.rating) !== ratingFilter) return false
      if (unrepliedOnly && f.adminReply) return false
      if (q) {
        const hay = `${f.fullName || ''} ${f.username || ''} ${f.subject || ''} ${f.message || ''} ${f.category || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, category, ratingFilter, unrepliedOnly, search])

  useEffect(() => {
    setPage(1)
  }, [category, ratingFilter, unrepliedOnly, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pagedItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, page])

  async function handleReply(item) {
    const text = (
      replyDrafts[item.id] !== undefined
        ? replyDrafts[item.id]
        : item.adminReply || ''
    ).trim()
    if (!text) {
      setError('Cavab mətni boş ola bilməz.')
      return
    }
    setBusyId(item.id)
    setError('')
    setNotice('')
    try {
      const updated = await adminApi.replyFeedback(item.id, text)
      setItems((prev) => prev.map((f) => (f.id === item.id ? updated : f)))
      setNotice(`@${item.username} istifadəçisinin rəyinə cavab göndərildi.`)
    } catch (err) {
      setError(err?.message || 'Cavab göndərilə bilmədi.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(item) {
    if (!window.confirm('Bu rəyi silmək istədiyinizə əminsiniz?')) return
    setBusyId(item.id)
    setError('')
    setNotice('')
    try {
      await adminApi.deleteFeedback(item.id)
      setItems((prev) => prev.filter((f) => f.id !== item.id))
      setNotice('Rəy silindi.')
    } catch (err) {
      setError(err?.message || 'Rəy silinə bilmədi.')
    } finally {
      setBusyId(null)
    }
  }

  function handleExportCsv() {
    downloadCsvRows(
      'musteri-reyleri.csv',
      [
        'ID',
        'Tarix',
        'İstifadəçi',
        'Ad Soyad',
        'Kateqoriya',
        'Reytinq',
        'Mövzu',
        'Mətn',
        'Admin Cavabı',
      ],
      filtered.map((f) => [
        f.id,
        formatDateTime(f.createdAt),
        f.username || '',
        f.fullName || '',
        f.category || '',
        `${f.rating || 5}/5`,
        f.subject || '',
        f.message || '',
        f.adminReply || '',
      ])
    )
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Müştəri məmnuniyyəti"
        title="Müştəri rəyləri (Geri dönüş)"
        description="Müştərilərin göndərdiyi təklif, təşəkkür və şikayətləri izləyin, ulduz ortalamasına baxın və birbaşa cavablandırın."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="btn-ghost !px-4 !py-2 text-xs disabled:opacity-50"
            >
              📥 Excel (CSV) yüklə
            </button>
            <button
              type="button"
              onClick={() => load()}
              className="btn-ghost !px-4 !py-2 text-xs"
            >
              Yenilə
            </button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ümumi rəylər"
          value={stats.total}
          hint="Bazada qeydə alınan bütün rəylər"
          icon="💬"
        />
        <StatCard
          label="Orta reytinq"
          value={`★ ${stats.avg} / 5.0`}
          hint="Müştəri məmnuniyyəti balı"
          tone="success"
          icon="★"
        />
        <StatCard
          label="Cavab gözləyən"
          value={stats.unreplied}
          hint="Hələ cavab yazılmamış müraciətlər"
          tone={stats.unreplied > 0 ? 'warning' : 'default'}
          icon="⏳"
        />
        <StatCard
          label="Cavablandırılan"
          value={stats.replied}
          hint="Rəsmi cavab göndərilənlər"
          icon="✓"
        />
      </div>

      {/* Axtarış və Filtrlər */}
      <div className="glass mb-5 space-y-3 rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  category === c.key
                    ? 'bg-ice-400 text-night-950'
                    : 'bg-white/5 text-frost/70 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(Number(e.target.value))}
              className="rounded-lg border border-white/15 bg-night-900 px-3 py-1.5 text-base font-semibold text-white outline-none sm:text-xs"
            >
              <option value={0}>Bütün ulduzlar</option>
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {'★'.repeat(r)} ({r} ulduz)
                </option>
              ))}
            </select>

            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-night-900 px-3 py-1.5 text-xs font-semibold text-frost/80">
              <input
                type="checkbox"
                checked={unrepliedOnly}
                onChange={(e) => setUnrepliedOnly(e.target.checked)}
                className="accent-ice-400"
              />
              Yalnız cavabsızlar
            </label>
          </div>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Müştəri adı, @istifadəçi, mövzu və ya mətn üzrə axtar..."
          className="w-full rounded-xl border border-white/15 bg-night-950/70 px-4 py-2.5 text-base text-white placeholder-frost/40 outline-none focus:border-ice-300/50 sm:text-xs"
        />
      </div>

      {error && (
        <div className="mb-4">
          <AdminNotice tone="error">{error}</AdminNotice>
        </div>
      )}
      {notice && (
        <div className="mb-4">
          <AdminNotice tone="success">{notice}</AdminNotice>
        </div>
      )}

      {loading ? (
        <div className="glass rounded-xl p-8 text-center text-sm text-frost/60">
          Yüklənir…
        </div>
      ) : pagedItems.length === 0 ? (
        <div className="glass-strong rounded-xl p-10 text-center text-sm text-frost/60">
          Seçilmiş filtr üzrə müştəri rəyi tapılmadı.
        </div>
      ) : (
        <div className="space-y-4">
          {pagedItems.map((item) => {
            const draft =
              replyDrafts[item.id] !== undefined
                ? replyDrafts[item.id]
                : item.adminReply || ''
            return (
              <article
                key={item.id}
                className="glass-strong rounded-xl border border-white/15 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-ice-300/30 bg-ice-400/15 px-2.5 py-0.5 text-[11px] font-bold text-ice-200">
                        {item.category}
                      </span>
                      <span className="text-sm font-bold text-amber-300">
                        {'★'.repeat(item.rating || 5)}
                        <span className="text-white/20">
                          {'★'.repeat(Math.max(0, 5 - (item.rating || 5)))}
                        </span>
                      </span>
                      <h3 className="font-display text-base font-bold text-white">
                        {item.subject}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-frost/65">
                      Müştəri: <b className="text-white">{item.fullName}</b> (@
                      {item.username})
                      {item.email ? ` · ${item.email}` : ''} ·{' '}
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        item.adminReply
                          ? 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100'
                          : 'border-amber-300/35 bg-amber-400/15 text-amber-100'
                      }`}
                    >
                      {item.adminReply ? 'Cavablandırılıb' : 'Cavab gözləyir'}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-bold text-red-200 hover:bg-red-500/20"
                    >
                      Sil
                    </button>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-frost/90">
                  {item.message}
                </p>

                {item.adminReply && (
                  <div className="mt-3 rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-3 text-xs text-emerald-100">
                    <div className="font-bold text-emerald-200">
                      ✓ Admin cavabı ({item.repliedBy || 'admin'} ·{' '}
                      {formatDateTime(item.repliedAt)}):
                    </div>
                    <p className="mt-1 leading-relaxed">{item.adminReply}</p>
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Müştəriyə rəsmi cavab yazın (Müştərinin Hesabım -> Geri dönüş və Bildirişlər bölməsinə düşəcək)..."
                    className="flex-1 rounded-xl border border-white/15 bg-night-900/80 px-3.5 py-2 text-base text-white placeholder-frost/35 outline-none focus:border-ice-300/50 sm:text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleReply(item)}
                    className="btn-primary shrink-0 !px-4 !py-2 text-xs font-bold disabled:opacity-50"
                  >
                    {busyId === item.id
                      ? 'Göndərilir…'
                      : item.adminReply
                        ? 'Cavabı yenilə'
                        : 'Cavab göndər'}
                  </button>
                </div>
              </article>
            )
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-frost/70">
              <span>
                Cəmi {filtered.length} rəy · Səhifə {page} / {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"
                >
                  ← Əvvəlki
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"
                >
                  Növbəti →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
