import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MyTicketsPage from './MyTicketsPage'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: {
    getMyTickets: vi.fn(),
    refundTicket: vi.fn(),
    activateTicket: vi.fn(),
    returnTicketSkates: vi.fn(),
  },
}))
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ user: { username: 'demo' } }),
}))
vi.mock('../../utils/realtime', () => ({
  useRealtimeEvents: () => {},
}))

function ticket(overrides = {}) {
  return {
    id: 1,
    ticketCode: 'SAV-TST-0001',
    qrCode: 'SAV-TST-0001',
    source: 'BOOKING',
    status: 'ACTIVE',
    statusLabel: 'Aktiv',
    purchaseDate: '2026-12-08T10:00:00',
    sessionDate: '2026-12-09',
    durationMinutes: 60,
    participantCount: 1,
    skateSizes: ['42'],
    activationCount: 0,
    maxActivations: 2,
    canActivate: false,
    canRefund: true,
    refundDeadline: null,
    paidAmount: 20,
    refunded: false,
    ...overrides,
  }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <MyTicketsPage />
    </MemoryRouter>
  )
}

function articleFor(code) {
  return screen.getByText(code).closest('article')
}

describe('MyTicketsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('ha_auth', JSON.stringify({ token: 'jwt', username: 'demo' }))
  })

  it('refunds a ticket after confirmation and reloads the list', async () => {
    const user = userEvent.setup()
    api.getMyTickets
      .mockResolvedValueOnce([ticket()])
      .mockResolvedValue([
        ticket({ status: 'CANCELLED', statusLabel: 'Geri qaytarılıb', canRefund: false, refunded: true }),
      ])
    api.refundTicket.mockResolvedValue({
      message: 'Bilet ləğv edildi və 20.00 AZN ödəniş geri qaytarıldı.',
    })

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Bileti geri qaytar' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('20.00 AZN')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Bəli, geri qaytar' }))

    expect(api.refundTicket).toHaveBeenCalledWith('SAV-TST-0001')
    expect(
      await screen.findByText('Bilet ləğv edildi və 20.00 AZN ödəniş geri qaytarıldı.')
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('keeps the dialog open and shows the reason when the refund is rejected', async () => {
    const user = userEvent.setup()
    api.getMyTickets.mockResolvedValue([ticket()])
    api.refundTicket.mockRejectedValue(
      new Error('Buza girişdən 10 dəqiqə keçdiyi üçün bu bileti geri qaytarmaq mümkün deyil.')
    )

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Bileti geri qaytar' }))
    await user.click(screen.getByRole('button', { name: 'Bəli, geri qaytar' }))

    const dialog = screen.getByRole('dialog')
    expect(
      await within(dialog).findByText(/10 dəqiqə keçdiyi üçün/)
    ).toBeInTheDocument()
  })

  it('closes the refund dialog with Escape and focuses the safe button', async () => {
    const user = userEvent.setup()
    api.getMyTickets.mockResolvedValue([ticket()])

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Bileti geri qaytar' }))
    expect(screen.getByRole('dialog', { name: 'Bileti geri qaytar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vaz keç' })).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.refundTicket).not.toHaveBeenCalled()
  })

  it('does not offer a refund when the server says it is no longer possible', async () => {
    api.getMyTickets.mockResolvedValue([ticket({ canRefund: false })])

    renderPage()
    await screen.findByText('SAV-TST-0001')
    expect(screen.queryByRole('button', { name: 'Bileti geri qaytar' })).not.toBeInTheDocument()
  })

  it('shows the cached tickets with an offline banner when the server is unreachable', async () => {
    localStorage.setItem(
      'ha_tickets_cache',
      JSON.stringify({ username: 'demo', savedAt: Date.now(), tickets: [ticket()] })
    )
    api.getMyTickets.mockRejectedValue(Object.assign(new Error('Sistemlə əlaqə yoxdur.'), { status: 0 }))

    renderPage()

    expect(await screen.findByText('Oflayn rejimdəsiniz.')).toBeInTheDocument()
    expect(screen.getByText('SAV-TST-0001')).toBeInTheDocument()
    // Oflayn ikən geri qaytarma təklif olunmur.
    expect(screen.queryByRole('button', { name: 'Bileti geri qaytar' })).not.toBeInTheDocument()
  })

  it('shows the saved tickets immediately and replaces them when the server answers', async () => {
    localStorage.setItem(
      'ha_tickets_cache',
      JSON.stringify({ username: 'demo', savedAt: Date.now(), tickets: [ticket({ ticketCode: 'SAV-OLD-0001' })] })
    )
    let answer
    api.getMyTickets.mockReturnValue(new Promise((resolve) => { answer = resolve }))

    renderPage()

    // server hələ cavab verməyib, amma köhnə siyahı artıq görünür
    expect(await screen.findByText('SAV-OLD-0001')).toBeInTheDocument()
    expect(screen.queryByText('Biletlər yüklənir…')).not.toBeInTheDocument()

    answer([ticket({ ticketCode: 'SAV-NEW-0002' })])
    expect(await screen.findByText('SAV-NEW-0002')).toBeInTheDocument()
    expect(screen.queryByText('SAV-OLD-0001')).not.toBeInTheDocument()
  })

  it('shows an error instead of stale data when there is no offline copy', async () => {
    api.getMyTickets.mockRejectedValue(Object.assign(new Error('Sistemlə əlaqə yoxdur.'), { status: 0 }))

    renderPage()

    expect(await screen.findByText('Sistemlə əlaqə yoxdur.')).toBeInTheDocument()
    expect(screen.queryByText('Oflayn rejimdəsiniz.')).not.toBeInTheDocument()
  })

  it('renders a refunded ticket without export buttons or review hints', async () => {
    const user = userEvent.setup()
    api.getMyTickets.mockResolvedValue([
      ticket({
        status: 'CANCELLED',
        statusLabel: 'Geri qaytarılıb',
        canRefund: false,
        refunded: true,
        identityReviewStatus: 'PENDING_REVIEW',
      }),
    ])

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Keçmiş biletlər' }))

    const card = articleFor('SAV-TST-0001')
    expect(within(card).getByText('Ödəniş geri qaytarılıb')).toBeInTheDocument()
    expect(within(card).queryByText('📄 PDF')).not.toBeInTheDocument()
    expect(within(card).queryByText(/Təsdiq gözləyir/)).not.toBeInTheDocument()
  })
})
