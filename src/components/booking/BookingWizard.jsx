import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import TicketCard from './TicketCard'
import IdentityVerificationFields, {
  compressImageFile,
} from './IdentityVerificationFields'
import { useAuth } from '../../auth/AuthContext'
import { api } from '../../api/client'
import { calculatePrice, priceFromQuote } from '../../utils/pricing'
import { createTicketId, createReference, ticketValidUntil } from '../../utils/ticket'
import {
  saveVoucher,
  loadLastVoucher,
  clearLastVoucher,
  clearVoucher,
} from '../../utils/voucher'
import PaymentModal from './PaymentModal'
import {
  addDaysISO,
  dayNameAZ,
  formatDateAZ,
  formatDurationAZ,
  toISODate,
} from '../../utils/datetime'
import { RULES } from '../../data/config'
import {
  daySalesClosed,
  closingTimeLabel,
  effectiveSessionStart,
  iceEntryWarning,
  resolveActiveSession,
  salesCutoffLabel,
  sessionEndTime,
} from '../../utils/schedule'

const BENEFITS = [
  {
    key: 'student',
    title: 'Tələbə',
    desc: 'Həftəiçi 1 saatlıq biletə 20%',
  },
  {
    key: 'family',
    title: 'Ailə',
    desc: '2+ nəfər olduqda 1 nəfər pulsuz',
  },
  {
    key: 'push30',
    title: 'PUSH30',
    desc: 'Premium paket — 1 saatlıq 1 pulsuz giriş',
  },
  {
    key: 'qazi',
    title: 'Qazi',
    desc: 'İlk giriş pulsuz, 2-ci giriş 50%',
  },
  {
    key: 'shaheed',
    title: 'Şəhid ailəsi',
    desc: 'Təsdiqlənmiş ailə üçün pulsuz giriş',
  },
]

function durationMinutesOf(duration) {
  return duration === 'half' ? 30 : 60
}

function Step({ num, title }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-ice-400 text-xs font-bold text-night-950">
        {num}
      </span>
      <span className="text-sm font-semibold text-white">{title}</span>
    </div>
  )
}

function backendTime(value) {
  return value ? String(value).slice(0, 5) : ''
}

export default function BookingWizard({ onTicketChange }) {
  const {
    user,
    isAuthenticated,
    isCustomer,
    openAuth,
    verifyAge,
    verifyIdentity,
  } = useAuth()

  const [step, setStep] = useState(1)
  const [error, setError] = useState('')

  const [date, setDate] = useState(addDaysISO(0))
  const [duration, setDuration] = useState('hour')
  const [qty, setQty] = useState(1)
  const [people, setPeople] = useState([{ name: '', age: '', skateSize: '' }])

  const [benefits, setBenefits] = useState({
    student: false,
    family: false,
    push30: false,
    qazi: false,
    shaheed: false,
  })
  const [qaziVisits, setQaziVisits] = useState('0')
  const [qaziFullName, setQaziFullName] = useState('')
  const [qaziDocumentPhotoData, setQaziDocumentPhotoData] = useState('')
  const [shaheedVerified, setShaheedVerified] = useState(false)
  const [shaheedCount, setShaheedCount] = useState(1)
  const [shaheedDocumentPhotoData, setShaheedDocumentPhotoData] = useState('')
  const [studentCount, setStudentCount] = useState(1)
  const [participantPhotos, setParticipantPhotos] = useState({})
  const [familyIdsPhotoData, setFamilyIdsPhotoData] = useState('')
  const [push30ScreenshotData, setPush30ScreenshotData] = useState('')
  const [push30Phone, setPush30Phone] = useState('')
  const [agree, setAgree] = useState(false)
  const [agreeTerms, setAgreeTerms] = useState(false)

  const [bookingDob, setBookingDob] = useState('')
  const [identityDocumentNumber, setIdentityDocumentNumber] = useState('')
  const [finCode, setFinCode] = useState('')
  const [identityPhotoData, setIdentityPhotoData] = useState('')
  const [identityConfirmedCheck, setIdentityConfirmedCheck] = useState(false)

  const [ticket, setTicket] = useState(() => loadLastVoucher())
  const [notice, setNotice] = useState('')
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [pendingOrder, setPendingOrder] = useState(null)
  const [paymentError, setPaymentError] = useState('')

  // Backend-dən gələn real seanslar, konki stoku və rezervasiya vəziyyəti
  const [sessions, setSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState('')
  const [sessionsReload, setSessionsReload] = useState(0)
  const [skates, setSkates] = useState([])
  const [skatesLoading, setSkatesLoading] = useState(true)
  const [skatesError, setSkatesError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [availability, setAvailability] = useState(null)
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')
  const [quote, setQuote] = useState(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState('')
  // Promo kod: promoInput yazılan mətndir, promoCode isə server təsdiqləyib qiymətə tətbiq etdiyi koddur.
  const [promoInput, setPromoInput] = useState('')
  const [promoCode, setPromoCode] = useState('')
  const [promoError, setPromoError] = useState('')
  const [promoChecking, setPromoChecking] = useState(false)
  const sessionIdRef = useRef(null)

  useEffect(() => {
    onTicketChange?.(Boolean(ticket))
  }, [ticket, onTicketChange])

  // Cari tarix/saat üçün canlı saat: satış bağlanma qaydasını izləyir
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20000)
    return () => clearInterval(timer)
  }, [])

  const loadSkates = useCallback(async () => {
    setSkatesLoading(true)
    setSkatesError('')
    try {
      const list = sessionIdRef.current
        ? await api.getSkatesBySession(sessionIdRef.current)
        : await api.getSkates()
      setSkates(Array.isArray(list) ? list : [])
    } catch (err) {
      setSkates([])
      setSkatesError(err?.message || 'Konki məlumatları yüklənmədi.')
    } finally {
      setSkatesLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    setSessionsLoading(true)
    setSessionsError('')

    api
      .getSessionsByDate(date)
      .then((list) => {
        if (!active) return
        const sorted = (Array.isArray(list) ? list : [])
          .slice()
          .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)))
        setSessions(sorted)
        setSessionsLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setSessions([])
        setSessionsError(err?.message || 'Seanslar yüklənmədi.')
        setSessionsLoading(false)
      })

    return () => {
      active = false
    }
  }, [date, sessionsReload])

  const todayISO = toISODate(new Date(now))
  const todayClosed = daySalesClosed(todayISO, new Date(now))
  const dateClosed = daySalesClosed(date, new Date(now))
  const entryWarning = iceEntryWarning(new Date(now))

  const skatesSorted = useMemo(
    () =>
      [...skates].sort(
        (a, b) =>
          Number(a.sortKey ?? parseInt(a.size, 10)) -
          Number(b.sortKey ?? parseInt(b.size, 10))
      ),
    [skates]
  )
  const skatesReady = !skatesLoading && !skatesError && skatesSorted.length > 0

  // Müştəri başlama vaxtı seçmir. Tarix üçün aktiv sessiya avtomatik tapılır
  // və faktiki başlama vaxtı backend qaydalarına uyğun təyin edilir.
  const durationMinutes = durationMinutesOf(duration)
  const backendSession = useMemo(
    () => resolveActiveSession(sessions, date, durationMinutes, new Date(now)),
    [sessions, date, durationMinutes, now]
  )
  const time = useMemo(
    () => effectiveSessionStart(backendSession, date, new Date(now)),
    [backendSession, date, now]
  )
  const hasOpenSlot = Boolean(backendSession)

  const backendReady =
    !sessionsLoading && !sessionsError && Boolean(backendSession)

  const effectiveStudentCount = benefits.student
    ? Math.max(1, Math.min(people.length, Number(studentCount) || 1))
    : 0
  const effectiveShaheedCount = benefits.shaheed
    ? Math.max(1, Math.min(people.length, Number(shaheedCount) || 1))
    : 0

  // Sosial güzəşt hüquqları. Qrup və 5+1 burada yoxdur — onlar saydan
  // asılı olaraq avtomatik hesablanır.
  const eligibility = useMemo(
    () => ({
      student: benefits.student,
      studentCount: effectiveStudentCount,
      family: benefits.family,
      push30: benefits.push30,
      qazi: benefits.qazi,
      qaziVisits: benefits.qazi ? Number(qaziVisits) : null,
      shaheed: benefits.shaheed,
      shaheedCount: effectiveShaheedCount,
      shaheedVerified: benefits.shaheed && (Boolean(shaheedDocumentPhotoData) || shaheedVerified),
    }),
    [benefits, effectiveStudentCount, effectiveShaheedCount, qaziVisits, shaheedDocumentPhotoData, shaheedVerified]
  )

  const merits = useMemo(
    () => ({
      ...eligibility,
      sunday: true,
      campaign5Plus1: true,
    }),
    [eligibility]
  )

  const localPrice = useMemo(
    () =>
      calculatePrice({
        date,
        time,
        duration,
        qty,
        merits,
      }),
    [date, time, duration, qty, merits]
  )

  const price = useMemo(
    () => priceFromQuote(quote, duration) || localPrice,
    [quote, duration, localPrice]
  )

  // Müştəri istədiyi vaxt sərbəst bilet ala bilər.
  useEffect(() => {
    setAvailability(null)
    setAvailabilityLoading(false)
    setAvailabilityError('')
  }, [backendSession?.id, time, durationMinutes])

  // Backend qiymət mühərriki. O, qrup/5+1 endirimlərini avtomatik seçir.
  useEffect(() => {
    let active = true
    if (!backendSession?.id || !date || !time) {
      setQuote(null)
      setQuoteLoading(false)
      setQuoteError('')
      return undefined
    }

    setQuote(null)
    setQuoteLoading(true)
    setQuoteError('')

    const timer = setTimeout(() => {
      api
        .calculateDiscount({
          sessionId: backendSession.id,
          date,
          startTime: time,
          durationMinutes,
          quantity: qty,
          ...eligibility,
          ...(promoCode ? { promoCode } : {}),
        })
        .then((data) => {
          if (!active) return
          setQuote(data)
          setQuoteLoading(false)
        })
        .catch((err) => {
          if (!active) return
          if (promoCode) {
            // Tətbiq olunmuş promo kod artıq etibarsızdır (limit/müddət/hesab): onsuz yenidən hesablanır.
            setPromoCode('')
            setPromoError(err?.message || 'Promo kod tətbiq olunmadı.')
            return
          }
          setQuote(null)
          setQuoteError(err?.message || 'Qiymət alınmadı.')
          setQuoteLoading(false)
        })
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [backendSession?.id, date, time, durationMinutes, qty, eligibility, promoCode])

  // Hesabdan çıxıldıqda promo kod saxlanmır (o yalnız daxil olmuş istifadəçi üçündür).
  useEffect(() => {
    if (!isAuthenticated) {
      setPromoCode('')
      setPromoInput('')
      setPromoError('')
    }
  }, [isAuthenticated])

  async function applyPromo() {
    const code = promoInput.trim()
    if (!code || promoChecking) return
    if (!isAuthenticated) {
      openAuth('login')
      return
    }
    if (!backendSession?.id) {
      setPromoError('Əvvəlcə seans seçilməlidir.')
      return
    }
    setPromoChecking(true)
    setPromoError('')
    try {
      const data = await api.calculateDiscount({
        sessionId: backendSession.id,
        date,
        startTime: time,
        durationMinutes,
        quantity: qty,
        ...eligibility,
        promoCode: code,
      })
      if (data?.promoApplied) {
        setPromoCode(data.promoCode || code.toUpperCase())
        setPromoInput('')
      } else {
        setPromoError(
          'Bu promo kod hazırkı sifarişə tətbiq olunmadı: digər endirim daha sərfəlidir.'
        )
      }
    } catch (err) {
      setPromoError(err?.message || 'Promo kod yoxlanıla bilmədi.')
    } finally {
      setPromoChecking(false)
    }
  }

  function removePromo() {
    setPromoCode('')
    setPromoError('')
  }

  // Hər seans üçün ayrıca konki stoku.
  useEffect(() => {
    sessionIdRef.current = backendSession?.id || null
    loadSkates()
  }, [backendSession?.id, loadSkates])

  const canContinue =
    hasOpenSlot &&
    backendReady
  const continueBlockReason = !hasOpenSlot
    ? 'Bu tarix üçün aktiv sessiya tapılmadı.'
    : sessionsLoading
      ? 'Seanslar yüklənir…'
      : sessionsError
        ? `${sessionsError}`
        : sessions.length === 0
          ? 'Bu tarix üçün seans yoxdur - başqa gün seçin.'
          : !backendSession
            ? 'Aktiv sessiya tapılmadı.'
            : ''

  // Biletin etibarlılıq müddəti bitdikdə ekrandan/sistemdən avtomatik silinməsi
  useEffect(() => {
    if (!ticket) return undefined
    const check = () => {
      const validUntil = ticketValidUntil(ticket)
      if (validUntil !== null && Date.now() >= validUntil) {
        // Bilet backend-də saxlanılır və "Biletlərim" tarixçəsində qalır.
        if (ticket.id) {
          try {
            localStorage.removeItem(`ha_reservation_${ticket.id}`)
          } catch {
            // ignore
          }
        }
        clearVoucher(ticket.id)
        setTicket(null)
        setStep(1)
        setNotice(
          'Biletinizin etibarlılıq müddəti bitdi və sistemdən silindi. Yeni bilet ala bilərsiniz.'
        )
      }
    }
    check()
    const timer = setInterval(check, 15000)
    return () => clearInterval(timer)
  }, [ticket, loadSkates])

  // Başqa hesaba aid bilet bu brauzerdə göstərilməsin.
  useEffect(() => {
    if (!ticket || !user?.userId || !ticket.userId) return
    if (String(ticket.userId) === String(user.userId)) return

    if (ticket.id) {
      try {
        localStorage.removeItem(`ha_reservation_${ticket.id}`)
      } catch {
        // ignore
      }
    }
    clearVoucher(ticket.id)
    setTicket(null)
    setStep(1)
    setNotice(
      'Bu bilet başqa hesaba aid olduğu üçün göstərilmir. Yeni bilet ala bilərsiniz.'
    )
  }, [ticket, user?.userId])

  useEffect(() => {
    setPeople((prev) => {
      const next = prev.slice(0, qty)
      while (next.length < qty) {
        next.push({ name: '', age: '', skateSize: '' })
      }
      return next
    })
  }, [qty])

  // Backend stoku dəyişdikdə artıq mövcud olmayan ölçü seçimini sıfırla.
  useEffect(() => {
    if (skatesSorted.length === 0) return
    setPeople((prev) =>
      prev.map((person) => {
        if (!person.skateSize) return person
        const exists = skatesSorted.some(
          (skate) => String(skate.size) === String(person.skateSize)
        )
        return exists ? person : { ...person, skateSize: '' }
      })
    )
  }, [skatesSorted])

  const setPerson = (i, patch) =>
    setPeople((prev) => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)))

  const toggleBenefit = (key) =>
    setBenefits((prev) => {
      const nextVal = !prev[key]
      return {
        student: false,
        family: false,
        push30: false,
        qazi: false,
        shaheed: false,
        [key]: nextVal,
      }
    })

  const ageValid =
    people.length > 0 &&
    people.every((p) => {
      const n = Number(p.age)
      return Number.isFinite(n) && n >= 4 && n <= 100
    })
  const sizesValid = people.every((p) => String(p.skateSize).trim() !== '')

  const discountHint = useMemo(() => {
    if (benefits.shaheed && !shaheedVerified)
      return 'Şəhid ailəsi güzəşti üçün vəsiqənin təsdiqini qeyd edin.'
    if (benefits.qazi && Number(qaziVisits) >= 2)
      return 'Qazi güzəşti yalnız ilk iki girişə aiddir.'
    if (benefits.student && duration === 'half')
      return 'Tələbə endirimi yalnız 1 saatlıq biletlərə tətbiq olunur.'
    if (benefits.student && price.dayType !== 'weekday')
      return 'Tələbə endirimi yalnız həftəiçi keçərlidir.'
    if (benefits.family && qty < 2)
      return 'Ailə endirimi üçün ən az 2 nəfər lazımdır.'
    if (benefits.push30 && duration === 'half')
      return 'PUSH30 yalnız 1 saatlıq biletlərə tətbiq olunur.'
    return ''
  }, [benefits, shaheedVerified, qaziVisits, qty, duration, price.dayType])

  function buildOrder({ ageVerifiedOverride, isAdultOverride } = {}) {
    if (daySalesClosed(date)) {
      setError(
        `${formatDateAZ(date)} tarixi üçün bilet satışı bağlanıb. Zəhmət olmasa başqa gün seçin.`
      )
      return null
    }
    if (!backendSession || !time) {
      setError(
        'Bu tarix üçün aktiv sessiya avtomatik tapılmadı. Zəhmət olmasa başqa gün və ya müddət seçin.'
      )
      return null
    }
    if (!agree) {
      setError('Zəhmət olmasa yaş məhdudiyyəti barədə xəbərdarlığı təsdiq edin.')
      return null
    }
    if (!agreeTerms) {
      setError(
        'Zəhmət olmasa istifadə şərtləri, qaydalar və müştəri öhdəlikləri ilə tanış olduğunuzu təsdiq edin.'
      )
      return null
    }
    if (!ageValid) {
      setError('4 yaşından kiçik uşaqların buza girişi qadağandır.')
      return null
    }
    if (!sizesValid) {
      setError('Hər iştirakçı üçün konki ölçüsünü (razmer) qeyd edin.')
      return null
    }
    if (!isAuthenticated || !user?.userId) {
      setError('Bilet almaq və konki rezerv etmək üçün əvvəlcə hesabınıza daxil olun.')
      openAuth('login')
      return null
    }
    if (isCustomer) {
      const effectiveAgeVerified = ageVerifiedOverride ?? user?.ageVerified
      const effectiveIsAdult = isAdultOverride ?? user?.isAdult
      if (!effectiveAgeVerified) {
        setError('Bilet almaq üçün əvvəlcə yaşınızı təsdiqləyin.')
        return null
      }
      if (effectiveIsAdult === false) {
        setError('18 yaşdan kiçik şəxslər bilet ala bilməz.')
        return null
      }
    }
    if (sessionsLoading) {
      setError('Seanslar hələ yüklənməyib. Bir neçə saniyə sonra yenidən cəhd edin.')
      return null
    }
    if (sessionsError) {
      setError(`${sessionsError}`)
      return null
    }
    if (!backendSession) {
      setError('Seçilmiş tarix və müddət üçün aktiv sessiya tapılmadı. Başqa gün və ya müddət seçin.')
      return null
    }
    if (!skatesReady) {
      setError('Konki stoku yüklənməyib. Zəhmət olmasa bir az sonra yenidən cəhd edin.')
      return null
    }

    const skatesBySize = new Map(
      skatesSorted.map((skate) => [String(skate.size), skate])
    )
    const needBySize = new Map()

    for (const person of people) {
      const size = String(person.skateSize).trim()
      const skate = skatesBySize.get(size)
      if (!skate) {
        setError(`Konki razmeri ${size} stokda yoxdur.`)
        return null
      }
      needBySize.set(size, (needBySize.get(size) || 0) + 1)
    }

    for (const [size, count] of needBySize.entries()) {
      const skate = skatesBySize.get(size)
      if (Number(skate.availableQuantity) < count) {
        setError(
          `${size} ölçüdə kifayət qədər konki yoxdur (mövcud: ${skate.availableQuantity}, tələb: ${count}).`
        )
        return null
      }
    }

    const endTime = sessionEndTime(time, duration)
    const next = {
      id: createTicketId(),
      reference: createReference(),
      createdAt: Date.now(),
      // Bilet limitsizdir — turniketdə skan edilib təsdiqlənənədək vaxtı bitmir
      validUntil: null,
      session: {
        date,
        time,
        endTime,
        duration,
        durationMinutes,
      },
      people: people.map((p, i) => ({
        name: p.name.trim(),
        age: Number(p.age),
        skateSize: p.skateSize.trim(),
        free: i < price.freeCount,
      })),
      price: {
        ...price,
        originalPrice: Number(price.originalPrice ?? price.baseTotal ?? 0),
        discountAmount: Number(price.discountAmount ?? price.saved ?? 0),
        appliedDiscountType: price.appliedDiscountType || 'NONE',
        finalPrice: Number(price.finalPrice ?? price.payable ?? 0),
      },
      discountNote: price.applied ? price.applied.label : null,
    }

    return { next, skatesBySize }
  }

  async function handleCheckout() {
    if (submitting) return
    setError('')
    setPaymentError('')

    let currentAgeVerified = Boolean(user?.ageVerified)
    let currentIsAdult = Boolean(user?.isAdult)
    let currentIdentityConfirmed = Boolean(user?.identityConfirmed)

    if (isAuthenticated && isCustomer && !currentAgeVerified) {
      if (!bookingDob) {
        setError('Bilet almaq üçün doğum tarixinizi qeyd edin (18+ tələbi).')
        return
      }
      setSubmitting(true)
      try {
        const ageRes = await verifyAge(bookingDob)
        currentAgeVerified = Boolean(ageRes?.ageVerified)
        currentIsAdult = Boolean(ageRes?.isAdult)
        if (!currentIsAdult) {
          setSubmitting(false)
          setError('18 yaşdan kiçik şəxslər onlayn bilet ala bilməz.')
          return
        }
      } catch (err) {
        setSubmitting(false)
        setError(err?.message || 'Yaş təsdiqi aparıla bilmədi.')
        return
      }
      setSubmitting(false)
    }

    if (
      isAuthenticated &&
      isCustomer &&
      currentIsAdult &&
      !currentIdentityConfirmed
    ) {
      const documentNumber = identityDocumentNumber.replace(/[^A-Za-z0-9]/g, '')
      if (documentNumber.length < 5) {
        setError('Şəxsiyyət vəsiqəsinin seriya və nömrəsini qeyd edin.')
        return
      }
      const cleanedFin = finCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
      if (cleanedFin.length !== 7) {
        setError('FİN kodu 7 simvoldan ibarət olmalıdır.')
        return
      }
      if (!identityPhotoData) {
        setError('Şəxsiyyət vəsiqəsini sifətinizin yanına tutaraq foto çəkib yükləyin.')
        return
      }
      if (!identityConfirmedCheck) {
        setError('18+ yaş və şəxsiyyət vəsiqəsi təsdiqini işarələyin.')
        return
      }

      setSubmitting(true)
      try {
        await verifyIdentity({
          identityDocumentNumber: documentNumber,
          finCode: cleanedFin,
          identityPhotoData,
          confirmed: true,
        })
        currentIdentityConfirmed = true
      } catch (err) {
        setSubmitting(false)
        setError(err?.message || 'Şəxsiyyət vəsiqəsi təsdiqlənmədi.')
        return
      }
      setSubmitting(false)
    }

    if (isAuthenticated && isCustomer) {
      if (benefits.family && !familyIdsPhotoData) {
        setError(
          'Ailə endirimi üçün 3 şəxsiyyət vəsiqəsinin yan-yana şəklini yükləyin.'
        )
        return
      }
      if (benefits.push30) {
        let cleanedPushPhone = push30Phone.replace(/[^0-9]/g, '')
        if (cleanedPushPhone.length === 10 && cleanedPushPhone.startsWith('0')) {
          cleanedPushPhone = `994${cleanedPushPhone.slice(1)}`
        } else if (cleanedPushPhone.length === 9) {
          cleanedPushPhone = `994${cleanedPushPhone}`
        }
        const azMobilePattern = /^994(10|50|51|55|60|70|77|99)\d{7}$/
        const subscriber = cleanedPushPhone.slice(5)
        const isDummy =
          /^(\d)\1{6}$/.test(subscriber) ||
          subscriber === '1234567' ||
          subscriber === '0123456' ||
          subscriber === '7654321'
        if (!azMobilePattern.test(cleanedPushPhone) || isDummy) {
          setError(
            'PUSH30 nömrəsi düzgün Azərbaycan mobil nömrəsi olmalıdır (məs: +994 50 123 45 67).'
          )
          return
        }
        if (!push30ScreenshotData) {
          setError(
            'PUSH30 Premium paketini təsdiq edən ekran şəklini (screenshot) yükləyin.'
          )
          return
        }
        try {
          const check = await api.checkPush30Phone(cleanedPushPhone)
          if (check?.used) {
            setError(
              'Bu nömrə ilə PUSH30 endirimindən artıq istifadə olunub. PUSH30 endirimi yalnız 1 gedişlikdir.'
            )
            return
          }
        } catch (err) {
          setError(err?.message || 'PUSH30 nömrəsi yoxlanıla bilmədi.')
          return
        }
      }
      if (benefits.qazi) {
        if (qaziFullName.trim().split(/\s+/).length < 2) {
          setError('Qazi endirimi üçün ad və soyadı tam daxil edin.')
          return
        }
        if (!qaziDocumentPhotoData) {
          setError('Qazi sənədinin şəklini yükləyin.')
          return
        }
        try {
          const qaziCheck = await api.checkQaziFullName(qaziFullName.trim())
          if ((qaziCheck?.visits ?? 0) >= 2) {
            setError(
              'Bu ad və soyadla Qazi endirimindən artıq 2 dəfə istifadə olunub. Qazi endirimi maksimum 2 dəfə keçərlidir.'
            )
            return
          }
        } catch (err) {
          setError(err?.message || 'Qazi məlumatı yoxlanıla bilmədi.')
          return
        }
      }
      if (benefits.shaheed) {
        if (!shaheedDocumentPhotoData) {
          setError('Şəhid ailəsi olduğunu təsdiq edən sənədin şəklini yükləyin.')
          return
        }
        for (let i = 0; i < effectiveShaheedCount; i += 1) {
          const hasIdPhoto =
            i === 0 && !currentIdentityConfirmed
              ? Boolean(identityPhotoData)
              : Boolean(participantPhotos[i]?.identityPhotoData)
          if (!hasIdPhoto) {
            setError(
              `Şəhid ailəsi endirimi üçün şəxsiyyət vəsiqəsi ilə foto təsdiqini yükləyin (İştirakçı #${i + 1}).`
            )
            return
          }
        }
      }
      if (benefits.student) {
        for (let i = 0; i < effectiveStudentCount; i += 1) {
          if (!participantPhotos[i]?.studentCardPhotoData) {
            setError(
              `Tələbə endirimi üçün ${effectiveStudentCount} nəfərin hamısının tələbə kartı ilə fotosunu yükləyin (Tələbə #${i + 1}).`
            )
            return
          }
        }
      }
    }

    const order = buildOrder({
      ageVerifiedOverride: currentAgeVerified,
      isAdultOverride: currentIsAdult,
    })
    if (!order) return

    if (Number(order.next.price.payable) <= 0) {
      finalizeOrder(order, null)
      return
    }

    setPendingOrder(order)
    setPaymentOpen(true)
  }

  async function finalizeOrder(order, paymentInfo) {
    if (!order) return { ok: false }

    const { next, skatesBySize } = order
    setSubmitting(true)
    setPaymentError('')

    const created = []
    let paymentRecord = null

    try {
      for (const person of next.people) {
        const skate = skatesBySize.get(String(person.skateSize))
        const createdReservation = await api.createReservation({
          userId: user.userId,
          sessionId: backendSession.id,
          skateId: skate.id,
          startTime: next.session.time,
          durationMinutes: next.session.durationMinutes,
          voucherCode: next.id,
          participantName: person.name,
          participantAge: person.age,
        })

        if (!createdReservation?.id) {
          throw new Error('Rezervasiya yaradıla bilmədi')
        }

        created.push({
          id: createdReservation.id,
          skateId: createdReservation.skate?.id ?? skate.id,
          skateSize: createdReservation.skate?.size ?? skate.size,
          timerExpiresAt: createdReservation.timerExpiresAt,
          extensionCount: createdReservation.extensionCount ?? 0,
          reservationExtensionCount:
            createdReservation.reservationExtensionCount ??
            createdReservation.extensionCount ??
            0,
          status: createdReservation.status,
        })
      }

      const photoPayload = created.map((res, idx) => ({
        reservationId: res.id,
        participantName: next.people[idx]?.name || '',
        identityPhotoData:
          idx === 0 && !user?.identityConfirmed
            ? identityPhotoData || ''
            : participantPhotos[idx]?.identityPhotoData || '',
        studentCardPhotoData:
          benefits.student && idx < effectiveStudentCount
            ? participantPhotos[idx]?.studentCardPhotoData || ''
            : '',
        studentDiscountApplied: Boolean(
          benefits.student && idx < effectiveStudentCount
        ),
      }))
      const hasAnyTicketPhoto =
        photoPayload.some(
          (p) => p.identityPhotoData || p.studentCardPhotoData
        ) ||
        Boolean(familyIdsPhotoData) ||
        Boolean(push30ScreenshotData) ||
        Boolean(qaziDocumentPhotoData) ||
        Boolean(shaheedDocumentPhotoData)
      const needsCashierReview =
        hasAnyTicketPhoto ||
        !user?.identityConfirmed ||
        user?.identityReviewStatus === 'PENDING_REVIEW' ||
        ['STUDENT', 'FAMILY', 'PUSH30', 'QAZI', 'SHAHEED'].includes(
          next.price?.applied?.type
        )
      if (hasAnyTicketPhoto || needsCashierReview) {
        await api.saveTicketPhotos({
          voucherCode: next.id,
          studentCount: effectiveStudentCount,
          familyIdsPhotoData: benefits.family ? familyIdsPhotoData : '',
          push30ScreenshotData: benefits.push30 ? push30ScreenshotData : '',
          push30Phone: benefits.push30
            ? push30Phone.replace(/[^0-9]/g, '')
            : '',
          qaziDocumentPhotoData: benefits.qazi ? qaziDocumentPhotoData : '',
          qaziFullName: benefits.qazi ? qaziFullName.trim() : '',
          shaheedDocumentPhotoData: benefits.shaheed
            ? shaheedDocumentPhotoData
            : '',
          shaheedCount: effectiveShaheedCount,
          participants: photoPayload,
        })
      }

      // Ödəniş ən sonda aparılır: şəkillərin yüklənməsi (ən çox uğursuz ola bilən addım) artıq bitib,
      // beləliklə pul tutulduqdan sonra sifarişin ləğv edilməsi vəziyyəti yaranmır.
      // Tam pulsuz sifarişdə (0 AZN) server ödənişi dərhal təsdiqləyir və rezervasiyaları aktivləşdirir;
      // əks halda bilet "Biletlərim"də görünməz və turniketdən keçməzdi.
      paymentRecord = await api.createPayment({
        amount: Math.round(Number(next.price.payable) * 100) / 100,
        reference: next.reference,
        reservationIds: created.map((reservation) => reservation.id),
        date: next.session.date,
        startTime: next.session.time,
        durationMinutes: next.session.durationMinutes,
        student: eligibility.student,
        studentCount: eligibility.studentCount,
        family: eligibility.family,
        push30: eligibility.push30,
        push30Phone: benefits.push30 ? push30Phone.replace(/[^0-9]/g, '') : undefined,
        qazi: eligibility.qazi,
        qaziVisits: eligibility.qaziVisits,
        qaziFullName: benefits.qazi ? qaziFullName.trim() : undefined,
        shaheed: eligibility.shaheed,
        shaheedCount: eligibility.shaheedCount,
        shaheedVerified: eligibility.shaheedVerified,
        // Yalnız qiymətə faktiki tətbiq olunmuş promo kod göndərilir (server qiyməti yenidən hesablayır).
        promoCode:
          promoCode && next.price?.appliedDiscountType === 'PROMO' ? promoCode : undefined,
      })

      if (!paymentRecord?.transactionId) {
        throw new Error('Ödəniş yaradıla bilmədi')
      }

      if (paymentRecord.status !== 'SUCCESS') {
        const paid = await api.payPayment(paymentRecord.transactionId)
        if (paid?.status !== 'SUCCESS') {
          throw new Error('Ödəniş təsdiqlənmədi')
        }
        paymentRecord = paid
      }
    } catch (err) {
      // Çoxnəfərli sifarişin bir hissəsi yaradılıbsa, konki stokunu
      // geri qaytarmaq üçün yaradılan rezervasiyaları ləğv edirik.
      await Promise.allSettled(
        created.map((reservation) => api.cancelReservation(reservation.id))
      )
      if (paymentRecord?.transactionId) {
        await api.failPayment(paymentRecord.transactionId).catch(() => {})
      }
      if (err?.status === 401 || err?.status === 403) {
        setPaymentOpen(false)
        setPendingOrder(null)
        openAuth('login')
      }
      const message = `Ödəniş və ya rezervasiya alınmadı: ${(err?.message || 'naməlum xəta').replace(
        /[.!?]+$/,
        ''
      )}. Zəhmət olmasa yenidən cəhd edin.`
      setError(message)
      setPaymentError(message)
      setSubmitting(false)
      await loadSkates()
      return { ok: false, error: message }
    }

    const needsCashierReview =
      Boolean(
        benefits.student ||
          benefits.family ||
          benefits.push30 ||
          benefits.qazi ||
          benefits.shaheed ||
          identityPhotoData ||
          familyIdsPhotoData ||
          push30ScreenshotData ||
          qaziDocumentPhotoData ||
          shaheedDocumentPhotoData
      ) ||
      !user?.identityConfirmed ||
      user?.identityReviewStatus === 'PENDING_REVIEW' ||
      ['STUDENT', 'FAMILY', 'PUSH30', 'QAZI', 'SHAHEED'].includes(
        next.price?.applied?.type
      )

    const finalTicket = {
      ...next,
      pendingReview: needsCashierReview,
      userId: user.userId,
      backendSession: {
        id: backendSession.id,
        startTime: backendSession.startTime,
        endTime: backendSession.endTime,
      },
      backendReservations: created,
      payment: paymentRecord
        ? {
            id: paymentRecord.id,
            transactionId: paymentRecord.transactionId,
            reference: paymentRecord.reference,
            amount: paymentRecord.amount,
            status:
              Number(next.price.payable) <= 0 ? 'FREE' : paymentRecord.status,
            last4: paymentInfo?.last4 || null,
            holder: paymentInfo?.holder || null,
          }
        : { status: 'FREE' },
    }

    saveVoucher(finalTicket)
    setTicket(finalTicket)
    setNotice('')
    setPaymentOpen(false)
    setPendingOrder(null)
    setPaymentError('')
    setStep(2)
    setSubmitting(false)
    loadSkates()
    return { ok: true }
  }

  function handlePayment(paymentInfo) {
    if (!pendingOrder) return
    finalizeOrder(pendingOrder, paymentInfo)
  }

  function closePayment() {
    if (submitting) return
    setPaymentOpen(false)
    setPendingOrder(null)
    setPaymentError('')
  }

  async function resetBooking() {
    if (submitting) return

    const currentTicket = ticket

    if (currentTicket?.id) {
      try {
        localStorage.removeItem(`ha_reservation_${currentTicket.id}`)
      } catch {
        // ignore
      }
      clearVoucher(currentTicket.id)
    } else {
      clearLastVoucher()
    }

    setTicket(null)
    setStep(1)
    setError('')
    setAgree(false)
    setAgreeTerms(false)
    setIdentityDocumentNumber('')
    setIdentityConfirmedCheck(false)
    setBenefits({
      student: false,
      family: false,
      push30: false,
      qazi: false,
      shaheed: false,
    })
    setQaziVisits('0')
    setShaheedVerified(false)
    setSubmitting(false)
    setPaymentOpen(false)
    setPendingOrder(null)
    setPaymentError('')
    setQuote(null)
    setNotice(
      'Yeni sifariş üçün hazırsınız. Əvvəlki biletləriniz "Biletlərim" bölməsində saxlanılır.'
    )
  }

  if (ticket) {
    return (
      <div className="space-y-6">
        <TicketCard ticket={ticket} />

        <div className="glass-strong rounded-xl border border-ice-300/30 p-6">
          <p className="font-display text-lg font-bold text-white">
            Konki rezervasiyasını nə vaxt aktivləşdirməliyəm?
          </p>
          <p className="mt-2 text-sm leading-relaxed text-frost/65">
            Bilet alındıqdan sonra 10 dəqiqəlik konki taymeri avtomatik
            başlamır. Arenaya yaxınlaşdıqda <b className="text-ice-100">Biletlərim</b>{' '}
            bölməsinə keçin və konki rezervasiyasını əl ilə aktivləşdirin.
            İlk aktivləşdirmə də daxil olmaqla maksimum 2 cəhd mümkündür.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/biletlerim" className="btn-primary">
              Biletlərimə keç
            </Link>
            <button type="button" onClick={resetBooking} className="btn-ghost">
              Yeni bilet al
            </button>
          </div>
        </div>

        <div className="glass space-y-3 rounded-lg p-5 text-sm text-frost/70">
          <p className="font-display font-bold text-white">
            Konki rezervasiyası necə işləyir?
          </p>
          <ul className="space-y-2">
            <li className="flex gap-2">
              <span className="text-ice-200">1.</span>
              Ödənişdən sonra biletiniz qüvvəyə minir, amma konki stoku hələ
              tutulmur.
            </li>
            <li className="flex gap-2">
              <span className="text-ice-200">2.</span>
              Arenaya gəldiyiniz an "Biletlərim" bölməsindən taymeri
              aktivləşdirin. Konkilər yalnız o zaman stokdan çıxılır.
            </li>
            <li className="flex gap-2">
              <span className="text-ice-200">3.</span>
              Taymer 10 dəqiqədir. Konki təhvil verilməzsə, stok avtomatik
              geri qaytarılır. Maksimum 2 aktivləşdirmə cəhdi var.
            </li>
          </ul>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mx-auto mb-8 flex max-w-2xl items-center justify-center gap-4 sm:mb-10 sm:gap-8">
        <Step num={1} title="İştirakçılar" />
        <div
          className={`h-px flex-1 ${step >= 2 ? 'bg-ice-300' : 'bg-white/15'}`}
        />
        <Step num={2} title="Bilet" />
      </div>

      {step === 1 && (
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-5">
            {notice && (
              <div className="flex items-start gap-3 rounded-lg border border-ice-300/40 bg-ice-400/12 p-4">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ice-400/20 text-ice-100">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-relaxed text-ice-100">
                    {notice}
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotice('')}
                    className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-frost/50 transition-colors hover:text-white"
                  >
                    Bağla
                  </button>
                </div>
              </div>
            )}

            {entryWarning && (
              <div
                className={`flex items-start gap-3 rounded-lg border p-4 sm:p-5 ${
                  entryWarning.kind === 'closed-today'
                    ? 'border-red-400/40 bg-red-500/12'
                    : 'border-amber-400/40 bg-amber-500/12'
                }`}
              >
                <span
                  className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ${
                    entryWarning.kind === 'closed-today'
                      ? 'bg-red-500/25 text-red-100 ring-red-300/40'
                      : 'bg-amber-500/25 text-amber-100 ring-amber-300/40'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p
                    className={`font-display text-sm font-bold ${
                      entryWarning.kind === 'closed-today'
                        ? 'text-red-100'
                        : 'text-amber-100'
                    }`}
                  >
                    {entryWarning.message}
                  </p>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      entryWarning.kind === 'closed-today'
                        ? 'text-red-100/75'
                        : 'text-amber-100/75'
                    }`}
                  >
                    Biletinizi indi ala bilərsiniz — QR kod turniketdə təsdiqlənənədək etibarlıdır.
                  </p>
                </div>
              </div>
            )}

            <div className="glass rounded-xl p-4 sm:p-8">
              <div className="mb-6">
                <p className="font-display font-bold text-white">
                  Vaxt və müddət
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-frost/50">
                      Müddət
                    </p>
                    <div className="mt-2 flex gap-2">
                      {[
                        { k: 'half', label: 'Yarım saat' },
                        { k: 'hour', label: '1 saat' },
                      ].map((d) => (
                        <button
                          key={d.k}
                          type="button"
                          onClick={() => setDuration(d.k)}
                          className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${
                            duration === d.k
                              ? 'bg-ice-400 text-night-950'
                              : 'bg-white/[0.06] text-frost/70 hover:text-white'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-frost/50">
                      Nəfər sayı
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQty((v) => Math.max(1, (Number(v) || 1) - 1))}
                        className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] font-bold text-white hover:bg-white/10"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={qty}
                        onKeyDown={(e) => {
                          if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                            e.preventDefault()
                          }
                        }}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '')
                          const val = parseInt(digitsOnly, 10)
                          setQty(!digitsOnly || isNaN(val) || val < 1 ? 1 : Math.min(50, val))
                        }}
                        className="w-16 rounded-lg bg-white/[0.06] py-1 text-center font-display text-2xl font-bold text-white outline-none focus:ring-1 focus:ring-ice-300"
                      />
                      <button
                        type="button"
                        onClick={() => setQty((v) => Math.min(50, (Number(v) || 1) + 1))}
                        className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] font-bold text-white hover:bg-white/10"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {(sessionsError || (!sessionsLoading && sessions.length === 0)) && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-xs">
                  {sessionsError ? (
                    <>
                      <span className="font-semibold text-amber-200">
                        {sessionsError}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSessionsReload((v) => v + 1)}
                        className="font-bold uppercase tracking-wider text-ice-200 transition-colors hover:text-white"
                      >
                        Yenidən cəhd et
                      </button>
                    </>
                  ) : (
                    <span className="font-semibold text-amber-200">
                      Aktiv seans tapılmadı.
                    </span>
                  )}
                </div>
              )}

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
                {skatesLoading ? (
                  <span className="text-frost/60">Konki stoku yüklənir…</span>
                ) : skatesError ? (
                  <>
                    <span className="font-semibold text-amber-200">
                      Konki stoku əlçatmazdır: {skatesError}
                    </span>
                    <button
                      type="button"
                      onClick={loadSkates}
                      className="font-bold uppercase tracking-wider text-ice-200 transition-colors hover:text-white"
                    >
                      Yenidən cəhd et
                    </button>
                  </>
                ) : (
                  <span className="text-frost/65">
                    Stok:{' '}
                    <b className="text-white">
                      {skatesSorted.filter(
                        (s) => Number(s.availableQuantity) > 0
                      ).length}{' '}
                      ölçü
                    </b>{' '}
                    mövcuddur.
                  </span>
                )}
              </div>

              <p className="font-display font-bold text-white">
                İştirakçılar ({qty} nəfər)
              </p>
              <p className="mt-1 text-xs text-frost/55">
                Yaş 4-dən aşağı olmamalıdır. Hər kəs üçün konki ölçüsünü
                (razmer) qeyd edin.
              </p>

              <div className="mt-4 space-y-3">
                {people.map((p, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-2 items-end gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-[auto_1fr_110px_130px] sm:gap-3 sm:p-4"
                  >
                    <span className="hidden h-9 w-9 self-center place-items-center rounded-xl bg-ice-400/15 font-display text-sm font-bold text-ice-200 sm:grid">
                      {i + 1}
                    </span>
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-frost/40">
                        <span className="sm:hidden">{i + 1}. Ad və soyad</span>
                        <span className="hidden sm:inline">Ad və soyad</span>
                      </p>
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => setPerson(i, { name: e.target.value })}
                        placeholder="Ad və soyad yazın"
                        className="w-full min-w-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:px-3.5 sm:text-sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-frost/40">
                        Yaş*
                      </p>
                      <input
                        type="number"
                        value={p.age}
                        min="4"
                        max="100"
                        onKeyDown={(e) => {
                          if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                            e.preventDefault()
                          }
                        }}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '')
                          setPerson(i, { age: digitsOnly })
                        }}
                        placeholder="4+"
                        className="w-full min-w-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:text-sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-frost/40">
                        <span className="sm:hidden">Konki razmeri*</span>
                        <span className="hidden sm:inline">Konki razmeri*</span>
                      </p>
                      <select
                        value={p.skateSize}
                        onChange={(e) => setPerson(i, { skateSize: e.target.value })}
                        disabled={!skatesReady}
                        className={`w-full min-w-0 appearance-none rounded-xl border px-3 py-2.5 text-base outline-none transition-colors sm:text-sm ${
                          !skatesReady
                            ? 'cursor-not-allowed border-white/10 bg-white/[0.03] text-frost/35'
                            : p.skateSize
                              ? 'border-ice-300/40 bg-white/[0.06] text-white'
                              : 'border-white/10 bg-white/[0.04] text-frost/50'
                        }`}
                      >
                        <option value="" className="text-night-950">
                          {skatesLoading
                            ? 'Yüklənir…'
                            : skatesError
                              ? 'Əlçatmır'
                              : 'Seçin'}
                        </option>
                        {skatesSorted.map((skate) => {
                          const available = Number(skate.availableQuantity) || 0
                          const isFinished = available <= 0
                          const isLow = !isFinished && available <= 10

                          return (
                            <option
                              key={skate.id}
                              value={skate.size}
                              disabled={isFinished}
                              className={
                                isFinished
                                  ? 'text-gray-400 bg-night-900'
                                  : isLow
                                    ? 'text-red-500 font-bold bg-night-900'
                                    : 'text-white bg-night-900'
                              }
                            >
                              {skate.size}
                              {isFinished
                                ? ' (bitib)'
                                : isLow
                                  ? ' (az qalıb)'
                                  : ''}
                            </option>
                          )
                        })}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              {!ageValid && qty > 0 && (
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-amber-200">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                    <circle cx="12" cy="12" r="9" />
                  </svg>
                  4 yaşından kiçik uşaqlar üçün bilet mümkün deyil.
                </p>
              )}

              <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-300/30 bg-amber-400/10 p-4">
                <input
                  type="checkbox"
                  id="agree"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-amber-300"
                />
                <label
                  htmlFor="agree"
                  className="cursor-pointer text-sm text-amber-100/90"
                >
                  Təsdiq edirəm ki, bütün iştirakçılar 4 yaşdan böyükdür və
                  4 yaşından kiçik uşaqların buza girişinin qadağan olduğunu
                  bilirəm.
                </label>
              </div>
            </div>

            <div className="glass rounded-xl p-4 sm:p-8">
              <p className="font-display font-bold text-white">
                Endirimlər avtomatik tətbiq olunur
              </p>
              <p className="mt-1 text-xs leading-relaxed text-frost/55">
                Qrup (10+ nəfər) və 5+1 endirimləri seçim tələb etmir. Sistem
                eyni anda yalnız müştəri üçün ən sərfəli endirimi seçir.
              </p>

              <div className="mt-4 space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-white">5+1 kampaniyası</span>
                  <span
                    className={`text-right text-xs font-bold ${
                      qty >= 6 ? 'text-emerald-300' : 'text-frost/50'
                    }`}
                  >
                    {qty >= 6
                      ? `${Math.floor(qty / 6)} nəfər pulsuz`
                      : '6 nəfərdən başlayır'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-white">Qrup endirimi</span>
                  <span
                    className={`text-right text-xs font-bold ${
                      qty >= 10 && duration === 'hour'
                        ? 'text-emerald-300'
                        : 'text-frost/50'
                    }`}
                  >
                    {qty >= 10 && duration === 'hour'
                      ? `20% endirim (${qty} nəfər)`
                      : qty >= 10
                        ? 'Yalnız 1 saatlıq biletlərə'
                        : '10 nəfərdən başlayır'}
                  </span>
                </div>
                {price.applied && (
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2 text-sm">
                    <span className="font-semibold text-ice-200">
                      {price.applied.label}
                    </span>
                    <span className="shrink-0 font-bold text-emerald-300">
                      -{Math.round(Number(price.discountAmount) * 100) / 100} AZN
                    </span>
                  </div>
                )}
              </div>

              <p className="mt-5 font-display font-bold text-white">
                Sosial güzəşt hüququnuz var?
              </p>
              <p className="mt-1 text-xs text-frost/55">
                Eyni anda yalnız bir sosial güzəşt seçilə bilər. Təsdiq sənədləri
                girişdə tələb oluna bilər.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {BENEFITS.map((d) => (
                  <label
                    key={d.key}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-all ${
                      benefits[d.key]
                        ? 'border-ice-300/70 bg-ice-400/15'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(benefits[d.key])}
                      onChange={() => toggleBenefit(d.key)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-ice-300"
                    />
                    <span className="min-w-0">
                      <span className="block font-bold text-white">{d.title}</span>
                      <span className="mt-1 block text-xs text-frost/60">
                        {d.desc}
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              {benefits.shaheed && (
                <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-white">
                        Şəhid ailəsi təsdiqi
                      </p>
                      <p className="mt-0.5 text-xs text-frost/70">
                        Əvvəlcə şəhid ailəsi olduğunu təsdiq edən sənədin şəklini yükləyin. Bu endirimdə hər dəfə bütün iştirakçılar üçün şəxsiyyət vəsiqəsi ilə foto təsdiqi tələb olunur.
                      </p>
                    </div>
                    {people.length > 1 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-frost/80">
                          Neçə nəfər şəhid ailəsindəndir?
                        </span>
                        <select
                          value={effectiveShaheedCount}
                          onChange={(e) => setShaheedCount(Number(e.target.value))}
                          className="rounded-xl border border-white/15 bg-night-900 px-3 py-1.5 text-base font-bold text-white outline-none sm:text-sm"
                        >
                          {Array.from({ length: people.length }, (_, idx) => idx + 1).map((n) => (
                            <option key={n} value={n} className="bg-night-900 text-white">
                              {n} nəfər
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                  <ParticipantPhotoSlot
                    label="Şəhid ailəsi təsdiq sənədinin şəkli"
                    value={shaheedDocumentPhotoData}
                    onChange={(dataUrl) => {
                      setShaheedDocumentPhotoData(dataUrl)
                      setShaheedVerified(Boolean(dataUrl))
                    }}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: effectiveShaheedCount }, (_, idx) => {
                      const isFirstUnverified = idx === 0 && !user?.identityConfirmed
                      if (isFirstUnverified) {
                        return (
                          <div
                            key={`shaheed-id-${idx}`}
                            className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-3 text-xs text-emerald-100"
                          >
                            <p className="font-bold">
                              Şəhid ailəsi üzvü #1{people[idx]?.name ? ` — ${people[idx].name}` : ''}
                            </p>
                            <p className="mt-1 opacity-85">
                              {identityPhotoData
                                ? '✓ Sağdakı əsas şəxsiyyət təsdiqi fotosu istifadə olunacaq.'
                                : 'Sağ tərəfdəki əsas şəxsiyyət təsdiqi bölməsindən foto yükləyin.'}
                            </p>
                          </div>
                        )
                      }
                      return (
                        <ParticipantPhotoSlot
                          key={`shaheed-id-${idx}`}
                          label={`Şəxsiyyət vəsiqəsi ilə foto #${idx + 1}${people[idx]?.name ? ` — ${people[idx].name}` : ''}`}
                          value={participantPhotos[idx]?.identityPhotoData || ''}
                          onChange={(dataUrl) =>
                            setParticipantPhotos((prev) => ({
                              ...prev,
                              [idx]: { ...(prev[idx] || {}), identityPhotoData: dataUrl },
                            }))
                          }
                        />
                      )
                    })}
                  </div>
                </div>
              )}

              {benefits.qazi && (
                <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Qazi endirimi təsdiqi (maksimum 2 dəfə)
                    </p>
                    <p className="mt-0.5 text-xs text-frost/70">
                      Qazi sənədinin şəklini yükləyin və ad-soyadı daxil edin (bazada yoxlanılır).
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/65">
                        Ad və Soyad
                      </label>
                      <input
                        type="text"
                        value={qaziFullName}
                        onChange={(e) => setQaziFullName(e.target.value)}
                        placeholder="Məs: Elvin Məmmədov"
                        className="w-full rounded-xl border border-white/15 bg-night-900/80 px-4 py-2.5 text-base text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/65">
                        Gəliş statusu
                      </label>
                      <select
                        value={qaziVisits}
                        onChange={(e) => setQaziVisits(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-night-900/80 px-3 py-2.5 text-base text-white outline-none sm:text-sm"
                      >
                        <option value="0" className="text-white bg-night-900">
                          İlk giriş (pulsuz)
                        </option>
                        <option value="1" className="text-white bg-night-900">
                          2-ci giriş (50% endirim)
                        </option>
                      </select>
                    </div>
                  </div>
                  <ParticipantPhotoSlot
                    label="Qazi sənədinin şəkli"
                    value={qaziDocumentPhotoData}
                    onChange={setQaziDocumentPhotoData}
                  />
                </div>
              )}

              {benefits.student && (
                <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-white">
                        Tələbə kartı ilə foto təsdiqi
                      </p>
                      <p className="mt-0.5 text-xs text-frost/70">
                        Tələbə kartını görünür şəkildə sifətinizin yanına tutaraq foto çəkin və yükləyin.
                      </p>
                    </div>
                    {people.length > 1 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-frost/80">
                          Neçə nəfər tələbədir?
                        </span>
                        <select
                          value={effectiveStudentCount}
                          onChange={(e) => setStudentCount(Number(e.target.value))}
                          className="rounded-xl border border-white/15 bg-night-900 px-3 py-1.5 text-base font-bold text-white outline-none sm:text-sm"
                        >
                          {Array.from({ length: people.length }, (_, idx) => idx + 1).map((n) => (
                            <option key={n} value={n} className="text-white bg-night-900">
                              {n} nəfər
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <ul className="list-disc space-y-1 pl-4 text-[11px] text-frost/65">
                    <li>Şəkil aydın, işıqlı və bulanıqsız olsun</li>
                    <li>Sifətdə heç bir aksesuar olmasın (eynək, papaq, maska, şarf və s.)</li>
                    <li>Tələbə kartı üzün yanında aydın və oxunaqlı görünsün</li>
                  </ul>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: effectiveStudentCount }, (_, idx) => (
                      <ParticipantPhotoSlot
                        key={`student-${idx}`}
                        label={`Tələbə #${idx + 1}${people[idx]?.name ? ` — ${people[idx].name}` : ''}`}
                        value={participantPhotos[idx]?.studentCardPhotoData || ''}
                        onChange={(dataUrl) =>
                          setParticipantPhotos((prev) => ({
                            ...prev,
                            [idx]: {
                              ...(prev[idx] || {}),
                              studentCardPhotoData: dataUrl,
                            },
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>
              )}

              {benefits.family && (
                <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Ailə endirimi — 3 şəxsiyyət vəsiqəsinin fotosu
                    </p>
                    <p className="mt-0.5 text-xs text-frost/70">
                      2+ nəfər olduqda 1 nəfər pulsuzdur. Qayda olaraq 3 şəxsiyyət vəsiqəsini yan-yana qoyub aydın şəklini çəkin və yükləyin. Müraciət kassir təsdiqinə göndəriləcək.
                    </p>
                  </div>
                  <ParticipantPhotoSlot
                    label="3 şəxsiyyət vəsiqəsinin yan-yana şəkli"
                    value={familyIdsPhotoData}
                    onChange={setFamilyIdsPhotoData}
                  />
                </div>
              )}

              {benefits.push30 && (
                <div className="mt-4 space-y-3 rounded-xl border border-amber-300/35 bg-amber-400/[0.08] p-4">
                  <div className="rounded-lg border border-amber-300/35 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100">
                    Diqqət: PUSH30 endirimi yalnız 1 gedişlikdir (tək səfərlikdir). Eyni telefon nömrəsi ilə təkrar istifadə etmək mümkün deyil.
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/65">
                      PUSH30-da qeydiyyatdan keçdiyiniz telefon nömrəsi
                    </label>
                    <input
                      type="tel"
                      value={push30Phone}
                      onChange={(e) => setPush30Phone(e.target.value)}
                      placeholder="+994 50 000 00 00"
                      className="w-full rounded-xl border border-white/15 bg-night-900/80 px-4 py-2.5 text-sm text-white placeholder-frost/30 outline-none focus:border-ice-300/60"
                    />
                  </div>
                  <ParticipantPhotoSlot
                    label="PUSH30 Premium paket ekran şəkli (screenshot — paket və nömrə görünsün)"
                    value={push30ScreenshotData}
                    onChange={setPush30ScreenshotData}
                  />
                </div>
              )}

              {discountHint && (
                <p className="mt-4 text-sm font-semibold text-amber-200">
                  {discountHint}
                </p>
              )}

              {quoteError && (
                <p className="mt-4 text-xs font-semibold text-amber-200">
                  Qiymət alınmadı; ehtiyat hesablama göstərilir:{' '}
                  {quoteError}
                </p>
              )}
            </div>
          </div>

          <div className="h-fit min-w-0 lg:sticky lg:top-24">
            <div className="glass-strong rounded-xl p-4 sm:p-6">
              <p className="font-display text-sm font-bold uppercase tracking-wider text-ice-200">
                Sifariş yekunu
              </p>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-frost/70">
                  <span>Tarix</span>
                  <span className="font-semibold text-white">
                    {formatDateAZ(todayISO)}
                  </span>
                </div>
                <div className="flex justify-between text-frost/70">
                  <span>Saat</span>
                  <span className="font-semibold text-white">
                    {`${String(new Date(now).getHours()).padStart(2, '0')}:${String(new Date(now).getMinutes()).padStart(2, '0')}`}
                  </span>
                </div>
                <div className="flex justify-between text-frost/70">
                  <span>Müddət</span>
                  <span className="font-semibold text-white">
                    {formatDurationAZ(duration)}
                  </span>
                </div>
                <div className="flex justify-between text-frost/70">
                  <span>Nəfər</span>
                  <span className="font-semibold text-white">{qty}</span>
                </div>
                <div className="flex justify-between text-frost/70">
                  <span>Orijinal məbləğ</span>
                  <span className="font-semibold text-white">
                    {Math.round(Number(price.baseTotal ?? 0) * 100) / 100} AZN
                  </span>
                </div>
                <div className="flex justify-between text-frost/70">
                  <span>Vahid qiymət</span>
                  <span className="font-semibold text-white">
                    {price.unitPrice} AZN
                  </span>
                </div>
                {price.freeCount > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-300">
                    <span>Pulsuz</span>
                    <span>{price.freeCount} nəfər</span>
                  </div>
                )}
                {price.applied && (
                  <div className="flex justify-between text-ice-200">
                    <span>Endirim</span>
                    <span className="text-right">
                      -{Math.round(Number(price.saved ?? 0) * 100) / 100} AZN
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-frost/45">
                    Hesablama
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {(price.lines || []).map((line, index) => (
                      <div
                        key={`${line.label}-${index}`}
                        className="flex justify-between gap-3 text-xs text-frost/65"
                      >
                        <span>
                          {line.label} × {line.qty}
                        </span>
                        <span className="shrink-0 font-semibold text-white">
                          {Math.round(Number(line.total) * 100) / 100} AZN
                        </span>
                      </div>
                    ))}
                    {quoteLoading && (
                      <p className="text-[11px] text-frost/45">
                        Qiymət yoxlanılır…
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-frost/45">
                  Promo kod
                </p>
                {promoCode ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-emerald-200">{promoCode}</span>
                    <span
                      className={
                        quote?.promoApplied ? 'font-semibold text-emerald-200' : 'font-semibold text-amber-200'
                      }
                    >
                      {quote?.promoApplied ? 'Tətbiq olundu' : 'Tətbiq olunmadı'}
                    </span>
                    <button
                      type="button"
                      onClick={removePromo}
                      className="font-bold text-frost/60 underline underline-offset-2 hover:text-white"
                    >
                      Sil
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          applyPromo()
                        }
                      }}
                      maxLength={40}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Promo kodu daxil edin"
                      aria-label="Promo kod"
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-night-900/80 px-3 py-2 text-base uppercase tracking-wider text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={applyPromo}
                      disabled={!promoInput.trim() || promoChecking}
                      className="btn-ghost shrink-0 !px-3.5 !py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {promoChecking ? '…' : 'Tətbiq et'}
                    </button>
                  </div>
                )}
                {!isAuthenticated && (
                  <p className="mt-2 text-[11px] text-frost/45">
                    Promo kodu istifadə etmək üçün hesabınıza daxil olun.
                  </p>
                )}
                {promoError && (
                  <p className="mt-2 text-xs font-semibold text-amber-200">{promoError}</p>
                )}
              </div>

              <div className="mt-5 border-t border-dashed border-white/20 pt-4">
                <div className="flex items-end justify-between">
                  <span className="text-sm text-frost/60">Ödəniləcək</span>
                  <span className="font-display text-3xl font-bold text-white">
                    {price.payable === 0
                      ? 'Pulsuz'
                      : `${Math.round(price.payable * 100) / 100} AZN`}
                  </span>
                </div>
                {(price.notes || []).map((note) => (
                  <p key={note} className="mt-2 text-xs text-frost/50">
                    {note}
                  </p>
                ))}
              </div>

              {!isAuthenticated && (
                <p className="mt-5 rounded-xl border border-ice-300/25 bg-ice-400/10 px-4 py-3 text-xs leading-relaxed text-frost/65">
                  Konki rezervasiyası avtomatik yaradılacaq.{' '}
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className="font-bold text-ice-200 underline decoration-ice-300/40 underline-offset-4 hover:text-white"
                  >
                    Hesabınıza daxil olun
                  </button>{' '}
                  və ya demo hesabla davam edin.
                </p>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={
                  submitting ||
                  quoteLoading ||
                  skatesLoading ||
                  Boolean(skatesError) ||
                  skatesSorted.length === 0
                }
                className={`btn-primary mt-3 w-full text-center sm:whitespace-nowrap ${
                  submitting ||
                  quoteLoading ||
                  skatesLoading ||
                  Boolean(skatesError) ||
                  skatesSorted.length === 0
                    ? 'cursor-not-allowed opacity-50'
                    : ''
                }`}
              >
                {submitting
                  ? 'Ödəniş emal olunur…'
                  : quoteLoading
                    ? 'Qiymət yoxlanılır…'
                    : price.payable === 0
                      ? 'Pulsuz bileti al'
                      : 'Ödəniş et və bilet al'}
              </button>

              {error && (
                <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">
                  {error}
                </p>
              )}

              <div className="mt-5 space-y-1.5 text-[11px] leading-relaxed text-frost/45">
                {RULES.map((r) => (
                  <p key={r}>• {r}</p>
                ))}
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-4">
                <input
                  type="checkbox"
                  id="agreeTerms"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-ice-300"
                />
                <label
                  htmlFor="agreeTerms"
                  className="cursor-pointer text-xs leading-relaxed text-frost/75"
                >
                  İstifadə şərtlərini, qayda və qadağaları, habelə müştəri
                  öhdəliklərini oxudum, onlara əməl etməyi öz üzərimə götürürəm.{' '}
                  <Link
                    to="/qaydalar"
                    className="font-semibold text-ice-200 underline decoration-ice-300/40 underline-offset-4 hover:text-white"
                  >
                    Ətraflı oxu
                  </Link>
                </label>
              </div>

              {isAuthenticated &&
                isCustomer &&
                (!user?.ageVerified || !user?.identityConfirmed) && (
                  <div className="mt-4 rounded-lg border border-ice-300/30 bg-ice-400/10 p-4">
                    <p className="font-display text-sm font-bold text-white">
                      18+ yaş və şəxsiyyət vəsiqəsinin təsdiqi
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-frost/65">
                      18+ bilet alışı üçün məlumatlarınızı bir dəfə təsdiqləyin.
                      Növbəti bilet alışlarında bu təsdiq təkrar tələb olunmayacaq.
                    </p>

                    {!user?.ageVerified && (
                      <div className="mt-3">
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/60">
                          Doğum tarixiniz (18+ tələbi)
                        </label>
                        <input
                          type="date"
                          value={bookingDob}
                          min="1900-01-01"
                          max={new Date().toISOString().slice(0, 10)}
                          onChange={(e) => setBookingDob(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-night-900/80 px-4 py-2.5 text-base text-white outline-none transition-colors focus:border-ice-300/60 [color-scheme:dark] sm:text-sm"
                        />
                      </div>
                    )}

                    {!user?.identityConfirmed && (
                      <div className="mt-3">
                        <IdentityVerificationFields
                          documentNumber={identityDocumentNumber}
                          onDocumentNumberChange={setIdentityDocumentNumber}
                          finCode={finCode}
                          onFinCodeChange={setFinCode}
                          photoData={identityPhotoData}
                          onPhotoDataChange={setIdentityPhotoData}
                          confirmed={identityConfirmedCheck}
                          onConfirmedChange={setIdentityConfirmedCheck}
                          rejectionReason={user?.identityRejectionReason || ''}
                        />
                      </div>
                    )}
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {step === 2 && ticket === null && (
        <div className="mx-auto max-w-xl">
          <div className="glass rounded-xl p-8 text-center">
            <p className="font-display text-xl font-bold text-white">
              Biletiniz hazırlanır...
            </p>
          </div>
        </div>
      )}

      <PaymentModal
        open={paymentOpen}
        amount={pendingOrder?.next.price.payable || price.payable || 0}
        busy={submitting}
        error={paymentError}
        onClose={closePayment}
        onPay={handlePayment}
      />
    </div>
  )
}

function ParticipantPhotoSlot({ label, value, onChange }) {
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