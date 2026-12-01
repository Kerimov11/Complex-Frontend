import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNotice from '../../components/admin/AdminNotice'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import PaymentCard from '../../components/admin/PaymentCard'
import StatCard from '../../components/admin/StatCard'
import { formatMoney, formatNumber } from '../../components/admin/formatters'
import { adminApi } from '../../services/api/adminApi'
import { useRealtimeEvents } from '../../utils/realtime'
import { downloadCsvRows } from '../../utils/ticketExport'

const FILTERS = [
  { value: '', label: 'Hamısı' },
  { value: 'PENDING', label: 'Gözləyən' },
  { value: 'SUCCESS', label: 'Uğurlu' },
  { value: 'REFUNDED', label: 'İadə edilib' },
  { value: 'FAILED', label: 'Uğursuz' },
]

export default function FinancePage() {
  const [payments, setPayments] = useState([])
  const [filter, setFilter] = useState('')
  const [channel, setChannel] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true)
      setError('')
    }
    try {
      setPayments((await adminApi.getPayments()) || [])
    } catch (err) {
      if (!silent) {
        setError(err?.message || 'Ödənişlər yüklənmədi.')
        setPayments([])
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useRealtimeEvents(['TICKET_PURCHASED', 'TICKET_REVIEWED'], () => {
    load(true)
  })

  const summary = useMemo(() => {
    const successful = payments.filter((payment) => payment.status === 'SUCCESS')
    const online = successful.filter((payment) => payment.channel !== 'POS')
    return {
      pending: payments.filter((payment) => payment.status === 'PENDING').length,
      successful: successful.length,
      total: successful.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      online: online.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      pos: successful
        .filter((payment) => payment.channel === 'POS')
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    }
  }, [payments])

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return payments.filter((payment) => {
      if (filter && payment.status !== filter) return false
      if (channel && (payment.channel || 'ONLINE') !== channel) return false
      if (!needle) return true
      return [payment.reference, payment.transactionId, payment.username, payment.customerName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })
  }, [channel, filter, payments, search])

  useEffect(() => {
    setPage(1)
  }, [filter, channel, search])

  const PAGE_SIZE = 10
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const pagedPayments = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return visible.slice(start, start + PAGE_SIZE)
  }, [visible, page])

  function handleExportCsv() {
    downloadCsvRows(
      `maliyye-odenisler-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Tranzaksiya ID', 'Referans', 'Müştəri', 'İstifadəçi', 'Kanal', 'Üsul', 'Məbləğ (AZN)', 'Status', 'Tarix'],
      visible.map((p) => [
        p.transactionId || '',
        p.reference || '',
        p.customerName || '',
        p.username || '',
        p.channel || 'ONLINE',
        p.method || '',
        p.amount ?? 0,
        p.status || '',
        p.paidAt || p.createdAt || '',
      ])
    )
  }

  async function changeStatus(payment, status) {
    if (busyId) return
    setBusyId(payment.transactionId)
    setError('')
    try {
      const updated = await adminApi.processPayment(payment.transactionId, status)
      setPayments((prev) =>
        prev.map((item) => (item.transactionId === updated.transactionId ? updated : item))
      )
    } catch (err) {
      setError(err?.message || 'Ödəniş statusu dəyişdirilmədi.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Maliyyə və audit"
        title="Ödəniş monitorinqi"
        description="Onlayn gateway və kassir POS tranzaksiyalarını izləyin, statusları idarə edin."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={visible.length === 0}
              className="btn-ghost !px-4 !py-2.5 text-xs disabled:opacity-40"
            >
              📥 Excel (CSV)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-ghost !px-4 !py-2.5 text-xs"
            >
              📄 PDF / Çap
            </button>
            <button
              type="button"
              onClick={() => load()}
              disabled={loading}
              className="btn-ghost !px-5 !py-2.5 text-sm disabled:opacity-50"
            >
              {loading ? 'Yüklənir...' : 'Yenilə'}
            </button>
          </div>
        }
      />

      {error && <div className="mb-3"><AdminNotice tone="error">{error}</AdminNotice></div>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gözləyən"
          value={formatNumber(summary.pending)}
          hint="Manual yoxlama"
          tone={summary.pending > 0 ? 'amber' : 'green'}
        />
        <StatCard
          label="Uğurlu ödəniş"
          value={formatNumber(summary.successful)}
          hint="Ümumi tranzaksiya"
          tone="green"
        />
        <StatCard
          label="Onlayn gəlir"
          value={formatMoney(summary.online)}
          hint="Gateway"
          tone="ice"
        />
        <StatCard
          label="Kassir gəliri"
          value={formatMoney(summary.pos)}
          hint="POS"
          tone="violet"
        />
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1">
          {FILTERS.map((item) => (
            <button
              key={item.value || 'all'}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                filter === item.value
                  ? 'bg-ice-400 text-night-950'
                  : 'text-frost/60 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={channel}
            onChange={(event) => setChannel(event.target.value)}
            className="rounded-xl border border-white/10 bg-night-900/60 px-3 py-2 text-base text-white outline-none focus:border-ice-300/50 sm:text-sm"
          >
            <option value="">Bütün kanallar</option>
            <option value="ONLINE">Onlayn</option>
            <option value="POS">POS</option>
          </select>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Referans, istifadəçi..."
            className="rounded-xl border border-white/10 bg-night-900/60 px-3 py-2 text-base text-white outline-none placeholder:text-frost/30 focus:border-ice-300/50 sm:text-sm"
          />
        </div>
      </div>

      {loading && payments.length === 0 ? (
        <div className="glass mt-5 rounded-xl p-10 text-center text-sm text-frost/45">
          Ödənişlər yüklənir...
        </div>
      ) : visible.length === 0 ? (
        <div className="glass mt-5 rounded-xl p-10 text-center text-sm text-frost/45">
          Bu filtr üzrə ödəniş tapılmadı.
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {pagedPayments.map((payment) => (
              <PaymentCard
                key={payment.transactionId}
                payment={payment}
                busy={busyId === payment.transactionId}
                onChange={changeStatus}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-frost/70">
              <span>
                Cəmi <b className="text-white">{visible.length}</b> ödəniş · Səhifə{' '}
                <b className="text-white">{page}</b> / {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-ghost !px-3.5 !py-1.5 text-xs disabled:opacity-40"
                >
                  ← Əvvəlki
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-ghost !px-3.5 !py-1.5 text-xs disabled:opacity-40"
                >
                  Növbəti →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
