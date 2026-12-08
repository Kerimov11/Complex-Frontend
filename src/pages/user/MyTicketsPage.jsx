import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QrCode from '../../components/booking/QrCode'
import SectionTitle from '../../components/SectionTitle'
import { api } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { formatDateAZ, pad, secondsToClock } from '../../utils/datetime'
import { useInstallPrompt } from '../../utils/pwa'
import { skateReservationCheck } from '../../utils/schedule'
import { useRealtimeEvents } from '../../utils/realtime'
import { useEscapeKey } from '../../utils/useEscapeKey'
import { loadTicketsCache, saveTicketsCache } from '../../utils/ticketCache'
import { downloadTicketImage, printTicketPdf, shareTicket } from '../../utils/ticketExport'

const STATUS_STYLE = {
  ACTIVE: 'border-emerald-300/30 bg-emerald-400/10 text-emerald-100',
  USED: 'border-sky-300/25 bg-sky-400/10 text-sky-100',
  EXPIRED: 'border-white/10 bg-white/5 text-frost/55',
  CANCELLED: 'border-red-300/30 bg-red-400/10 text-red-100',
  PENDING: 'border-amber-300/30 bg-amber-400/10 text-amber-100',
}

function timeLabel(value) {
  return value ? String(value).slice(0, 5) : '—'
}

function dateTimeLabel(value) {
  if (!value) return '—'
  const d = new Date(value)
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}

function ticketSecondsLeft(ticket, now, fetchedAt) {
  if (
    ticket?.timerRemainingSeconds != null &&
    Number.isFinite(Number(ticket.timerRemainingSeconds))
  ) {
    const elapsed = Math.max(0, Math.floor((now - fetchedAt) / 1000))
    return Math.max(0, Number(ticket.timerRemainingSeconds) - elapsed)
  }
  if (!ticket?.timerExpiresAt) return 0
  const end = new Date(ticket.timerExpiresAt).getTime()
  if (!Number.isFinite(end)) return 0
  return Math.max(0, Math.floor((end - now) / 1000))
}

function clockLabel(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isFinite(d.getTime()) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '—'
}

function moneyLabel(value) {
  const n = Number(value)
  return Number.isFinite(n) ? `${(Math.round(n * 100) / 100).toFixed(2)} AZN` : '—'
}

function isSessionDurationFinished(ticket, currentNow) {
  if (ticket?.skateReturned) return true
  if (ticket?.canReturnSkates) return true
  if (!ticket?.checkedInAt) return false
  const durationMins = ticket.durationMinutes || 60
  const entryMs = new Date(ticket.checkedInAt).getTime()
  if (!Number.isFinite(entryMs)) return false
  return currentNow >= entryMs + durationMins * 60 * 1000
}

function getSessionRemainingMinutes(ticket, currentNow) {
  if (!ticket?.checkedInAt) return 0
  const durationMins = ticket.durationMinutes || 60
  const entryMs = new Date(ticket.checkedInAt).getTime()
  if (!Number.isFinite(entryMs)) return 0
  const finishMs = entryMs + durationMins * 60 * 1000
  const diffMs = finishMs - currentNow
  return Math.max(0, Math.ceil(diffMs / (60 * 1000)))
}

export default function MyTicketsPage() {
  const { user } = useAuth()
  const username = user?.username || ''
  const { canInstall, promptInstall } = useInstallPrompt()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ticketErrors, setTicketErrors] = useState({})
  const [confirmState, setConfirmState] = useState(null)
  const [refundConfirm, setRefundConfirm] = useState(null)
  const [refundingCode, setRefundingCode] = useState(null)
  const [offlineSince, setOfflineSince] = useState(null)
  const [success, setSuccess] = useState('')
  const [busyCode, setBusyCode] = useState(null)
  const [returningCode, setReturningCode] = useState(null)
  const [filter, setFilter] = useState('active')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [now, setNow] = useState(() => Date.now())
  const [fetchedAt, setFetchedAt] = useState(() => Date.now())
  const qrRefs = useRef({})

  const load = useCallback(async (silent = false) => {
    setError('')
    if (!silent) {
      // Son yadda saxlanmış siyahı dərhal göstərilir (QR kodlar gözləmədən açılır); server cavab verəndə
      // təzə siyahı onu əvəz edir. Server yatıbsa və ya şəbəkə zəifdirsə istifadəçi boş ekranda gözləmir.
      const cached = loadTicketsCache(username)
      if (cached) {
        setTickets(cached.tickets)
        setFetchedAt(Date.now())
        setLoading(false)
      } else {
        setLoading(true)
      }
    }
    try {
      const list = await api.getMyTickets()
      const next = Array.isArray(list) ? list : []
      setTickets(next)
      setFetchedAt(Date.now())
      setOfflineSince(null)
      saveTicketsCache(username, next)
    } catch (err) {
      // Serverə çatmaq mümkün deyilsə (status 0) son uğurlu nüsxəni göstəririk: QR kodlar oflayn da açılır.
      const cached = err?.status === 0 ? loadTicketsCache(username) : null
      if (cached) {
        setTickets(cached.tickets)
        setFetchedAt(Date.now())
        setOfflineSince(cached.savedAt || Date.now())
      } else {
        setError(err?.message || 'Bilet tarixçəsi yüklənmədi.')
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [username])

  useEffect(() => {
    load()
    const onFocus = () => load(true)
    const onVisibility = () => {
      if (!document.hidden) load(true)
    }
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [load])

  const offline = offlineSince !== null

  // Pəncərələr Escape ilə bağlanır (geri qaytarma gedərkən yox).
  useEscapeKey(Boolean(refundConfirm) && !refundingCode, () => setRefundConfirm(null))
  useEscapeKey(Boolean(confirmState), () => setConfirmState(null))

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [])

  // Təsdiq gözləyən biletlər olduqda kassir təsdiq edən kimi avtomatik yenilə
  const hasPendingReview = tickets.some(
    (ticket) => ticket.identityReviewStatus === 'PENDING_REVIEW'
  )
  useEffect(() => {
    if (!hasPendingReview) return undefined
    const timer = setInterval(() => load(true), 5000)
    return () => clearInterval(timer)
  }, [hasPendingReview, load])

  const hasActiveTimer = tickets.some((ticket) => ticket.reservationActive)
  useEffect(() => {
    if (!hasActiveTimer) return undefined
    const timer = setInterval(() => load(true), 15000)
    return () => clearInterval(timer)
  }, [hasActiveTimer, load])

  useEffect(() => {
    if (!hasActiveTimer) return undefined
    const finished = tickets.some(
      (ticket) => ticket.reservationActive && ticketSecondsLeft(ticket, now, fetchedAt) <= 0
    )
    if (!finished) return undefined
    const timer = setTimeout(() => load(true), 2500)
    return () => clearTimeout(timer)
  }, [now, fetchedAt, tickets, hasActiveTimer, load])

  useRealtimeEvents(
    [
      'TICKET_REVIEWED',
      'RESERVATION_ACTIVATED',
      'SKATE_READY',
      'SKATE_HANDED_OUT',
      'TURNSTILE_CHECKIN',
      'SKATE_RETURNED',
      'TICKET_REFUNDED',
    ],
    () => {
      load(true)
    }
  )

  const shown = useMemo(() => {
    // Yalnız ödənişi təsdiq olunmuş biletlər göstərilir (ödənişi tamamlanmamış PENDING biletlər düşmür)
    const paidTickets = tickets.filter((ticket) => ticket.status !== 'PENDING')
    let base = paidTickets
    if (filter === 'past') {
      base = paidTickets.filter((ticket) =>
        ['USED', 'EXPIRED', 'CANCELLED'].includes(ticket.status)
      )
    } else if (filter === 'active') {
      base = paidTickets.filter(
        (ticket) =>
          ticket.status === 'ACTIVE' ||
          (ticket.checkedInAt &&
            (ticket.skateStockDeducted || ticket.skateHandedOut) &&
            !ticket.skateReturned)
      )
    }
    const q = searchQuery.trim().toLowerCase()
    if (!q) return base
    return base.filter((t) => {
      const hay = `${t.ticketCode || ''} ${t.sessionDate || ''} ${(t.skateSizes || []).join(' ')} ${t.statusLabel || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [tickets, filter, searchQuery])

  useEffect(() => {
    setPage(1)
  }, [filter, searchQuery])

  const PAGE_SIZE = 8
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const pagedTickets = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return shown.slice(start, start + PAGE_SIZE)
  }, [shown, page])

  async function handleReturnSkates(ticket) {
    if (returningCode) return
    const code = ticket.ticketCode
    setReturningCode(code)
    setError('')
    setSuccess('')
    try {
      const updated = await api.returnTicketSkates(code)
      setTickets((prev) =>
        prev.map((item) => (item.ticketCode === code ? { ...item, ...updated } : item))
      )
      setSuccess(
        `Konki uğurla təhvil verildi! Bilet üzrə ${
          ticket.participantCount > 1
            ? `${ticket.participantCount} cüt konki`
            : 'konki'
        } avtomatik anbar stokuna əlavə olundu.`
      )
      await load(true)
    } catch (err) {
      const msg = err?.message || 'Konkini təhvil vermək mümkün olmadı.'
      setError(msg)
      setTicketErrors((prev) => ({ ...prev, [code]: msg }))
    } finally {
      setReturningCode(null)
    }
  }

  async function handleRefund(ticket) {
    if (refundingCode) return
    const code = ticket.ticketCode
    setRefundingCode(code)
    setError('')
    setSuccess('')
    try {
      const result = await api.refundTicket(code)
      setRefundConfirm(null)
      setSuccess(result?.message || 'Bilet geri qaytarıldı.')
      await load(true)
    } catch (err) {
      // Pəncərə açıq qalır və səbəbi göstərir (məs. girişdən 10 dəqiqə keçib); siyahı yenilənir.
      const msg = err?.message || 'Bileti geri qaytarmaq mümkün olmadı.'
      setRefundConfirm((prev) => (prev ? { ...prev, error: msg } : prev))
      await load(true)
    } finally {
      setRefundingCode(null)
    }
  }

  async function activate(ticket, skipConfirm = false) {
    if (busyCode) return

    const check = skateReservationCheck(ticket.durationMinutes || 60, new Date())
    if (!check.allowed) {
      setError(check.message)
      setTicketErrors((prev) => ({ ...prev, [ticket.ticketCode]: check.message }))
      return
    }
    if (check.confirmMessage && !skipConfirm) {
      setTicketErrors((prev) => ({ ...prev, [ticket.ticketCode]: '' }))
      setConfirmState({ ticket, message: check.confirmMessage })
      return
    }

    setBusyCode(ticket.ticketCode)
    setError('')
    setTicketErrors((prev) => ({ ...prev, [ticket.ticketCode]: '' }))
    setSuccess('')
    try {
      const updated = await api.activateTicket(ticket.ticketCode)
      setTickets((prev) =>
        prev.map((item) =>
          item.ticketCode === ticket.ticketCode ? { ...item, ...updated } : item
        )
      )
      setFetchedAt(Date.now())
      setSuccess(
        'Konki rezervasiyası aktivləşdirildi. Könüllü heyəti konkilərinizi hazırlayacaq.'
      )
      await load(true)
    } catch (err) {
      const msg = err?.message || 'Rezervasiya aktivləşdirilə bilmədi.'
      setError(msg)
      setTicketErrors((prev) => ({ ...prev, [ticket.ticketCode]: msg }))
    } finally {
      setBusyCode(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
      <SectionTitle
        eyebrow="Müştəri paneli"
        title="Biletlərim"
        description="Keçmiş və aktiv biletləriniz, QR kodlarınız və konki rezervasiyasının əl ilə aktivləşdirilməsi."
      />

      <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'active', label: 'Aktiv biletlər' },
            { key: 'past', label: 'Keçmiş biletlər' },
            { key: 'all', label: 'Hamısı' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-md px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
                filter === tab.key
                  ? 'bg-ice-400 text-night-950'
                  : 'glass text-frost/65 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Bilet kodu, tarix və ya razmer..."
            className="w-full rounded-xl border border-white/15 bg-night-900/70 px-3.5 py-2 text-base text-white placeholder-frost/40 outline-none focus:border-ice-300/50 sm:w-60 sm:text-xs"
          />
          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              className="btn-ghost flex-1 py-2.5 sm:flex-none"
            >
              📲 Tətbiq kimi quraşdır
            </button>
          )}
          <button type="button" onClick={() => load()} className="btn-ghost flex-1 py-2.5 sm:flex-none">
            Yenilə
          </button>
          <Link to="/bilet" className="btn-primary flex-1 py-2.5 sm:flex-none">
            Yeni bilet al
          </Link>
        </div>
      </div>

      {offline && (
        <div
          role="status"
          className="mt-5 rounded-lg border border-amber-300/35 bg-amber-400/10 px-4 py-3 text-sm leading-relaxed text-amber-100"
        >
          <b>Oflayn rejimdəsiniz.</b>{' '}
          <span>
            QR biletləriniz bu cihazda saxlanılıb və internet olmadan da açılır. Konki rezervasiyası və geri qaytarma üçün internet lazımdır.
          </span>{' '}
          <span className="text-amber-100/75">{`Son yenilənmə: ${dateTimeLabel(offlineSince)}`}</span>
        </div>
      )}
      {error && (
        <div className="mt-5 rounded-lg border border-red-300/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      )}
      {success && (
        <div className="mt-5 rounded-lg border border-emerald-300/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
          {success}
        </div>
      )}

      {loading ? (
        <div className="glass mt-6 rounded-xl p-8 text-center text-sm text-frost/60">
          Biletlər yüklənir…
        </div>
      ) : shown.length === 0 ? (
        <div className="glass-strong mt-6 rounded-xl p-10 text-center">
          <p className="font-display text-xl font-bold text-white">
            Bu bölmədə bilet yoxdur
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-frost/60">
            Yeni bilet aldıqdan sonra o, avtomatik olaraq burada görünəcək.
          </p>
          <Link to="/bilet" className="btn-primary mt-5 inline-flex">
            Bilet al
          </Link>
        </div>
      ) : (
        <>
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {pagedTickets.map((ticket) => {
            const secondsLeft = ticketSecondsLeft(ticket, now, fetchedAt)
            const activeTimer = Boolean(ticket.reservationActive) && secondsLeft > 0
            const attemptsLeft =
              ticket.remainingActivations ??
              Math.max(0, (ticket.maxActivations || 2) - (ticket.activationCount || 0))
            const canActivate = Boolean(ticket.canActivate) && attemptsLeft > 0
            const statusStyle = STATUS_STYLE[ticket.status] || STATUS_STYLE.EXPIRED
            const isBooking = ticket.source === 'BOOKING'
            // Ləğv olunmuş (məs. geri qaytarılmış) bilet üçün təsdiq/aktivləşdirmə göstərişləri və QR ixracı göstərilmir.
            const isClosed = ticket.status === 'CANCELLED'
            const isPendingReview =
              isBooking && !isClosed && ticket.identityReviewStatus === 'PENDING_REVIEW'
            const canExportTicket =
              !isClosed && !isPendingReview && ticket.identityReviewStatus !== 'REJECTED'

            return (
              <article
                key={`${ticket.source}-${ticket.ticketCode}`}
                className="glass-strong min-w-0 overflow-hidden rounded-xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-dashed border-white/20 px-4 py-4 sm:gap-4 sm:px-5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ice-300">
                      {isBooking ? 'Onlayn bilet' : 'Kassa bileti'}
                    </p>
                    <p className="mt-1 truncate font-display text-lg font-bold tracking-wider text-white">
                      {ticket.ticketCode}
                    </p>
                    <p className="mt-1 text-[11px] text-frost/50">
                      {`Alınma: ${dateTimeLabel(ticket.purchaseDate)}`}
                    </p>
                  </div>
                  <span className={`chip shrink-0 border ${statusStyle}`}>
                    {ticket.statusLabel || ticket.status}
                  </span>
                </div>

                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:gap-5 sm:p-5">
                  <div className="flex shrink-0 flex-col items-center gap-2 self-center sm:self-start">
                    <div
                      ref={(el) => {
                        qrRefs.current[ticket.ticketCode] = el
                      }}
                      className="relative grid place-items-center overflow-hidden rounded-lg border border-white/10 bg-white p-3 text-night-950"
                    >
                      <div
                        className={
                          isPendingReview
                            ? 'blur-md select-none pointer-events-none opacity-25 transition-all duration-300'
                            : isClosed
                              ? 'select-none pointer-events-none opacity-20 grayscale transition-all duration-300'
                              : 'transition-all duration-300'
                        }
                      >
                        <QrCode value={ticket.qrCode || ticket.ticketCode} className="h-24 w-24" />
                      </div>
                      {isPendingReview && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-night-950/75 p-1 text-center backdrop-blur-sm">
                          <span className="text-xl">🔒</span>
                          <span className="mt-1 text-[9px] font-bold leading-tight text-amber-200">
                            Təsdiq gözləyir
                          </span>
                          <span className="mt-0.5 text-[8px] font-medium text-frost/60">
                            QR bloklanıb
                          </span>
                        </div>
                      )}
                    </div>

                    {canExportTicket && (
                      <div className="grid w-full grid-cols-3 gap-1">
                        <button
                          type="button"
                          title="Bileti şəkil (PNG) olaraq yüklə"
                          onClick={() =>
                            downloadTicketImage(ticket, qrRefs.current[ticket.ticketCode])
                          }
                          className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-1 text-[10px] font-bold text-frost/80 transition-colors hover:border-ice-300/40 hover:bg-ice-400/15 hover:text-white"
                        >
                          📥 Şəkil
                        </button>
                        <button
                          type="button"
                          title="PDF kimi saxla və ya çap et"
                          onClick={() =>
                            printTicketPdf(ticket, qrRefs.current[ticket.ticketCode])
                          }
                          className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-1 text-[10px] font-bold text-frost/80 transition-colors hover:border-ice-300/40 hover:bg-ice-400/15 hover:text-white"
                        >
                          📄 PDF
                        </button>
                        <button
                          type="button"
                          title="Bileti paylaş"
                          onClick={async () => {
                            const res = await shareTicket(ticket)
                            if (res?.method === 'clipboard') {
                              setSuccess('Bilet məlumatları mübadilə buferinə kopyalandı!')
                            }
                          }}
                          className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-1 text-[10px] font-bold text-frost/80 transition-colors hover:border-ice-300/40 hover:bg-ice-400/15 hover:text-white"
                        >
                          🔗 Paylaş
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-3 text-sm">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-frost/45">
                        Bilet və giriş
                      </p>
                      <p className="mt-0.5 font-semibold text-white">
                        {ticket.sessionDate ? formatDateAZ(ticket.sessionDate) : 'Sərbəst tarix'}
                      </p>
                      <p className="text-xs text-frost/60">
                        {ticket.checkedInAt || ticket.iceEntryTime
                          ? `Buza giriş: ${ticket.iceEntryTime || timeLabel(ticket.checkedInAt)} · Çıxış: ${ticket.iceExitTime || timeLabel(ticket.checkedOutAt)} (${ticket.durationMinutes || 60} dəq)`
                          : `Giriş: İş saatları içində istənilən vaxt · ${ticket.durationMinutes || 60} dəqiqəlik sürüş`}
                      </p>
                    </div>

                    {isBooking && (
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                          <span className="text-frost/45">İştirakçı</span>
                          <p className="font-bold text-white">{ticket.participantCount || 1}</p>
                        </div>
                        <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                          <span className="text-frost/45">Konki razmeri</span>
                          <p className="font-bold text-white">
                            {(ticket.skateSizes || []).join(', ') || '—'}
                          </p>
                        </div>
                      </div>
                    )}

                    {isPendingReview && (
                      <div className="rounded-xl border border-amber-300/35 bg-amber-400/12 px-3 py-2.5 text-xs leading-relaxed text-amber-100">
                        <b>Təsdiq gözləyir:</b> Bilet və təqdim olunan sənəd/foto məlumatlarınız kassir tərəfindən yoxlanılır və biletiniz ən qısa müddətdə təsdiqlənəcək.
                      </div>
                    )}

                    {isBooking && ticket.identityReviewStatus === 'REJECTED' && (
                      <div className="rounded-xl border border-red-400/35 bg-red-500/12 px-3 py-2.5 text-xs leading-relaxed text-red-100">
                        <b>Şəxsiyyət / bilet təsdiqi rədd edilib:</b>{' '}
                        {ticket.identityRejectionReason || 'Zəhmət olmasa qaydalara uyğun yeni foto yükləyin.'}{' '}
                        {ticket.status === 'CANCELLED' && (
                          <span className="block mt-1 font-semibold text-emerald-200">
                            Bilet ləğv olundu və ödəniş kartınıza geri qaytarıldı.
                          </span>
                        )}
                        <Link to="/hesabim" className="mt-1 inline-block underline font-bold">
                          Hesabım bölməsindən yenidən göndərin
                        </Link>
                      </div>
                    )}

                    {isBooking && !isClosed && !ticket.skateHandedOut && (
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-frost/55">Aktivləşdirmə cəhdi</span>
                          <b className="text-white">
                            {ticket.activationCount || 0} / {ticket.maxActivations || 2}
                          </b>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-ice-400"
                            style={{
                              width: `${
                                ((ticket.activationCount || 0) /
                                  (ticket.maxActivations || 2)) *
                                100
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {isClosed ? null : isPendingReview ? (
                      <p className="rounded-xl border border-amber-300/25 bg-amber-400/10 px-3 py-2.5 text-xs text-amber-100">
                        Biletiniz kassir tərəfindən təsdiqləndikdən sonra konki rezervasiyası aktivləşdirilə bilər.
                      </p>
                    ) : activeTimer ? (
                      <div className="rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-3 py-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                          Konki rezervasiyası aktivdir
                        </p>
                        <p className="mt-1 font-display text-2xl font-bold text-white">
                          {secondsToClock(secondsLeft)}
                        </p>
                        <p className="text-[11px] text-emerald-100/70">
                          Könüllü heyəti konkilərinizi hazırlayır. Taymer bitərsə stok
                          avtomatik geri qaytarılır.
                        </p>
                      </div>
                    ) : ticket.skateReturned ? (
                      <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-3 text-xs">
                        <div className="flex items-center gap-2 font-bold text-emerald-200">
                          <span>✅</span>
                          <span>Konki anbara təhvil verildi</span>
                        </div>
                        <p className="mt-1 text-[11px] text-emerald-100/75">
                          {ticket.participantCount > 1
                            ? `Bilet üzrə ${ticket.participantCount} cüt konki anbar stokuna qaytarıldı.`
                            : 'Konki uğurla təhvil verildi və anbar stokuna əlavə olundu.'}
                        </p>
                      </div>
                    ) : ticket.checkedInAt &&
                      (ticket.skateStockDeducted || ticket.skateHandedOut) &&
                      isSessionDurationFinished(ticket, now) ? (
                      <div className="space-y-2">
                        {ticketErrors[ticket.ticketCode] && (
                          <p className="rounded-lg border border-red-400/35 bg-red-500/12 px-3 py-2 text-xs font-semibold text-red-100">
                            {ticketErrors[ticket.ticketCode]}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={returningCode === ticket.ticketCode}
                          onClick={() => handleReturnSkates(ticket)}
                          className="btn-primary w-full !bg-gradient-to-r !from-emerald-500 !to-teal-500 hover:!from-emerald-400 hover:!to-teal-400 !py-3 text-sm font-bold shadow-lg shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {returningCode === ticket.ticketCode ? (
                            <span className="flex items-center justify-center gap-2">
                              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                              Konki anbara qaytarılır…
                            </span>
                          ) : (
                            <span>
                              ⛸️ {ticket.participantCount > 1 ? 'Konkiləri təhvil verdim' : 'Konkini təhvil verdim'}
                            </span>
                          )}
                        </button>
                        <p className="text-center text-[11px] text-frost/60">
                          1 saatlıq seansınız başa çatdı. Düyməni basdıqda konki(lər) avtomatik inventar stokuna əlavə olunacaq.
                        </p>
                      </div>
                    ) : ticket.checkedInAt && !isSessionDurationFinished(ticket, now) ? (
                      <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-3.5 py-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sky-200">⛸️ Buz seansı davam edir</span>
                          <span className="rounded-md bg-sky-400/20 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-100">
                            {getSessionRemainingMinutes(ticket, now)} dəq qalıb
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-frost/70">
                          1 saatlıq seansınız bitdikdən sonra konkini anbara təhvil vermək üçün düymə burada aktiv olacaq.
                        </p>
                      </div>
                    ) : isBooking && ticket.skateHandedOut ? (
                      <p className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-3 py-2.5 text-xs font-semibold text-emerald-100">
                        Konki təhvil alındı
                      </p>
                    ) : canActivate ? (
                      <div className="space-y-2">
                        {ticketErrors[ticket.ticketCode] && (
                          <p className="rounded-lg border border-red-400/35 bg-red-500/12 px-3 py-2 text-xs font-semibold text-red-100">
                            {ticketErrors[ticket.ticketCode]}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={busyCode === ticket.ticketCode}
                          onClick={() => activate(ticket)}
                          className="btn-primary w-full !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busyCode === ticket.ticketCode
                            ? 'Aktivləşdirilir…'
                            : `Konki rezervasiyasını aktivləşdir (${attemptsLeft} cəhd qalıb)`}
                        </button>
                      </div>
                    ) : isBooking && ticket.identityReviewStatus === 'REJECTED' ? null : isBooking && ticket.status === 'ACTIVE' ? (
                      <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-frost/55">
                        {attemptsLeft > 0
                          ? 'Rezervasiyanı aktivləşdirmək üçün arenaya yaxınlaşdıqda düyməni basın.'
                          : 'Bu bilet üçün 2 aktivləşdirmə cəhdi istifadə olunub.'}
                      </p>
                    ) : null}

                    {isBooking && ticket.canRefund && !offline && (
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                        <p className="text-[11px] leading-relaxed text-frost/60">
                          {ticket.refundDeadline
                            ? `Geri qaytarma ${clockLabel(ticket.refundDeadline)}-dək mümkündür`
                            : 'Buza girməzdən əvvəl istənilən vaxt geri qaytara bilərsiniz.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setRefundConfirm({ ticket, error: '' })}
                          className="mt-2 w-full rounded-lg border border-red-300/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-100 transition-colors hover:bg-red-500/20"
                        >
                          Bileti geri qaytar
                        </button>
                      </div>
                    )}

                    {isBooking && ticket.refunded && ticket.identityReviewStatus !== 'REJECTED' && (
                      <div className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-3 py-2.5 text-xs text-emerald-100">
                        <b>Ödəniş geri qaytarılıb</b>
                        <p className="mt-0.5 text-[11px] text-emerald-100/75">
                          {`Geri qaytarılan məbləğ: ${moneyLabel(ticket.paidAmount)}`}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-frost/70">
            <span>
              Cəmi <b className="text-white">{shown.length}</b> bilet · Səhifə{' '}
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

      {refundConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="refund-dialog-title"
          className="fixed inset-0 z-50 grid place-items-center bg-night-950/75 p-4 backdrop-blur-sm"
        >
          <div className="glass-strong w-full max-w-md rounded-xl border border-red-300/30 p-6">
            <p id="refund-dialog-title" className="font-display text-lg font-bold text-red-100">
              Bileti geri qaytar
            </p>
            <p className="mt-2 text-sm leading-relaxed text-frost/80">
              {Number(refundConfirm.ticket.paidAmount) > 0
                ? 'Bilet ləğv olunacaq və ödənilmiş məbləğ geri qaytarılacaq.'
                : 'Pulsuz bilet ləğv olunacaq.'}
            </p>
            {Number(refundConfirm.ticket.paidAmount) > 0 && (
              <p className="mt-3 flex items-center justify-between rounded-lg bg-white/[0.05] px-3 py-2 text-sm">
                <span className="text-frost/65">Geri qaytarılacaq məbləğ</span>
                <b className="text-white">{moneyLabel(refundConfirm.ticket.paidAmount)}</b>
              </p>
            )}
            {refundConfirm.ticket.skateHandedOut && (
              <p className="mt-3 text-xs leading-relaxed text-amber-100">
                Konkini artıq təhvil almısınızsa, onu könüllü heyətinə qaytarın.
              </p>
            )}
            <p className="mt-3 text-xs text-frost/55">Bu əməliyyatı geri almaq mümkün deyil.</p>
            {refundConfirm.error && (
              <p className="mt-3 rounded-lg border border-red-400/35 bg-red-500/12 px-3 py-2 text-xs font-semibold text-red-100">
                {refundConfirm.error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                autoFocus
                disabled={Boolean(refundingCode)}
                onClick={() => setRefundConfirm(null)}
                className="btn-ghost !py-2 text-xs disabled:opacity-50"
              >
                Vaz keç
              </button>
              <button
                type="button"
                disabled={Boolean(refundingCode)}
                onClick={() => handleRefund(refundConfirm.ticket)}
                className="rounded-xl border border-red-300/40 bg-red-500/20 px-4 py-2 text-xs font-bold text-red-50 transition-colors hover:bg-red-500/35 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {refundingCode ? 'Geri qaytarılır…' : 'Bəli, geri qaytar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="closing-dialog-title"
          className="fixed inset-0 z-50 grid place-items-center bg-night-950/75 p-4 backdrop-blur-sm"
        >
          <div className="glass-strong w-full max-w-md rounded-xl border border-amber-300/35 p-6">
            <p id="closing-dialog-title" className="font-display text-lg font-bold text-amber-100">
              Bağlanma xəbərdarlığı
            </p>
            <p className="mt-2 text-sm leading-relaxed text-frost/80">
              {confirmState.message}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmState(null)}
                className="btn-ghost !py-2 text-xs"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmState.ticket
                  setConfirmState(null)
                  activate(target, true)
                }}
                className="btn-primary !py-2 text-xs"
              >
                Bəli, rezerv et
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
