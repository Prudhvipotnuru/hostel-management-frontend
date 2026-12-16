import { Navigate, Route, Routes } from 'react-router'
import AppLayout from './layouts/AppLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ResidentsPage from './pages/ResidentsPage.jsx'
import RoomsPage from './pages/RoomsPage.jsx'
import RentPage from './pages/RentPage.jsx'
import DepositsPage from './pages/DepositsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="residents" element={<ResidentsPage />} />
        <Route path="rooms" element={<RoomsPage />} />
        <Route path="rent" element={<RentPage />} />
        <Route path="deposits" element={<DepositsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
