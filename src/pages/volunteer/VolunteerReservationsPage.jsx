import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNotice from '../../components/admin/AdminNotice'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import StatCard from '../../components/admin/StatCard'
import { formatDateTime } from '../../components/admin/formatters'
import { formatShiftDate, formatShiftRange } from '../../components/shift/formatters'
import { shiftApi } from '../../services/api/shiftApi'
import { playAlertSound, useRealtimeEvents } from '../../utils/realtime'

const STATUS_STYLE = {
  CONFIRMED: 'border-emerald-300/25 bg-emerald-400/10 text-emerald-100',
  PENDING: 'border-amber-300/25 bg-amber-400/10 text-amber-100',
  CANCELLED: 'border-red-300/25 bg-red-400/10 text-red-100',
  EXPIRED: 'border-white/10 bg-white/5 text-frost/50',
}

function secondsLeft(reservation, now, fetchedAt) {
  if (
    reservation?.timerRemainingSeconds != null &&
    Number.isFinite(Number(reservation.timerRemainingSeconds))
  ) {
    const elapsed = Math.max(0, Math.floor((now - fetchedAt) / 1000))
    return Math.max(0, Number(reservation.timerRemainingSeconds) - elapsed)
  }
  if (!reservation?.timerExpiresAt) return 0
  const end = new Date(reservation.timerExpiresAt).getTime()
  if (!Number.isFinite(end)) return 0
  return Math.max(0, Math.floor((end - now) / 1000))
}

function clock(total) {
  const value = Math.max(0, Math.floor(total))
  const minutes = Math.floor(value / 60)
  const seconds = value % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function VolunteerReservationsPage() {
  const [reservations, setReservations] = useState([])
  const [live, setLive] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem('ha_volunteer_sound') !== '0'
    } catch {
      return true
    }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const [fetchedAt, setFetchedAt] = useState(() => Date.now())

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev
      try {
        localStorage.setItem('ha_volunteer_sound', next ? '1' : '0')
      } catch {
        // ignore
      }
      if (next) playAlertSound('info')
      return next
    })
  }

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const [all, active] = await Promise.all([
        shiftApi.getReservations(),
        shiftApi.getActiveReservations(),
      ])
      setReservations(Array.isArray(all) ? all : [])
      setLive(Array.isArray(active) ? active : [])
      setFetchedAt(Date.now())
    } catch (err) {
      setError(err?.message || 'Aktiv rezervasiyalar yüklənmədi.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => load(true), 10000)
    return () => clearInterval(timer)
  }, [load])

  useRealtimeEvents(
    ['RESERVATION_ACTIVATED', 'SKATE_READY', 'SKATE_HANDED_OUT'],
    (ev) => {
      if (ev?.type === 'RESERVATION_ACTIVATED' && soundEnabled) {
        playAlertSound('info')
      }
      load(true)
    }
  )

  const filteredUpcoming = useMemo(() => {
    const liveIds = new Set(live.map((reservation) => reservation.id))
    const needle = search.trim().toLowerCase()
    return reservations
      .filter((reservation) => !liveIds.has(reservation.id))
      .filter((reservation) => {
        if (!needle) return true
        const haystack = [
          reservation.customerName,
          reservation.customerUsername,
          reservation.voucherCode,
          reservation.skateSize,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
  }, [reservations, live, search])

  useEffect(() => {
    setPage(1)
  }, [search])

  const PAGE_SIZE = 10
  const totalPages = Math.max(1, Math.ceil(filteredUpcoming.length / PAGE_SIZE))
  const pagedUpcoming = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredUpcoming.slice(start, start + PAGE_SIZE)
  }, [filteredUpcoming, page])

  const waiting = live.filter((reservation) => !reservation.skateReserved).length
  const preparing = live.filter((reservation) => reservation.skateReserved).length
  const handedOut = reservations.filter((reservation) => reservation.skateHandedOut).length

  async function reserve(reservation) {
    setBusyId(reservation.id)
    setError('')
    setSuccess('')
    try {
      const updated = await shiftApi.reserveReservation(reservation.id)
      setLive((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setSuccess(
        `${updated.customerName} üçün ${updated.skateSize} ölçülü konki hazırlanır.`
      )
      await load(true)
    } catch (err) {
      setError(err?.message || 'Konki rezervasiyası qeydə alınmadı.')
    } finally {
      setBusyId(null)
    }
  }

  async function fulfill(reservation) {
    setBusyId(reservation.id)
    setError('')
    setSuccess('')
    try {
      const updated = await shiftApi.fulfillReservation(reservation.id)
      setSuccess(
        `${updated.customerName} üçün konki təhvili qeydə alındı${
          updated.skateHandedOutBy ? ` (${updated.skateHandedOutBy})` : ''
        }.`
      )
      await load(true)
    } catch (err) {
      setError(err?.message || 'Konki təhvili qeydə alınmadı.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Könüllü iş masası"
        title="Konki təhvili"
        description="Müştəri taymeri aktivləşdirən kimi tələb aşağıdakı canlı siqnal bölməsində görünür. Lazımi ölçünü götürüb “Konki hazırdır” düyməsini basın, sonra təhvili qeyd edin."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                soundEnabled
                  ? 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100 hover:bg-emerald-400/25'
                  : 'border-white/15 bg-white/[0.04] text-frost/60 hover:text-white'
              }`}
            >
              {soundEnabled ? '🔔 Canlı səs: Aktiv' : '🔕 Səssiz rejim'}
            </button>
            <button
              type="button"
              onClick={() => load()}
              className="btn-ghost !px-5 !py-2.5 text-sm"
            >
              Yenilə
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-3">
          <AdminNotice tone="error">{error}</AdminNotice>
        </div>
      )}
      {success && (
        <div className="mb-3">
          <AdminNotice tone="success">{success}</AdminNotice>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-5 sm:gap-3 xl:grid-cols-4">
        <StatCard
          label="Canlı tələb"
          value={live.length}
          hint="Taymeri aktiv olan"
          icon="●"
          tone={live.length > 0 ? 'amber' : 'green'}
        />
        <StatCard
          label="Təhvil gözləyir"
          value={waiting}
          hint="Konki hələ götürülməyib"
          icon="⛸"
          tone={waiting > 0 ? 'amber' : 'green'}
        />
        <StatCard
          label="Hazırlanır"
          value={preparing}
          hint="Təhvilə hazır"
          icon="✓"
          tone="ice"
        />
        <StatCard
          label="Təhvil verilib"
          value={handedOut}
          hint="Bu günün qeydləri"
          icon="◈"
          tone="green"
        />
      </div>

      <section className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Canlı siqnal
            </h2>
            <p className="mt-1 text-xs text-frost/50">
              10 dəqiqəlik taymer bitərsə konki stoku avtomatik geri qaytarılır.
            </p>
          </div>
          <span className="chip !border-emerald-300/25 !bg-emerald-400/10 text-emerald-100">
            {live.length} aktiv
          </span>
        </div>

        {loading ? (
          <div className="glass rounded-xl p-8 text-center text-sm text-frost/45">
            Yüklənir...
          </div>
        ) : live.length === 0 ? (
          <div className="glass rounded-xl p-8 text-center">
            <p className="text-sm font-semibold text-white">Hazırda canlı tələb yoxdur</p>
            <p className="mt-1 text-xs text-frost/45">
              Müştəri “Biletlərim” bölməsindən rezervasiyanı aktivləşdirəndə burada görünəcək.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {live.map((reservation) => {
              const remaining = secondsLeft(reservation, now, fetchedAt)
              const expired = remaining <= 0
              return (
                <article
                  key={reservation.id}
                  className={`glass-strong min-w-0 overflow-hidden rounded-xl border ${
                    reservation.skateReserved
                      ? 'border-ice-300/30'
                      : 'border-amber-300/35'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-lg font-bold text-white">
                          {reservation.customerName}
                        </p>
                        <span className="text-xs text-frost/45">
                          @{reservation.customerUsername}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-frost/55">
                        {formatShiftDate(reservation.sessionDate)} ·{' '}
                        {formatShiftRange(
                          reservation.sessionStartTime,
                          reservation.sessionEndTime
                        )}{' '}
                        · Giriş {reservation.entryTime?.slice(0, 5) || '—'}
                      </p>
                    </div>
                    <span
                      className={`rounded-md border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${
                        reservation.skateReserved
                          ? 'border-ice-300/30 bg-ice-400/10 text-ice-100'
                          : 'border-amber-300/30 bg-amber-400/10 text-amber-100'
                      }`}
                    >
                      {reservation.statusLabel}
                    </span>
                  </div>

                  <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-ice-400 text-night-950 sm:h-20 sm:w-20">
                        <span className="font-display text-xl font-bold sm:text-2xl">
                          {reservation.skateSize || '—'}
                        </span>
                        <span className="-mt-1 text-[9px] font-bold uppercase tracking-wider">
                          ölçü
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-frost/40">
                          Konki rezervasiyası
                        </p>
                        <p
                          className={`mt-1 font-display text-3xl font-bold ${
                            expired ? 'text-red-200' : 'text-white'
                          }`}
                        >
                          {clock(remaining)}
                        </p>
                        <p className="text-[11px] text-frost/45">
                          {expired
                            ? 'Taymer bitdi, stok geri qaytarılır'
                            : 'Təhvil verilənə qədər taymer davam edir'}
                        </p>
                        {reservation.skateReservedAt && (
                          <p className="mt-1 text-[10px] text-ice-200/70">
                            Hazırlayan: {reservation.skateReservedBy || '—'} ·{' '}
                            {formatDateTime(reservation.skateReservedAt)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:w-40">
                      {!reservation.skateReserved ? (
                        <button
                          type="button"
                          disabled={busyId === reservation.id || expired}
                          onClick={() => reserve(reservation)}
                          className="btn-primary !px-4 !py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {busyId === reservation.id ? 'Qeyd edilir...' : 'Konki hazırdır'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === reservation.id || expired}
                          onClick={() => fulfill(reservation)}
                          className="btn-primary !px-4 !py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {busyId === reservation.id ? 'Qeyd edilir...' : 'Təhvil ver'}
                        </button>
                      )}
                      {reservation.voucherCode && (
                        <p className="truncate text-center font-mono text-[10px] text-frost/30">
                          {reservation.voucherCode}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Növbəti rezervasiyalar
            </h2>
            <p className="mt-1 text-xs text-frost/50">
              Taymer hələ aktivləşdirilməyib. Müştəri arenaya gəldikdə canlı siqnala keçəcək.
            </p>
          </div>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Müştəri, kod və ya ölçü..."
            className="w-full rounded-xl border border-white/10 bg-night-900/60 px-3 py-2 text-base text-white outline-none placeholder:text-frost/30 focus:border-ice-300/50 sm:w-72 sm:text-sm"
          />
        </div>

        <div className="glass overflow-hidden rounded-xl">
          <div className="divide-y divide-white/[0.06]">
            {!loading && filteredUpcoming.length === 0 && (
              <div className="p-8 text-center text-sm text-frost/45">
                Gözləyən rezervasiya tapılmadı.
              </div>
            )}
            {pagedUpcoming.map((reservation) => (
              <div
                key={reservation.id}
                className="flex flex-col gap-4 p-4 transition-colors hover:bg-white/[0.025] xl:flex-row xl:items-center xl:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm font-bold text-white">
                      {reservation.customerName}
                    </p>
                    <span className="text-xs text-frost/40">
                      @{reservation.customerUsername}
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                        STATUS_STYLE[reservation.status] || STATUS_STYLE.EXPIRED
                      }`}
                    >
                      {reservation.statusLabel || reservation.status}
                    </span>
                    {reservation.skateHandedOut && (
                      <span className="rounded-md border border-emerald-300/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-100">
                        Konki verilib
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-frost/50">
                    <span>
                      {formatShiftDate(reservation.sessionDate)} ·{' '}
                      {formatShiftRange(
                        reservation.sessionStartTime,
                        reservation.sessionEndTime
                      )}
                    </span>
                    <span>
                      Giriş: {reservation.entryTime?.slice(0, 5) || '—'} ·{' '}
                      {reservation.durationMinutes || 0} dəq
                    </span>
                    <span>
                      Konki: {reservation.skateSize ? `${reservation.skateSize} ölçü` : '—'}
                    </span>
                    {reservation.voucherCode && (
                      <span className="font-mono text-frost/35">
                        {reservation.voucherCode}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {reservation.skateHandedOut ? (
                    <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-frost/40">
                      Tamamlandı
                    </span>
                  ) : reservation.reservationActive ? (
                    <span className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-xs font-bold text-emerald-100">
                      Canlı siqnalda
                    </span>
                  ) : (
                    <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-frost/45">
                      Taymer gözləyir
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.02] px-4 py-3 text-xs text-frost/70">
              <span>
                Cəmi <b className="text-white">{filteredUpcoming.length}</b> rezervasiya · Səhifə{' '}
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
        </div>
      </section>
    </div>
  )
}
