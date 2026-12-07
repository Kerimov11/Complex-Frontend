import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SectionTitle from '../../components/SectionTitle'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { isSnowfallEnabled, setSnowfallEnabled } from '../../components/Snowfall'
import { api } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { formatDateAZ } from '../../utils/datetime'
import { isValidEmail, validatePhone } from '../../utils/validation'
import IdentityVerificationFields from '../../components/booking/IdentityVerificationFields'
import { useRealtimeEvents } from '../../utils/realtime'
import StatsTab from './account/StatsTab'
import NotificationsTab from './account/NotificationsTab'
import FeedbackTab from './account/FeedbackTab'
import ProfileTab from './account/ProfileTab'

function getInitials(firstName, lastName, username) {
  const f = (firstName || '').trim().charAt(0)
  const l = (lastName || '').trim().charAt(0)
  if (f || l) return `${f}${l}`.toUpperCase()
  return (username || 'H').trim().slice(0, 2).toUpperCase()
}

export default function AccountPage() {
  const { user, isStaff, isAdmin, isCoordinator, isCashier, isVolunteer, updateVerification, verifyIdentity, logout } = useAuth()

  const [activeTab, setActiveTab] = useState('profile') // 'profile' | 'notifications' | 'feedback'
  const [profile, setProfile] = useState(null)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (isStaff && (activeTab === 'feedback' || activeTab === 'stats')) {
      setActiveTab('profile')
    }
  }, [isStaff, activeTab])

  // Şəxsi məlumatlar forması
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')

  // Şifrə dəyişdirmə forması
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  // Şəxsiyyət vəsiqəsi təsdiqi
  const [docNumber, setDocNumber] = useState('')
  const [finCode, setFinCode] = useState('')
  const [identityPhotoData, setIdentityPhotoData] = useState('')
  const [docBusy, setDocBusy] = useState(false)
  const [docError, setDocError] = useState('')
  const [docSuccess, setDocSuccess] = useState('')

  // Qar animasiyası tənzimləməsi
  const [snowEnabled, setSnowEnabled] = useState(isSnowfallEnabled)
  const [copiedUsername, setCopiedUsername] = useState(false)

  // Bildirişlər sistemi
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    return localStorage.getItem('ha_notifications_enabled') !== 'false'
  })
  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ha_read_notifications') || '[]')
    } catch {
      return []
    }
  })

  // Geri dönüş (Feedback) forması
  const [feedbackCategory, setFeedbackCategory] = useState('Təklif')
  const [feedbackRating, setFeedbackRating] = useState(5)
  const [feedbackSubject, setFeedbackSubject] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackSuccess, setFeedbackSuccess] = useState('')
  const [feedbackError, setFeedbackError] = useState('')
  const [feedbackBusy, setFeedbackBusy] = useState(false)
  const [feedbackList, setFeedbackList] = useState([])

  const populateForm = useCallback((data) => {
    if (!data) return
    setFirstName(data.firstName || '')
    setLastName(data.lastName || '')
    setEmail(data.email || '')
    setPhoneNumber(data.phoneNumber || '')
    setDateOfBirth(data.dateOfBirth || '')
  }, [])

  const loadAccountData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setLoadError('')
    try {
      const [profileData, ticketList, dbFeedbacks] = await Promise.all([
        api.getCustomerProfile(),
        api.getMyTickets().catch(() => []),
        isStaff ? Promise.resolve([]) : api.getMyFeedbacks().catch(() => []),
      ])
      setProfile(profileData)
      if (!silent) {
        populateForm(profileData)
      }
      setTickets(Array.isArray(ticketList) ? ticketList : [])
      setFeedbackList(Array.isArray(dbFeedbacks) ? dbFeedbacks : [])
      if (profileData) {
        updateVerification(profileData)
      }
    } catch (err) {
      if (!silent) setLoadError(err?.message || 'Hesab məlumatları yüklənmədi.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [populateForm, updateVerification, isStaff])

  useRealtimeEvents(
    [
      'TICKET_REVIEWED',
      'RESERVATION_ACTIVATED',
      'SKATE_READY',
      'SKATE_HANDED_OUT',
      'TURNSTILE_CHECKIN',
      'SKATE_RETURNED',
      'TICKET_REFUNDED',
      'FEEDBACK_REPLIED',
    ],
    () => {
      loadAccountData(true)
    }
  )

  useEffect(() => {
    loadAccountData()
  }, [loadAccountData])

  useEffect(() => {
    const timer = setInterval(() => {
      loadAccountData(true)
    }, 10000)
    return () => clearInterval(timer)
  }, [loadAccountData])

  function handleSnowToggle() {
    const next = !snowEnabled
    setSnowEnabled(next)
    setSnowfallEnabled(next)
  }

  function handleNotificationsToggle() {
    const next = !notificationsEnabled
    setNotificationsEnabled(next)
    localStorage.setItem('ha_notifications_enabled', String(next))
  }

  function markNotificationAsRead(id) {
    if (readNotificationIds.includes(id)) return
    const updated = [...readNotificationIds, id]
    setReadNotificationIds(updated)
    localStorage.setItem('ha_read_notifications', JSON.stringify(updated))
  }

  function markAllNotificationsAsRead() {
    const allIds = generatedNotifications.map((n) => n.id)
    setReadNotificationIds(allIds)
    localStorage.setItem('ha_read_notifications', JSON.stringify(allIds))
  }

  async function handleCopyUsername() {
    const uname = profile?.username || user?.username || ''
    if (!uname || !navigator?.clipboard) return
    try {
      await navigator.clipboard.writeText(uname)
      setCopiedUsername(true)
      setTimeout(() => setCopiedUsername(false), 2000)
    } catch {
      // ignore
    }
  }

  async function handleProfileSubmit(e) {
    e.preventDefault()
    setProfileError('')
    setProfileSuccess('')

    const trimmedFirst = firstName.trim()
    const trimmedLast = lastName.trim()
    const trimmedEmail = email.trim()
    const trimmedPhone = phoneNumber.trim()

    if (!trimmedFirst || !trimmedLast) {
      setProfileError('Ad və soyadı daxil edin.')
      return
    }
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      setProfileError('E-poçt formatı düzgün deyil.')
      return
    }
    const phoneCheck = validatePhone(trimmedPhone)
    if (!phoneCheck.valid) {
      setProfileError(phoneCheck.message)
      return
    }

    setProfileBusy(true)
    try {
      const updated = await api.updateCustomerProfile({
        firstName: trimmedFirst,
        lastName: trimmedLast,
        email: trimmedEmail,
        phoneNumber: phoneCheck.normalized,
        dateOfBirth: dateOfBirth || null,
      })
      setProfile(updated)
      populateForm(updated)
      updateVerification(updated)
      setProfileSuccess('Məlumatlarınız uğurla yeniləndi.')
    } catch (err) {
      setProfileError(err?.message || 'Məlumatları yeniləmək alınmadı.')
    } finally {
      setProfileBusy(false)
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (!currentPassword) {
      setPasswordError('Cari şifrəni daxil edin.')
      return
    }
    if (!newPassword || newPassword.length < 6) {
      setPasswordError('Yeni şifrə ən azı 6 simvoldan ibarət olmalıdır.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Yeni şifrə ilə təkrarı eyni deyil.')
      return
    }
    if (currentPassword === newPassword) {
      setPasswordError('Yeni şifrə cari şifrədən fərqli olmalıdır.')
      return
    }

    setPasswordBusy(true)
    try {
      const res = await api.changeCustomerPassword({
        currentPassword,
        newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(res?.message || 'Şifrəniz uğurla dəyişdirildi.')
    } catch (err) {
      setPasswordError(err?.message || 'Şifrəni dəyişdirmək alınmadı.')
    } finally {
      setPasswordBusy(false)
    }
  }

  async function handleIdentitySubmit(e) {
    e.preventDefault()
    setDocError('')
    setDocSuccess('')
    const cleaned = docNumber.replace(/[^A-Za-z0-9]/g, '')
    if (cleaned.length < 5) {
      setDocError('Şəxsiyyət vəsiqəsinin seriya və nömrəsini düzgün daxil edin.')
      return
    }
    const cleanedFin = finCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    if (cleanedFin.length !== 7) {
      setDocError('FİN kodu 7 simvoldan ibarət olmalıdır.')
      return
    }
    if (!identityPhotoData) {
      setDocError('Şəxsiyyət vəsiqəsini sifətinizin yanına tutaraq foto çəkib yükləyin.')
      return
    }

    setDocBusy(true)
    try {
      const vData = await verifyIdentity({
        identityDocumentNumber: cleaned,
        finCode: cleanedFin,
        identityPhotoData,
        confirmed: true,
      })
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              identityConfirmed: vData.identityConfirmed,
              identityDocumentLast4: vData.identityDocumentLast4,
              identityConfirmedAt: vData.identityConfirmedAt,
            }
          : prev
      )
      setDocNumber('')
      setFinCode('')
      setIdentityPhotoData('')
      setDocSuccess('Məlumatlarınız göndərildi və kassir tərəfindən ən qısa müddətdə təsdiqlənəcək.')
    } catch (err) {
      setDocError(err?.message || 'Təsdiq alınmadı.')
    } finally {
      setDocBusy(false)
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault()
    setFeedbackError('')
    setFeedbackSuccess('')

    const trimmed = feedbackText.trim()
    if (!trimmed || trimmed.length < 5) {
      setFeedbackError('Zəhmət olmasa rəy və ya təklifinizi ən azı 5 simvol ilə qeyd edin.')
      return
    }

    setFeedbackBusy(true)
    try {
      const created = await api.createFeedback({
        category: feedbackCategory,
        rating: feedbackRating,
        subject: feedbackSubject.trim() || feedbackCategory,
        message: trimmed,
      })
      setFeedbackList((prev) => [created, ...prev])

      setFeedbackText('')
      setFeedbackSubject('')
      setFeedbackRating(5)
      setFeedbackSuccess('Geri dönüşünüz üçün təşəkkür edirik! Rəyiniz bazaya qeyd olundu.')
      setTimeout(() => setFeedbackSuccess(''), 6000)
    } catch (err) {
      setFeedbackError(err?.message || 'Geri dönüş göndərilə bilmədi. Zəhmət olmasa yenidən cəhd edin.')
    } finally {
      setFeedbackBusy(false)
    }
  }

  // Dinamik bildirişlərin generasiyası
  const generatedNotifications = useMemo(() => {
    const list = []
    if (!Array.isArray(tickets)) return list

    tickets.forEach((ticket) => {
      const code = ticket.ticketCode || ticket.id || 'Bilet'
      const time = ticket.purchaseDate || new Date().toISOString()

      // 1. Kassir tərəfindən bilet təsdiqi
      if (ticket.identityReviewStatus === 'APPROVED') {
        list.push({
          id: `approved-${code}`,
          type: 'success',
          icon: '✅',
          title: 'Bilet təsdiqləndi',
          message: `${code} kodlu biletiniz kassir tərəfindən təsdiqləndi. İndi konki rezervasiyasını aktivləşdirə bilərsiniz.`,
          date: ticket.purchaseDate,
          badge: 'Təsdiq',
        })
      } else if (ticket.identityReviewStatus === 'REJECTED') {
        list.push({
          id: `rejected-${code}`,
          type: 'error',
          icon: '❌',
          title: 'Bilet təsdiqi rədd edildi',
          message: `${code} kodlu biletin təsdiqi kassir tərəfindən rədd edildi: ${ticket.identityRejectionReason || 'Sənəd qaydalara uyğun deyil'}.`,
          date: ticket.purchaseDate,
          badge: 'Rədd edildi',
        })
      }

      // 2. Könüllü tərəfindən "Konki hazırdır" / rezervasiya aktivləşdirilməsi
      if (ticket.reservationActive) {
        list.push({
          id: `active-timer-${code}`,
          type: 'info',
          icon: '⛸️',
          title: 'Konki hazırdır və ayrıldı',
          message: `${code} nömrəli biletiniz üçün konki ayrıldı və hazırlanır. Zəhmət olmasa təhvil məntəqəsinə yaxınlaşın.`,
          date: ticket.timerExpiresAt || time,
          badge: 'Hazırlanır',
        })
      }

      // 3. Konki təhvil alındıqda
      if (ticket.skateHandedOut) {
        list.push({
          id: `handed-${code}`,
          type: 'success',
          icon: '⛸️',
          title: 'Konki təhvil alındı',
          message: `${code} kodlu bilet üzrə konki təhvil verildi. Arenada xoş istirahətlər və təhlükəsiz sürüşlər!`,
          date: time,
          badge: 'Təhvil alındı',
        })
      }

      // 4. Arenaya turniket girişi
      if (ticket.checkedInAt || ticket.iceEntryTime) {
        list.push({
          id: `entry-${code}`,
          type: 'ice',
          icon: '🚪',
          title: 'Buza giriş qeydə alındı',
          message: `${code} biletiniz ilə buza giriş qeydə alındı. ${ticket.durationMinutes || 60} dəqiqəlik seansınız başladı.`,
          date: ticket.checkedInAt || time,
          badge: 'Giriş edildi',
        })
      }

      // 5. Konki anbara təhvil verildikdə
      if (ticket.skateReturned || ticket.skateReturnedAt) {
        list.push({
          id: `returned-${code}`,
          type: 'success',
          icon: '✅',
          title: 'Konki anbara təhvil verildi',
          message: `${code} kodlu bilet üzrə konki(lər) təhvil verildi və avtomatik anbar stokuna qaytarıldı.`,
          date: ticket.skateReturnedAt || time,
          badge: 'Təhvil verildi',
        })
      }

      // 6. İlkin bilet rezervasiyası / alışı
      if (ticket.status === 'ACTIVE') {
        list.push({
          id: `order-${code}`,
          type: 'info',
          icon: '🎫',
          title: 'Rezervasiya tamamlandı',
          message: `${code} nömrəli biletiniz uğurla rəsmiləşdirildi (${ticket.sessionDate ? formatDateAZ(ticket.sessionDate) : 'Sərbəst vaxt'}).`,
          date: ticket.purchaseDate || time,
          badge: 'Bilet alışı',
        })
      }
    })

    if (Array.isArray(feedbackList)) {
      feedbackList.forEach((fb) => {
        if (fb.adminReply) {
          list.push({
            id: `fb-reply-${fb.id}-${fb.repliedAt || ''}`,
            type: 'success',
            icon: '💬',
            title: 'Geri dönüşünüzə cavab gəldi',
            message: `«${fb.subject}» müraciətinizə admin cavabı: ${fb.adminReply}`,
            date: fb.repliedAt || fb.createdAt,
            badge: 'Admin cavabı',
          })
        }
      })
    }

    // Ən yeni bildirişlər yuxarıda
    return list.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
  }, [tickets, feedbackList])

  // Müştərinin Sürüş Statistikası (yalnız statistika, xal/bonus sistemi yoxdur)
  const skatingStats = useMemo(() => {
    const skated = tickets.filter(
      (t) => Boolean(t.checkedInAt) || (t.status || t.ticketStatus) === 'USED'
    )
    const totalSessions = skated.length
    const totalMinutes = skated.reduce(
      (sum, t) => sum + (Number(t.durationMinutes) || 60),
      0
    )
    const totalHours = Math.floor(totalMinutes / 60)
    const remMinutes = totalMinutes % 60
    const totalParticipants = skated.reduce(
      (sum, t) => sum + (Number(t.participantCount) || 1),
      0
    )

    const sizeFreq = {}
    tickets.forEach((t) => {
      ;(t.skateSizes || []).forEach((sz) => {
        if (sz) sizeFreq[sz] = (sizeFreq[sz] || 0) + 1
      })
    })
    const favoriteSize =
      Object.entries(sizeFreq).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'

    const monthMap = {}
    const monthNames = [
      'Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn',
      'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek',
    ]
    skated.forEach((t) => {
      const raw = t.checkedInAt || t.sessionDate || t.purchaseDate
      if (!raw) return
      const d = new Date(raw)
      if (Number.isNaN(d.getTime())) return
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`
      if (!monthMap[key]) monthMap[key] = { key, label, count: 0, minutes: 0 }
      monthMap[key].count += 1
      monthMap[key].minutes += Number(t.durationMinutes) || 60
    })
    const monthly = Object.values(monthMap)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-6)

    const recent = [...skated]
      .sort(
        (a, b) =>
          new Date(b.checkedInAt || b.purchaseDate || 0) -
          new Date(a.checkedInAt || a.purchaseDate || 0)
      )
      .slice(0, 8)

    return {
      totalSessions,
      totalMinutes,
      durationText:
        totalHours > 0
          ? `${totalHours} saat${remMinutes > 0 ? ` ${remMinutes} dəq` : ''}`
          : `${totalMinutes} dəq`,
      totalParticipants,
      favoriteSize,
      monthly,
      maxMonthCount: Math.max(1, ...monthly.map((m) => m.count)),
      recent,
    }
  }, [tickets])

  const unreadCount = useMemo(() => {
    return generatedNotifications.filter((n) => !readNotificationIds.includes(n.id)).length
  }, [generatedNotifications, readNotificationIds])

  const activeTicketCount = tickets.filter(
    (t) => (t.status || t.ticketStatus) === 'ACTIVE'
  ).length
  const usedTicketCount = tickets.filter(
    (t) => (t.status || t.ticketStatus) === 'USED'
  ).length
  const totalTicketCount = tickets.length

  const displayUsername = profile?.username || user?.username || '—'
  const displayFullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') ||
    displayUsername
  const displayEmail = profile?.email || '—'
  const displayDob = profile?.dateOfBirth
    ? formatDateAZ(profile.dateOfBirth)
    : 'Qeyd edilməyib'
  const displayAge =
    profile?.age !== null && profile?.age !== undefined
      ? `${profile.age} yaş`
      : null

  return (
    <div className="pb-24 pt-24 sm:pt-28">
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle
            eyebrow="Şəxsi kabinet"
            title="Hesabım"
            subtitle={
              isStaff
                ? 'İstifadəçi məlumatlarınızı və bildirişlərinizi buradan idarə edin.'
                : 'İstifadəçi məlumatlarınızı, bildirişlərinizi və arena rəylərinizi (geri dönüş) buradan idarə edin.'
            }
            align="left"
          />
          <div className="flex flex-wrap items-center gap-2">
            {isStaff ? (
              <Link to="/admin" className="btn-primary !px-5 !py-2.5 text-xs">
                ← İdarəetmə panelinə qayıt
              </Link>
            ) : (
              <>
                <Link to="/biletlerim" className="btn-ghost !px-4 !py-2.5 text-xs">
                  Biletlərim ({totalTicketCount})
                </Link>
                <Link to="/bilet" className="btn-primary !px-5 !py-2.5 text-xs">
                  Yeni bilet al
                </Link>
              </>
            )}
          </div>
        </div>

        {loadError && (
          <div className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="glass mt-8 rounded-2xl p-10 text-center text-sm text-frost/70">
            Hesab məlumatları yüklənir...
          </div>
        ) : (
          <>
            {/* Yuxarı Xülasə Kartı */}
            <div className="glass-strong mt-6 rounded-2xl border border-white/10 p-4 sm:mt-8 sm:p-7">
              <div className="flex flex-col justify-between gap-5 sm:gap-6 lg:flex-row lg:items-center">
                <div className="flex min-w-0 items-start gap-3.5 sm:items-center sm:gap-5">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-ice-300/30 bg-gradient-to-br from-ice-400/25 to-ice-600/20 font-display text-xl font-bold text-ice-100 shadow-inner sm:h-16 sm:w-16 sm:text-2xl">
                    {getInitials(
                      profile?.firstName,
                      profile?.lastName,
                      displayUsername
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <h2 className="truncate font-display text-lg font-bold text-white sm:text-2xl">
                        {displayFullName}
                      </h2>
                      <span className="rounded-full border border-ice-300/30 bg-ice-400/10 px-2.5 py-0.5 text-[11px] font-bold text-ice-200">
                        {isAdmin
                          ? 'Administrator'
                          : isCoordinator
                            ? 'Koordinator'
                            : isCashier
                              ? 'Kassir'
                              : isVolunteer
                                ? 'Könüllü'
                                : 'Müştəri hesabı'}
                      </span>
                      {!isStaff && profile?.ageVerified && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            profile.isAdult
                              ? 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200'
                              : 'border-sky-300/30 bg-sky-400/10 text-sky-200'
                          }`}
                        >
                          {profile.isAdult ? '18+ Yaş təsdiqlənib' : 'Yetkinlik yaşına çatmayıb'}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-frost/70">
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="text-frost/40">İstifadəçi adı:</span>
                        <code className="truncate font-mono font-semibold text-white">
                          @{displayUsername}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyUsername}
                          className="rounded px-1.5 py-0.5 text-[10px] text-ice-300 hover:bg-white/10"
                        >
                          {copiedUsername ? 'Kopyalandı' : 'Kopyala'}
                        </button>
                      </span>
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="text-frost/40">E-poçt:</span>
                        <span className="break-all font-medium text-white">{displayEmail}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {!isStaff && (
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-center sm:gap-4 sm:p-4">
                    <div className="min-w-0">
                      <div className="font-display text-xl font-bold text-emerald-300 sm:text-2xl">
                        {activeTicketCount}
                      </div>
                      <div className="break-words text-[10px] font-semibold text-frost/60 sm:text-[11px]">
                        Aktiv bilet
                      </div>
                    </div>
                    <div className="min-w-0 border-x border-white/10 px-1.5 sm:px-4">
                      <div className="font-display text-xl font-bold text-ice-200 sm:text-2xl">
                        {usedTicketCount}
                      </div>
                      <div className="break-words text-[10px] font-semibold text-frost/60 sm:text-[11px]">
                        İstifadə olunan
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-xl font-bold text-white sm:text-2xl">
                        {totalTicketCount}
                      </div>
                      <div className="break-words text-[10px] font-semibold text-frost/60 sm:text-[11px]">
                        Cəmi bilet
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bölmə Naviqasiyası (Tab-lar) */}
            <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all sm:px-4 ${
                  activeTab === 'profile'
                    ? 'bg-ice-400 text-night-950 shadow-md shadow-ice-400/20'
                    : 'text-frost/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                👤 Şəxsi məlumatlar və Təhlükəsizlik
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all sm:px-4 ${
                  activeTab === 'notifications'
                    ? 'bg-ice-400 text-night-950 shadow-md shadow-ice-400/20'
                    : 'text-frost/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                🔔 Bildirişlər
                {notificationsEnabled && unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-black text-white shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>

              {!isStaff && (
                <button
                  type="button"
                  onClick={() => setActiveTab('stats')}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                    activeTab === 'stats'
                      ? 'bg-ice-400 text-night-950 shadow-md shadow-ice-400/20'
                      : 'text-frost/70 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  📊 Sürüş statistikam
                </button>
              )}

              {!isStaff && (
                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                    activeTab === 'feedback'
                      ? 'bg-ice-400 text-night-950 shadow-md shadow-ice-400/20'
                      : 'text-frost/70 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  💬 Geri dönüş (Feedback)
                </button>
              )}
            </div>

            {/* TAB: SÜRÜŞ STATİSTİKAM (Yalnız müştəri hesablarında) */}
            {!isStaff && activeTab === 'stats' && (
              <StatsTab
                skatingStats={skatingStats}
              />
            )}

            {/* TAB 1: BİLDİRİŞLƏR BÖLMƏSİ */}
            {activeTab === 'notifications' && (
              <NotificationsTab
                generatedNotifications={generatedNotifications}
                handleNotificationsToggle={handleNotificationsToggle}
                markAllNotificationsAsRead={markAllNotificationsAsRead}
                markNotificationAsRead={markNotificationAsRead}
                notificationsEnabled={notificationsEnabled}
                readNotificationIds={readNotificationIds}
              />
            )}

            {/* TAB 2: GERİ DÖNÜŞ (FEEDBACK) BÖLMƏSİ (Yalnız müştəri hesablarında) */}
            {!isStaff && activeTab === 'feedback' && (
              <FeedbackTab
                feedbackBusy={feedbackBusy}
                feedbackCategory={feedbackCategory}
                feedbackError={feedbackError}
                feedbackList={feedbackList}
                feedbackRating={feedbackRating}
                feedbackSubject={feedbackSubject}
                feedbackSuccess={feedbackSuccess}
                feedbackText={feedbackText}
                handleFeedbackSubmit={handleFeedbackSubmit}
                setFeedbackCategory={setFeedbackCategory}
                setFeedbackRating={setFeedbackRating}
                setFeedbackSubject={setFeedbackSubject}
                setFeedbackText={setFeedbackText}
              />
            )}

            {/* TAB 3: HESAB VƏ ŞƏXSİ MƏLUMATLAR BÖLMƏSİ */}
            {activeTab === 'profile' && (
              <ProfileTab
                confirmPassword={confirmPassword}
                currentPassword={currentPassword}
                dateOfBirth={dateOfBirth}
                displayAge={displayAge}
                displayDob={displayDob}
                docBusy={docBusy}
                docError={docError}
                docNumber={docNumber}
                docSuccess={docSuccess}
                email={email}
                finCode={finCode}
                firstName={firstName}
                handleIdentitySubmit={handleIdentitySubmit}
                handlePasswordSubmit={handlePasswordSubmit}
                handleProfileSubmit={handleProfileSubmit}
                handleSnowToggle={handleSnowToggle}
                identityPhotoData={identityPhotoData}
                isStaff={isStaff}
                lastName={lastName}
                logout={logout}
                newPassword={newPassword}
                passwordBusy={passwordBusy}
                passwordError={passwordError}
                passwordSuccess={passwordSuccess}
                phoneNumber={phoneNumber}
                profile={profile}
                profileBusy={profileBusy}
                profileError={profileError}
                profileSuccess={profileSuccess}
                setConfirmPassword={setConfirmPassword}
                setCurrentPassword={setCurrentPassword}
                setDateOfBirth={setDateOfBirth}
                setDocNumber={setDocNumber}
                setEmail={setEmail}
                setFinCode={setFinCode}
                setFirstName={setFirstName}
                setIdentityPhotoData={setIdentityPhotoData}
                setLastName={setLastName}
                setNewPassword={setNewPassword}
                setPhoneNumber={setPhoneNumber}
                setShowPasswords={setShowPasswords}
                setSnowEnabled={setSnowEnabled}
                showPasswords={showPasswords}
                snowEnabled={snowEnabled}
                user={user}
              />
            )}
          </>
        )}
      </section>
    </div>
  )
}
