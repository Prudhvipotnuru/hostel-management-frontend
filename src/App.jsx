import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router'
import AppLayout from './layouts/AppLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ResidentsPage from './pages/ResidentsPage.jsx'
import ResidentDetailPage from './pages/ResidentDetailPage.jsx'
import RoomsPage from './pages/RoomsPage.jsx'
import RoomSettingsPage from './pages/RoomSettingsPage.jsx'
import RentPage from './pages/RentPage.jsx'
import DepositsPage from './pages/DepositsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import HelpPage from './pages/HelpPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import ReportsPage from './pages/ReportsPage.jsx'
import { RequireFeature } from './components/RequireFeature.jsx'
import LoginPage from './pages/LoginPage.jsx'
import CreateHostelPage from './pages/CreateHostelPage.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { HostelProvider, useHostels } from './context/HostelContext.jsx'
import { LanguageProvider, useT } from './i18n/LanguageContext.jsx'

function LoadingScreen() {
  const t = useT()
  return (
    <div className="min-h-screen min-h-dvh flex flex-col items-center justify-center text-[#748075] text-[19px]">
      <span className="w-[25px] h-[25px] border-2 border-[#dce6da] [border-top-color:#4d7754] rounded-[50%] [animation:spin_0.8s_linear_infinite]" />
      <p>{t('login.preparing')}</p>
    </div>
  )
}

function PrivateLayout() {
  const { owner, ready } = useAuth()
  const { hostels, loading } = useHostels()
  const location = useLocation()
  if (!ready || (owner && loading)) return <LoadingScreen />
  if (!owner) return <Navigate to="/welcome" replace />
  if (hostels.length === 0 && location.pathname !== '/hostels/new')
    return <Navigate to="/hostels/new" replace />
  return <AppLayout />
}

function LoginRoute() {
  const { owner, ready } = useAuth()
  if (!ready) return <LoadingScreen />
  if (owner) return <Navigate to="/" replace />
  return <LoginPage />
}

const router = createBrowserRouter([
  { path: '/welcome', element: <LandingPage /> },
  { path: '/login', element: <LoginRoute /> },
  {
    path: '/',
    element: <PrivateLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'hostels/new', element: <CreateHostelPage /> },
      { path: 'residents', element: <ResidentsPage /> },
      { path: 'residents/:residentId', element: <ResidentDetailPage /> },
      { path: 'rooms', element: <RoomsPage /> },
      { path: 'rooms/:id/settings', element: <RoomSettingsPage /> },
      { path: 'rent', element: <RentPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'help', element: <HelpPage /> },
      { path: 'reports', element: <ReportsPage /> },
      {
        path: 'deposits',
        element: (
          <RequireFeature feature="SECURITY_DEPOSITS">
            <DepositsPage />
          </RequireFeature>
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <HostelProvider>
          <RouterProvider router={router} />
        </HostelProvider>
      </AuthProvider>
    </LanguageProvider>
  )
}
