import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNotice from '../../components/admin/AdminNotice'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import { formatDateTime } from '../../components/admin/formatters'
import { adminApi } from '../../services/api/adminApi'
import { downloadCsvRows } from '../../utils/ticketExport'

const ACTION_FILTERS = [
  { key: 'ALL', label: 'Bütün əməliyyatlar' },
  { key: 'TICKET_APPROVED', label: 'Bilet təsdiqi' },
  { key: 'TICKET_REJECTED', label: 'Bilet rəddi' },
  { key: 'TICKET_REFUNDED', label: 'Bilet geri qaytarma' },
  { key: 'PROMO_CREATED', label: 'Promo kod yaradıldı' },
  { key: 'PROMO_DISABLED', label: 'Promo kod deaktiv' },
  { key: 'CASHIER_SCAN', label: 'Kassa QR skanı' },
  { key: 'TURNSTILE_CHECKIN', label: 'Turniket girişi' },
  { key: 'SKATE_STOCK_UPDATED', label: 'Stok düzəlişi' },
  { key: 'SKATE_RESTOCKED', label: 'Anbar artırılması' },
  { key: 'SKATE_DAMAGED_WRITEOFF', label: 'Zədəli silinmə' },
  { key: 'FEEDBACK_REPLIED', label: 'Rəyə cavab' },
]

const ACTION_BADGE = {
  TICKET_APPROVED: 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100',
  IDENTITY_APPROVED: 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100',
  TICKET_REJECTED: 'border-red-400/35 bg-red-500/15 text-red-100',
  TICKET_REFUNDED: 'border-sky-300/35 bg-sky-400/15 text-sky-100',
  PROMO_CREATED: 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100',
  PROMO_ENABLED: 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100',
  PROMO_DISABLED: 'border-orange-300/35 bg-orange-400/15 text-orange-100',
  PROMO_DELETED: 'border-red-400/35 bg-red-500/15 text-red-100',
  TURNSTILE_CHECKIN: 'border-sky-300/35 bg-sky-400/15 text-sky-100',
  CASHIER_SCAN: 'border-amber-300/35 bg-amber-400/15 text-amber-100',
  SKATE_STOCK_UPDATED: 'border-purple-300/35 bg-purple-400/15 text-purple-100',
  SKATE_RESTOCKED: 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100',
  SKATE_DAMAGED_WRITEOFF: 'border-orange-300/35 bg-orange-400/15 text-orange-100',
  FEEDBACK_REPLIED: 'border-ice-300/35 bg-ice-400/15 text-ice-100',
}

function getTodayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getYesterdayISO() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const PAGE_SIZE = 15

export default function AuditLogsPage() {
  const todayStr = useMemo(() => getTodayISO(), [])
  const yesterdayStr = useMemo(() => getYesterdayISO(), [])
  const [dateFilter, setDateFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.getAuditLogs({
        action: actionFilter === 'ALL' ? '' : actionFilter,
        date: dateFilter || '',
      })
      setItems(Array.isArray(res) ? res : [])
    } catch (err) {
      setError(err?.message || 'Əməliyyat jurnalı yüklənə bilmədi.')
    } finally {
      setLoading(false)
    }
  }, [actionFilter, dateFilter])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((log) => {
      const hay = `${log.actorUsername || ''} ${log.action || ''} ${log.targetId || ''} ${log.details || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [items, search])

  useEffect(() => {
    setPage(1)
  }, [search, actionFilter, dateFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, page])

  function handleExportCsv() {
    downloadCsvRows(
      `audit-jurnali-${dateFilter || 'hamisi'}.csv`,
      ['ID', 'Tarix və Saat', 'İcraçı', 'Əməliyyat', 'Hədəf Növü', 'Hədəf Kodu', 'Təfərrüat'],
      filtered.map((item) => [
        item.id,
        formatDateTime(item.createdAt),
        item.actorUsername || '',
        item.action || '',
        item.targetType || '',
        item.targetId || '',
        item.details || '',
      ])
    )
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Təhlükəsizlik və daxili nəzarət"
        title="Əməliyyat jurnalı (Audit Log)"
        description="Sistemdə hansı əməkdaşın nə vaxt hansı bileti təsdiqlədiyini, rədd etdiyini, stoku dəyişdiyini və ya turniketdən keçirdiyini izləyin."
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
              onClick={load}
              className="btn-ghost !px-4 !py-2 text-xs"
            >
              Yenilə
            </button>
          </div>
        }
      />

      <div className="glass mb-5 space-y-3 rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                dateFilter === ''
                  ? 'bg-ice-400 text-night-950'
                  : 'bg-white/5 text-frost/70 hover:text-white'
              }`}
            >
              Bütün tarixlər
            </button>
            <button
              type="button"
              onClick={() => setDateFilter(todayStr)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                dateFilter === todayStr
                  ? 'bg-ice-400 text-night-950'
                  : 'bg-white/5 text-frost/70 hover:text-white'
              }`}
            >
              Bu gün
            </button>
            <button
              type="button"
              onClick={() => setDateFilter(yesterdayStr)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                dateFilter === yesterdayStr
                  ? 'bg-ice-400 text-night-950'
                  : 'bg-white/5 text-frost/70 hover:text-white'
              }`}
            >
              Dünən
            </button>
            <input
              type="date"
              value={dateFilter}
              max={todayStr}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-white/15 bg-night-900 px-2.5 py-1.5 text-base font-bold text-white outline-none [color-scheme:dark] sm:text-xs"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-lg border border-white/15 bg-night-900 px-3 py-1.5 text-base font-semibold text-white outline-none sm:text-xs"
          >
            {ACTION_FILTERS.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="İcraçı (@kassir, @admin), bilet kodu (SAV-...), razmer və ya təfərrüat üzrə axtar..."
          className="w-full rounded-xl border border-white/15 bg-night-950/70 px-4 py-2.5 text-base text-white placeholder-frost/40 outline-none focus:border-ice-300/50 sm:text-xs"
        />
      </div>

      {error && (
        <div className="mb-4">
          <AdminNotice tone="error">{error}</AdminNotice>
        </div>
      )}

      {loading ? (
        <div className="glass rounded-xl p-8 text-center text-sm text-frost/60">
          Jurnal yüklənir…
        </div>
      ) : paged.length === 0 ? (
        <div className="glass-strong rounded-xl p-10 text-center text-sm text-frost/60">
          Seçilmiş meyarlara uyğun əməliyyat qeydi tapılmadı.
        </div>
      ) : (
        <div className="glass-strong overflow-hidden rounded-xl border border-white/10">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.03] text-[10px] font-bold uppercase tracking-wider text-frost/55">
                <tr>
                  <th className="px-4 py-3">Tarix / Saat</th>
                  <th className="px-4 py-3">İcraçı</th>
                  <th className="px-4 py-3">Əməliyyat</th>
                  <th className="px-4 py-3">Hədəf</th>
                  <th className="px-4 py-3">Təfərrüat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {paged.map((log) => {
                  const cls =
                    ACTION_BADGE[log.action] ||
                    'border-white/20 bg-white/5 text-frost/80'
                  return (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-frost/70">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-ice-200">
                        @{log.actorUsername}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${cls}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-white">
                        {log.targetId || '—'}
                      </td>
                      <td className="px-4 py-3 text-frost/85">
                        {log.details || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-frost/70">
              <span>
                Cəmi {filtered.length} qeyd · Səhifə {page} / {totalPages}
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
