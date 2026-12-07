import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BookingWizard from './BookingWizard'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: {
    getSessionsByDate: vi.fn(),
    getSkates: vi.fn(),
    getSkatesBySession: vi.fn(),
    calculateDiscount: vi.fn(),
  },
}))
const AUTH = vi.hoisted(() => ({
    user: { username: 'demo', userId: 1, ageVerified: true, isAdult: true, identityConfirmed: true },
    isAuthenticated: true,
    isCustomer: true,
    openAuth: () => {},
    verifyAge: () => {},
    verifyIdentity: () => {},
}))
vi.mock('../../auth/AuthContext', () => ({ useAuth: () => AUTH }))

const baseQuote = {
  originalPrice: 20,
  discountAmount: 0,
  finalPrice: 20,
  appliedDiscountType: 'NONE',
  unitPrice: 20,
  quantity: 1,
  freeTickets: 0,
  dayType: 'weekday',
  lines: [{ label: 'Standart vahid qiymət', quantity: 1, unitPrice: 20, total: 20 }],
  notes: [],
}

const promoQuote = {
  ...baseQuote,
  discountAmount: 4,
  finalPrice: 16,
  unitPrice: 16,
  appliedDiscountType: 'PROMO',
  appliedDiscountLabel: 'Promo kod YAY20 — 20% endirim',
  promoCode: 'YAY20',
  promoApplied: true,
  lines: [
    { label: 'Standart giriş', quantity: 1, unitPrice: 20, total: 20 },
    { label: 'Promo kod endirimi (YAY20)', quantity: 1, unitPrice: -4, total: -4 },
  ],
}

function renderWizard() {
  return render(
    <MemoryRouter>
      <BookingWizard />
    </MemoryRouter>
  )
}

describe('BookingWizard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getSessionsByDate.mockResolvedValue([
      { id: 5, startTime: '00:00:00', endTime: '23:59:00', availableTickets: 100, maxTicketLimit: 100 },
    ])
    const skates = [{ id: 14, size: 42, displaySize: '42', availableQuantity: 5, totalQuantity: 5 }]
    api.getSkates.mockResolvedValue(skates)
    api.getSkatesBySession.mockResolvedValue(skates)
    api.calculateDiscount.mockImplementation((payload) =>
      Promise.resolve(payload.promoCode === 'YAY20' ? promoQuote : baseQuote)
    )
  })

  it('renders the participants, discounts and order summary sections', async () => {
    renderWizard()

    expect(await screen.findByText('Sifariş yekunu')).toBeInTheDocument()
    expect(screen.getByText('Sosial güzəşt hüququnuz var?')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ad və soyad yazın')).toBeInTheDocument()
    await waitFor(() => expect(api.calculateDiscount).toHaveBeenCalled())
  })

  it('applies a promo code and shows the discounted total', async () => {
    const user = userEvent.setup()
    renderWizard()
    await waitFor(() => expect(api.calculateDiscount).toHaveBeenCalled())

    await user.type(screen.getByPlaceholderText('Promo kodu daxil edin'), 'yay20')
    await user.click(screen.getByRole('button', { name: 'Tətbiq et' }))

    expect(await screen.findByText('Tətbiq olundu')).toBeInTheDocument()
    expect(api.calculateDiscount).toHaveBeenCalledWith(expect.objectContaining({ promoCode: 'YAY20' }))
    // Ödəniləcək məbləğ (vahid qiymət də 16 AZN-dir, ona görə hamısı yoxlanılır).
    expect((await screen.findAllByText('16 AZN')).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Promo kod endirimi (YAY20) × 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ödəniş et və bilet al' })).toBeInTheDocument()
  })

  it('shows the server reason when a promo code is rejected', async () => {
    const user = userEvent.setup()
    api.calculateDiscount.mockImplementation((payload) =>
      payload.promoCode
        ? Promise.reject(new Error('Promo kod tapılmadı və ya aktiv deyil.'))
        : Promise.resolve(baseQuote)
    )
    renderWizard()
    await waitFor(() => expect(api.calculateDiscount).toHaveBeenCalled())

    await user.type(screen.getByPlaceholderText('Promo kodu daxil edin'), 'nope')
    await user.click(screen.getByRole('button', { name: 'Tətbiq et' }))

    expect(await screen.findByText('Promo kod tapılmadı və ya aktiv deyil.')).toBeInTheDocument()
    expect(screen.queryByText('Tətbiq olundu')).not.toBeInTheDocument()
  })
})
