import { Navigate, Route, Routes, useLocation } from 'react-router'
import AppLayout from './layouts/AppLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ResidentsPage from './pages/ResidentsPage.jsx'
import RoomsPage from './pages/RoomsPage.jsx'
import RentPage from './pages/RentPage.jsx'
import DepositsPage from './pages/DepositsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import CreateHostelPage from './pages/CreateHostelPage.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { HostelProvider, useHostels } from './context/HostelContext.jsx'

function LoadingScreen() {
  return <div className="screen-center"><span className="loading-spinner"/><p>Preparing your workspace…</p></div>
}

function PrivateLayout() {
  const { owner, ready } = useAuth()
  const { hostels, loading } = useHostels()
  const location = useLocation()
  if (!ready || (owner && loading)) return <LoadingScreen />
  if (!owner) return <Navigate to="/login" replace />
  if (hostels.length === 0 && location.pathname !== '/hostels/new') return <Navigate to="/hostels/new" replace />
  return <AppLayout />
}

function LoginRoute() {
  const { owner, ready } = useAuth()
  if (!ready) return <LoadingScreen />
  if (owner) return <Navigate to="/" replace />
  return <LoginPage />
}

export default function App() {
  return (
    <AuthProvider>
      <HostelProvider>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<PrivateLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="hostels/new" element={<CreateHostelPage />} />
            <Route path="residents" element={<ResidentsPage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="rent" element={<RentPage />} />
            <Route path="deposits" element={<DepositsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HostelProvider>
    </AuthProvider>
  )
}
