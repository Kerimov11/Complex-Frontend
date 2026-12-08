import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Snowfall from './components/Snowfall'
import AppHeader, { isStaffArea } from './components/AppHeader'
import Footer from './components/Footer'
import AuthModal from './components/AuthModal'
import ErrorBoundary from './components/ErrorBoundary'
import ServerWakeBanner from './components/ServerWakeBanner'
import HomePage from './pages/HomePage'
import ProtectedRoute from './routes/ProtectedRoute'
import { useAuth } from './auth/AuthContext'
import { staffHomePath } from './utils/staffRoutes'
import { pageTitleFor } from './utils/pageTitle'

// Hər səhifə ayrıca fayl (chunk) kimi yüklənir: müştəri admin/könüllü panel kodunu yükləmir.
const PricingPage = lazy(() => import('./pages/PricingPage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const LivePage = lazy(() => import('./pages/LivePage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const RulesPage = lazy(() => import('./pages/RulesPage'))
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const StaffManagementPage = lazy(() => import('./pages/admin/StaffManagementPage'))
const SkateInventoryPage = lazy(() => import('./pages/admin/SkateInventoryPage'))
const CashierPosPage = lazy(() => import('./pages/admin/CashierPosPage'))
const VerificationPage = lazy(() => import('./pages/admin/VerificationPage'))
const CashierVerificationPage = lazy(() => import('./pages/admin/CashierVerificationPage'))
const IdentityVerificationsPage = lazy(() => import('./pages/admin/IdentityVerificationsPage'))
const ActiveGuestsPage = lazy(() => import('./pages/admin/ActiveGuestsPage'))
const FinancePage = lazy(() => import('./pages/admin/FinancePage'))
const AdminFeedbacksPage = lazy(() => import('./pages/admin/AdminFeedbacksPage'))
const AuditLogsPage = lazy(() => import('./pages/admin/AuditLogsPage'))
const PromoCodesPage = lazy(() => import('./pages/admin/PromoCodesPage'))
const VolunteerReservationsPage = lazy(() => import('./pages/volunteer/VolunteerReservationsPage'))
const VolunteerInventoryPage = lazy(() => import('./pages/volunteer/VolunteerInventoryPage'))
const VolunteerShiftsPage = lazy(() => import('./pages/volunteer/VolunteerShiftsPage'))
const ShiftOverviewPage = lazy(() => import('./pages/coordinator/ShiftOverviewPage'))
const ShiftSlotPlannerPage = lazy(() => import('./pages/coordinator/ShiftSlotPlannerPage'))
const MyTicketsPage = lazy(() => import('./pages/user/MyTicketsPage'))
const AccountPage = lazy(() => import('./pages/user/AccountPage'))

function PageFallback() {
  return (
    <div className="grid min-h-[50vh] place-items-center px-4 text-sm text-frost/60" role="status">
      Yüklənir…
    </div>
  )
}

const ADMIN = ['ROLE_ADMIN']
const COORD = ['ROLE_ADMIN', 'ROLE_COORDINATOR']
const OVERVIEW = ['ROLE_ADMIN', 'ROLE_COORDINATOR']
const STAFF = [
  'ROLE_ADMIN',
  'ROLE_COORDINATOR',
  'ROLE_CASHIER',
  'ROLE_VOLUNTEER',
]
const VOLUNTEER_STAFF = ['ROLE_ADMIN', 'ROLE_COORDINATOR', 'ROLE_VOLUNTEER']
const POS = ['ROLE_ADMIN', 'ROLE_CASHIER']
const IDENTITY_REVIEW = ['ROLE_ADMIN', 'ROLE_COORDINATOR', 'ROLE_CASHIER']
const VERIFY = ['ROLE_ADMIN', 'ROLE_COORDINATOR', 'ROLE_VOLUNTEER']

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.title = pageTitleFor(pathname)
  }, [pathname])
  return null
}

function StaffHome() {
  const { isAdmin, isCoordinator, isCashier } = useAuth()
  if (isAdmin) return <AdminDashboardPage />
  if (isCoordinator) return <Navigate to="/admin/shifts" replace />
  if (isCashier) return <Navigate to="/admin/pos" replace />
  return <Navigate to="/volunteer/reservations" replace />
}

export default function App() {
  const { pathname } = useLocation()
  const { isAuthenticated, isStaff, isAdmin, isCoordinator, isCashier, isVolunteer } = useAuth()
  const showPublicFooter = !(isStaff && isStaffArea(pathname))

  // Daxil olmuş müştərinin "Biletlərim" kodu boş vaxtda əvvəlcədən yüklənir (service worker onu keşləyir):
  // arena girişində internet zəif olanda da səhifə və QR biletlər açılır.
  useEffect(() => {
    if (!isAuthenticated || isStaff) return undefined
    const warm = () => {
      import('./pages/user/MyTicketsPage').catch(() => {})
    }
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(warm, { timeout: 5000 })
      return () => window.cancelIdleCallback(handle)
    }
    const timer = setTimeout(warm, 3000)
    return () => clearTimeout(timer)
  }, [isAuthenticated, isStaff])

  // Staff accounts are confined to their management panels and their account page. Any other public route
  // redirects to the role-specific panel home.
  if (isStaff && !isStaffArea(pathname)) {
    return (
      <Navigate
        to={staffHomePath({ isAdmin, isCoordinator, isCashier, isVolunteer })}
        replace
      />
    )
  }

  return (
    <div className="relative min-h-dvh">
      <ScrollToTop />
      <Snowfall />
      <AppHeader />
      <main className="relative z-10">
        <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/qiymetler" element={<PricingPage />} />
          <Route path="/bilet" element={<BookingPage />} />
          <Route path="/canli" element={<LivePage />} />
          <Route
            path="/biletlerim"
            element={
              <ProtectedRoute>
                <MyTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hesabim"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route path="/haqqimizda" element={<AboutPage />} />
          <Route path="/fealiyyetler" element={<ActivitiesPage />} />
          <Route path="/elaqe" element={<ContactPage />} />
          <Route path="/qaydalar" element={<RulesPage />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={STAFF}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={
                <ProtectedRoute roles={STAFF}>
                  <StaffHome />
                </ProtectedRoute>
              }
            />
            <Route
              path="staff"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <StaffManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="shifts"
              element={
                <ProtectedRoute roles={OVERVIEW}>
                  <ShiftOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="shift-slots"
              element={
                <ProtectedRoute roles={COORD}>
                  <ShiftSlotPlannerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="sessions"
              element={<Navigate to="/admin" replace />}
            />
            <Route
              path="skates"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <SkateInventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="finance"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <FinancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="feedbacks"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <AdminFeedbacksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit-logs"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="promo-codes"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <PromoCodesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="payments"
              element={
                <ProtectedRoute roles={ADMIN}>
                  <Navigate to="/admin/finance" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="pos"
              element={
                <ProtectedRoute roles={POS}>
                  <CashierPosPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="verification"
              element={
                <ProtectedRoute roles={VERIFY}>
                  <VerificationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="cashier-verification"
              element={
                <ProtectedRoute roles={VERIFY}>
                  <CashierVerificationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="identity-verifications"
              element={
                <ProtectedRoute roles={IDENTITY_REVIEW}>
                  <IdentityVerificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="active"
              element={
                <ProtectedRoute roles={STAFF}>
                  <ActiveGuestsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<StaffHome />} />
          </Route>

          <Route
            path="/volunteer"
            element={
              <ProtectedRoute roles={VOLUNTEER_STAFF}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="reservations" replace />} />
            <Route
              path="reservations"
              element={
                <ProtectedRoute roles={VOLUNTEER_STAFF}>
                  <VolunteerReservationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventory"
              element={
                <ProtectedRoute roles={VOLUNTEER_STAFF}>
                  <VolunteerInventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="shifts"
              element={
                <ProtectedRoute roles={VOLUNTEER_STAFF}>
                  <VolunteerShiftsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="verification"
              element={
                <ProtectedRoute roles={VERIFY}>
                  <VerificationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="cashier-verification"
              element={
                <ProtectedRoute roles={VERIFY}>
                  <CashierVerificationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="identity-verifications"
              element={
                <ProtectedRoute roles={IDENTITY_REVIEW}>
                  <IdentityVerificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="active"
              element={
                <ProtectedRoute roles={STAFF}>
                  <ActiveGuestsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="reservations" replace />} />
          </Route>

          <Route
            path="*"
            element={
              isStaff ? (
                <Navigate
                  to={staffHomePath({
                    isAdmin,
                    isCoordinator,
                    isCashier,
                    isVolunteer,
                  })}
                  replace
                />
              ) : (
                <HomePage />
              )
            }
          />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      {showPublicFooter && (
        <Footer />
      )}
      <AuthModal />
      <ServerWakeBanner />
    </div>
  )
}
