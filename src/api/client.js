import { ENDPOINTS } from './endpoints'

const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/+$/, '')

const AUTH_KEY = 'ha_auth'

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

function getToken() {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return ''
    const parsed = JSON.parse(raw)
    return typeof parsed?.token === 'string' ? parsed.token : ''
  } catch {
    return ''
  }
}

function sanitize(str) {
  if (!str || typeof str !== 'string') return ''
  const trimmed = str.trim()
  if (/bad\s+credentials/i.test(trimmed)) {
    return 'İstifadəçi adı və ya şifrə yanlışdır'
  }
  return trimmed
}

function extractMessage(data, status) {
  if (typeof data === 'string' && data.trim()) return sanitize(data)

  if (data && typeof data === 'object') {
    if (typeof data.message === 'string' && data.message.trim()) {
      return sanitize(data.message)
    }
    if (typeof data.error === 'string' && data.error.trim()) {
      return sanitize(data.error)
    }
    if (data.errors && typeof data.errors === 'object') {
      const first = Object.values(data.errors)[0]
      if (first) return sanitize(String(first))
    }
  }

  if (status === 401 || status === 403) {
    return 'İcazə yoxdur. Zəhmət olmasa yenidən daxil olun.'
  }
  if (status === 404) return 'Məlumat tapılmadı.'
  if (status >= 500) {
    return 'Sistem xətası baş verdi. Bir az sonra yenidən cəhd edin.'
  }
  return `Sorğu uğursuz oldu (${status}).`
}

// Render-in pulsuz planında backend 15 dəqiqə sorğusuz qalanda yatır və oyanması 1–3 dəqiqə çəkir.
// Oxuma (GET) sorğuları bu müddətdə avtomatik təkrarlanır; dəyişiklik edən sorğular (ödəniş, POST və s.)
// iki dəfə icra olunmasın deyə təkrarlanmır. Testlər bu dəyərləri dəyişə bilir.
export const requestConfig = {
  attemptTimeoutMs: 60000,
  retryDelaysMs: [3000, 8000, 15000],
  slowNoticeMs: 6000,
}

const RETRYABLE_STATUSES = new Set([502, 503, 504])

// Sorğu uzun çəkəndə "server oyanır" bildirişi göstərilsin deyə (ServerWakeBanner dinləyir).
export const SERVER_WAKE_EVENT = 'ha:server-wake'
let slowRequestCount = 0

function changeSlowRequests(delta) {
  slowRequestCount = Math.max(0, slowRequestCount + delta)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(SERVER_WAKE_EVENT, { detail: { waking: slowRequestCount > 0 } })
    )
  }
}

function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true }
    )
  })
}

/** Tək cəhd: zaman limiti ilə fetch. Şəbəkə xətası və ya limit dolanda ApiError(status 0) atır. */
async function fetchOnce(url, init, signal) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), requestConfig.attemptTimeoutMs)
  const onAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (error) {
    if (error?.name === 'AbortError' && signal?.aborted) throw error
    throw new ApiError(
      error?.name === 'AbortError'
        ? 'Server cavab vermədi. Server yuxudan oyanırsa bu 1–3 dəqiqə çəkə bilər; bir az sonra yenidən cəhd edin.'
        : 'Sistemlə əlaqə yoxdur. Bir az sonra yenidən cəhd edin.',
      0,
      null
    )
  } finally {
    clearTimeout(timeoutId)
    if (signal) signal.removeEventListener('abort', onAbort)
  }
}

async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    auth = true,
    signal,
  } = options

  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = auth ? getToken() : ''
  if (token) headers.Authorization = `Bearer ${token}`

  const init = {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  }
  const canRetry = method === 'GET'
  const maxAttempts = canRetry ? requestConfig.retryDelaysMs.length + 1 : 1

  let markedSlow = false
  const slowTimer = setTimeout(() => {
    markedSlow = true
    changeSlowRequests(1)
  }, requestConfig.slowNoticeMs)

  let res
  try {
    for (let attempt = 0; ; attempt += 1) {
      const lastAttempt = attempt >= maxAttempts - 1
      try {
        res = await fetchOnce(`${BASE_URL}${path}`, init, signal)
      } catch (error) {
        // İnternet ümumiyyətlə yoxdursa gözləməyin mənası yoxdur (məs. "Biletlərim" oflayn nüsxəni göstərir).
        if (error instanceof ApiError && !lastAttempt && !isOffline()) {
          await sleep(requestConfig.retryDelaysMs[attempt], signal)
          continue
        }
        throw error
      }
      if (RETRYABLE_STATUSES.has(res.status) && !lastAttempt) {
        await sleep(requestConfig.retryDelaysMs[attempt], signal)
        continue
      }
      break
    }
  } finally {
    clearTimeout(slowTimer)
    if (markedSlow) changeSlowRequests(-1)
  }

  const contentType = res.headers.get('content-type') || ''
  let data
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null)
  } else {
    const text = await res.text().catch(() => '')
    data = text || null
  }

  if (!res.ok) {
    // Token göndərilmişdi, amma server 401 qaytardı: sessiya bitib (və ya parol dəyişib) —
    // istifadəçini avtomatik çıxarıb yenidən giriş təklif edirik (AuthContext dinləyir).
    if (res.status === 401 && auth && token) {
      notifySessionExpired()
    }
    throw new ApiError(extractMessage(data, res.status), res.status, data)
  }

  return data
}

/**
 * Sayt açılan kimi backend-ə yüngül sorğu göndərir ki, yatıbsa istifadəçi səhifəyə baxarkən oyanmağa başlasın.
 * Nəticə gözlənilmir və xəta göstərilmir.
 */
export function wakeBackend() {
  if (typeof fetch === 'undefined') return
  fetch(`${BASE_URL}${ENDPOINTS.live}`, { cache: 'no-store' }).catch(() => {})
}

export const SESSION_EXPIRED_EVENT = 'ha:auth-expired'

function notifySessionExpired() {
  try {
    localStorage.removeItem(AUTH_KEY)
  } catch {
    // localStorage əlçatmazdırsa yalnız hadisə göndərilir
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }
}

export const api = {
  login: (username, password) =>
    request(ENDPOINTS.login, {
      method: 'POST',
      body: { username, password },
      auth: false,
    }),

  register: (payload) =>
    request(ENDPOINTS.register, {
      method: 'POST',
      body: payload,
      auth: false,
    }),

  forgotPassword: (payload) =>
    request(ENDPOINTS.forgotPassword, {
      method: 'POST',
      body: payload,
      auth: false,
    }),

  resetPassword: (payload) =>
    request(ENDPOINTS.resetPassword, {
      method: 'POST',
      body: payload,
      auth: false,
    }),

  getLive: () => request(ENDPOINTS.live, { auth: false }),

  getSessionsByDate: (date) =>
    request(ENDPOINTS.sessionsByDate(date), { auth: false }),

  getSessionAvailability: (sessionId, params) =>
    request(ENDPOINTS.sessionAvailability(sessionId, params), { auth: false }),

  getSkates: () => request(ENDPOINTS.skates, { auth: false }),

  getSkatesBySession: (sessionId) =>
    request(ENDPOINTS.skatesBySession(sessionId), { auth: false }),

  getActiveDiscounts: () =>
    request(ENDPOINTS.discountsActive, { auth: false }),

  // Qiymət hesablaması açıqdır (giriş tələb etmir). Promo kod isə yalnız daxil olmuş istifadəçi üçündür,
  // ona görə yalnız promoCode göndəriləndə token da əlavə olunur.
  calculateDiscount: (payload) =>
    request(ENDPOINTS.discountsApply, {
      method: 'POST',
      body: payload,
      auth: Boolean(payload?.promoCode),
    }),

  createReservation: (payload) =>
    request(ENDPOINTS.createReservation(payload), { method: 'POST' }),

  getReservation: (id) => request(ENDPOINTS.reservation(id)),

  extendReservation: (id) =>
    request(ENDPOINTS.extendReservation(id), { method: 'POST' }),

  cancelReservation: (id) =>
    request(ENDPOINTS.cancelReservation(id), { method: 'POST' }),

  getMyTickets: () => request(ENDPOINTS.myTickets),

  getCustomerProfile: () => request(ENDPOINTS.customerProfile),

  updateCustomerProfile: (payload) =>
    request(ENDPOINTS.customerProfile, {
      method: 'PUT',
      body: payload,
    }),

  changeCustomerPassword: (payload) =>
    request(ENDPOINTS.customerPassword, {
      method: 'PUT',
      body: payload,
    }),

  getRulesAcceptance: () => request(ENDPOINTS.rulesAcceptance),

  saveRulesAcceptance: (acceptedObligationIds) =>
    request(ENDPOINTS.rulesAcceptance, {
      method: 'PUT',
      body: { acceptedObligationIds },
    }),

  getCustomerVerification: () =>
    request(ENDPOINTS.customerVerification),

  getMyFeedbacks: () => request(ENDPOINTS.customerFeedbacks),

  createFeedback: (payload) =>
    request(ENDPOINTS.customerFeedbacks, {
      method: 'POST',
      body: payload,
    }),

  saveAgeVerification: (dateOfBirth) =>
    request(ENDPOINTS.customerAgeVerification, {
      method: 'PUT',
      body: { dateOfBirth },
    }),

  saveIdentityVerification: ({
    identityDocumentNumber,
    finCode,
    identityPhotoData,
    confirmed = true,
  }) =>
    request(ENDPOINTS.customerIdentityVerification, {
      method: 'PUT',
      body: { identityDocumentNumber, finCode, identityPhotoData, confirmed },
    }),

  saveTicketPhotos: (payload) =>
    request('/api/customer/verification/ticket-photos', {
      method: 'POST',
      body: payload,
    }),

  checkPush30Phone: (phone) =>
    request(
      `/api/customer/verification/push30-check?phone=${encodeURIComponent(phone)}`
    ),

  checkQaziFullName: (fullName) =>
    request(
      `/api/customer/verification/qazi-check?fullName=${encodeURIComponent(fullName)}`
    ),

  activateTicket: (ticketCode) =>
    request(ENDPOINTS.activateTicket(ticketCode), { method: 'POST' }),

  returnTicketSkates: (ticketCode) =>
    request(ENDPOINTS.returnTicketSkates(ticketCode), { method: 'POST' }),

  refundTicket: (ticketCode) =>
    request(ENDPOINTS.refundTicket(ticketCode), { method: 'POST' }),

  createPayment: (payload) =>
    request(ENDPOINTS.createPayment, {
      method: 'POST',
      body: payload,
    }),

  payPayment: (transactionId) =>
    request(ENDPOINTS.payPayment(transactionId), { method: 'POST' }),

  failPayment: (transactionId) =>
    request(ENDPOINTS.failPayment(transactionId), { method: 'POST' }),

  getPayment: (transactionId) => request(ENDPOINTS.payment(transactionId)),

  getPayments: (status) => request(ENDPOINTS.payments(status)),

  processPayment: (transactionId, status) =>
    request(ENDPOINTS.processPayment(transactionId, status), {
      method: 'POST',
    }),
}

/**
 * Backend `/api/live` cavabını UI modelinə çevirir.
 * Backend əlçatmazsa saxta rəqəm göstərmirik — dürüst offline vəziyyəti qaytarırıq.
 */
export async function getLiveStatus() {
  try {
    const data = await api.getLive()
    return {
      count: Number(data?.onIce) || 0,
      open: Boolean(data?.iceActive),
      updatedAt: data?.updatedAt || null,
      source: data?.source || null,
      offline: false,
    }
  } catch {
    return { count: 0, open: false, offline: true }
  }
}

export { request, BASE_URL }
