import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AccountPage from './AccountPage'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: {
    getCustomerProfile: vi.fn(),
    getMyFeedbacks: vi.fn(),
    getMyTickets: vi.fn(),
    updateCustomerProfile: vi.fn(),
    changeCustomerPassword: vi.fn(),
    createFeedback: vi.fn(),
  },
}))
// Real AuthContext kimi sabit obyekt: hər render-də yeni funksiya qaytarsaq effektlər sonsuz təkrarlanar.
const AUTH = vi.hoisted(() => ({
    user: { username: 'demo', userId: 1 },
    isStaff: false,
    isAdmin: false,
    isCoordinator: false,
    isCashier: false,
    isVolunteer: false,
    updateVerification: () => {},
    verifyIdentity: () => {},
    logout: () => {},
}))
vi.mock('../../auth/AuthContext', () => ({ useAuth: () => AUTH }))
vi.mock('../../utils/realtime', () => ({ useRealtimeEvents: () => {} }))

function renderPage() {
  return render(
    <MemoryRouter>
      <AccountPage />
    </MemoryRouter>
  )
}

describe('AccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getCustomerProfile.mockResolvedValue({
      username: 'demo',
      firstName: 'Demo',
      lastName: 'İstifadəçi',
      email: 'demo@example.com',
      phoneNumber: '+994501112233',
      dateOfBirth: '1995-05-05',
    })
    api.getMyFeedbacks.mockResolvedValue([])
    api.getMyTickets.mockResolvedValue([])
  })

  it('shows the profile and opens every tab without crashing', async () => {
    const user = userEvent.setup()
    renderPage()

    // Profil bir neçə dəfə render olunur, ona görə element hər dəfə təzədən axtarılır.
    await waitFor(() => expect(screen.getByDisplayValue('demo@example.com')).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /Bildirişlər/ }))
    await user.click(screen.getByRole('button', { name: /statistika/i }))
    await user.click(screen.getByRole('button', { name: /Geri dönüş/ }))
    expect(screen.getAllByRole('button', { name: /Geri dönüş/ }).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /Şəxsi məlumatlar/ }))
    expect(screen.getByDisplayValue('demo@example.com')).toBeInTheDocument()
  })

  it('keeps the date of birth read-only once it is set', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('1995-05-05')).toBeDisabled())
  })
})
