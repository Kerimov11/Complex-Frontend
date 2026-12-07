import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PromoCodesPage from './PromoCodesPage'
import { adminApi } from '../../services/api/adminApi'

vi.mock('../../services/api/adminApi', () => ({
  adminApi: {
    getPromoCodes: vi.fn(),
    createPromoCode: vi.fn(),
    setPromoCodeActive: vi.fn(),
    deletePromoCode: vi.fn(),
  },
}))

const existing = {
  id: 1,
  code: 'YAY20',
  type: 'PERCENT',
  discountValue: 20,
  maxUses: 50,
  maxUsesPerUser: 1,
  active: true,
  status: 'ACTIVE',
  usedCount: 3,
  totalDiscountGiven: 12,
}

describe('PromoCodesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    adminApi.getPromoCodes.mockResolvedValue([existing])
  })

  it('lists codes with usage and status', async () => {
    render(<PromoCodesPage />)

    expect(await screen.findByText('YAY20')).toBeInTheDocument()
    expect(screen.getByText('3 / 50')).toBeInTheDocument()
    expect(screen.getAllByText('Aktiv').length).toBeGreaterThan(0)
  })

  it('creates a code with the entered values (code upper-cased, empty limit = unlimited)', async () => {
    const user = userEvent.setup()
    adminApi.createPromoCode.mockResolvedValue({ ...existing, id: 2, code: 'QIS10', discountValue: 10 })
    render(<PromoCodesPage />)
    await screen.findByText('YAY20')

    await user.type(screen.getByLabelText('Kod'), 'qis10')
    await user.type(screen.getByLabelText('Faiz (1-100)'), '10')
    await user.click(screen.getByRole('button', { name: 'Promo kod yarat' }))

    expect(adminApi.createPromoCode).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'QIS10',
        type: 'PERCENT',
        discountValue: 10,
        maxUses: null,
        maxUsesPerUser: 1,
      })
    )
    expect(await screen.findByText('Promo kod yaradıldı: QIS10')).toBeInTheDocument()
  })

  it('rejects a percentage above 100 without calling the server', async () => {
    const user = userEvent.setup()
    render(<PromoCodesPage />)
    await screen.findByText('YAY20')

    await user.type(screen.getByLabelText('Faiz (1-100)'), '150')
    await user.click(screen.getByRole('button', { name: 'Promo kod yarat' }))

    expect(await screen.findByText('Faiz 100-dən çox ola bilməz.')).toBeInTheDocument()
    expect(adminApi.createPromoCode).not.toHaveBeenCalled()
  })

  it('deactivates a code', async () => {
    const user = userEvent.setup()
    adminApi.setPromoCodeActive.mockResolvedValue({ ...existing, active: false, status: 'DISABLED' })
    render(<PromoCodesPage />)

    await user.click(await screen.findByRole('button', { name: 'Deaktiv et' }))

    expect(adminApi.setPromoCodeActive).toHaveBeenCalledWith(1, false)
    expect(await screen.findByText('YAY20 deaktiv edildi.')).toBeInTheDocument()
  })
})
