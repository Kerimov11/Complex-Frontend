import { request } from '../../api/client'

function query(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  })
  const value = search.toString()
  return value ? `?${value}` : ''
}

export const adminApi = {
  getDashboard: (date) =>
    request(`/api/admin/dashboard${query({ date })}`),

  downloadDashboardCsv: async (date) => {
    const raw = localStorage.getItem('ha_auth')
    const token = raw ? JSON.parse(raw)?.token : ''
    const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')
    const res = await fetch(`${base}/api/admin/dashboard/export${query({ date })}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('Hesabat faylı yüklənə bilmədi.')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `arena-hesabat-${date || 'bugun'}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  },

  getFeedbacks: (params = {}) =>
    request(`/api/admin/feedbacks${query(params)}`),
  replyFeedback: (id, reply) =>
    request(`/api/admin/feedbacks/${id}/reply`, {
      method: 'POST',
      body: { reply },
    }),
  deleteFeedback: (id) =>
    request(`/api/admin/feedbacks/${id}`, { method: 'DELETE' }),

  getAuditLogs: (params = {}) =>
    request(`/api/admin/audit-logs${query(params)}`),

  getPromoCodes: () => request('/api/admin/promo-codes'),
  createPromoCode: (payload) =>
    request('/api/admin/promo-codes', { method: 'POST', body: payload }),
  setPromoCodeActive: (id, active) =>
    request(`/api/admin/promo-codes/${id}/active`, {
      method: 'PATCH',
      body: { active },
    }),
  deletePromoCode: (id) =>
    request(`/api/admin/promo-codes/${id}`, { method: 'DELETE' }),

  getStaff: (search) => request(`/api/admin/staff${query({ q: search })}`),
  createStaffMember: (payload) =>
    request('/api/admin/staff/create', { method: 'POST', body: payload }),
  updateStaffRole: (id, role) =>
    request(`/api/admin/staff/${id}/role`, {
      method: 'PUT',
      body: { role },
    }),
  updateStaffMember: (id, payload) =>
    request(`/api/admin/staff/${id}`, {
      method: 'PUT',
      body: payload,
    }),
  deleteStaffMember: (id) =>
    request(`/api/admin/staff/${id}`, {
      method: 'DELETE',
    }),

  getSessions: () => request('/api/admin/sessions'),
  getSessionsByDate: (date) =>
    request(`/api/admin/sessions/date/${encodeURIComponent(date)}`),
  createSession: (payload) =>
    request('/api/admin/sessions', { method: 'POST', body: payload }),
  updateSession: (id, payload) =>
    request(`/api/admin/sessions/${id}`, { method: 'PUT', body: payload }),
  blockSession: (id, reason) =>
    request(`/api/admin/sessions/${id}/block${query({ reason })}`, {
      method: 'POST',
    }),
  unblockSession: (id) =>
    request(`/api/admin/sessions/${id}/unblock`, { method: 'POST' }),
  deleteSession: (id) =>
    request(`/api/admin/sessions/${id}`, { method: 'DELETE' }),

  getSkates: () => request('/api/admin/skates'),
  createSkate: (payload) =>
    request('/api/admin/skates', { method: 'POST', body: payload }),
  updateSkateStock: (id, payload) =>
    request(`/api/admin/skates/${id}`, { method: 'PUT', body: payload }),
  restockSkate: (id, quantity) =>
    request(`/api/admin/skates/${id}/restock${query({ quantity })}`, {
      method: 'POST',
    }),
  writeOffSkate: (id, quantity) =>
    request(`/api/admin/skates/${id}/write-off${query({ quantity })}`, {
      method: 'POST',
    }),
  deleteSkate: (id) =>
    request(`/api/admin/skates/${id}`, { method: 'DELETE' }),

  sellPos: (payload) =>
    request('/api/admin/pos/sales', { method: 'POST', body: payload }),
  getPosReport: (date) =>
    request(`/api/admin/pos/report${query({ date })}`),
  getPosSales: (date) => request(`/api/admin/pos/sales${query({ date })}`),

  verifyCode: (code) =>
    request('/api/verification/scan', {
      method: 'POST',
      body: { code },
    }),
  // Kassada ilk skan vəziyyəti dəyişir (bilet "kassada təsdiqlənir") — ona görə POST.
  lookupCode: (code) =>
    request(`/api/verification/lookup${query({ code })}`, { method: 'POST' }),
  handoverCode: (code) =>
    request('/api/verification/handover', {
      method: 'POST',
      body: { code },
    }),
  getActiveGuests: () => request('/api/verification/active'),

  getPayments: (status) => request(`/api/payments${query({ status })}`),
  processPayment: (transactionId, status) =>
    request(
      `/api/payments/process/${encodeURIComponent(transactionId)}${query({
        status,
      })}`,
      { method: 'POST' }
    ),
}

export default adminApi
