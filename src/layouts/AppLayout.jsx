import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useHostels } from '../context/HostelContext.jsx'

const navigation = [
  { to: '/', label: 'Overview', icon: 'grid', end: true },
  { to: '/residents', label: 'Residents', icon: 'people' },
  { to: '/rooms', label: 'Rooms & beds', icon: 'bed' },
  { to: '/rent', label: 'Rent & payments', icon: 'receipt' },
  { to: '/deposits', label: 'Security deposits', icon: 'safe' },
]

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { owner, logout } = useAuth()
  const { hostels, selectedHostel, selectHostel } = useHostels()
  const location = useLocation()
  const navigate = useNavigate()
  const title =
    navigation.find((item) => item.to === location.pathname)?.label ||
    (location.pathname === '/hostels/new' ? 'New hostel' : 'Overview')
  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  async function signOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell min-h-screen bg-[#f6f7f5] text-[#202a24]">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark">s</div>
          <div>
            <span className="brand-name">staywise</span>
            <span className="brand-caption">HOSTEL MANAGER</span>
          </div>
          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <div className="hostel-switcher-wrap">
          <span className="hostel-monogram">
            {selectedHostel?.name?.[0]?.toUpperCase() || '+'}
          </span>
          <select
            className="hostel-select"
            aria-label="Select hostel"
            value={selectedHostel?.id || ''}
            onChange={(event) =>
              selectHostel(hostels.find((item) => item.id === event.target.value))
            }
          >
            {!selectedHostel && <option value="">Choose hostel</option>}
            {hostels.map((hostel) => (
              <option key={hostel.id} value={hostel.id}>
                {hostel.name}
              </option>
            ))}
          </select>
          <Link
            className="add-hostel-link"
            to="/hostels/new"
            title="Create another hostel"
          >
            <Icon name="plus" size={15} />
          </Link>
        </div>

        <div className="nav-section-label">MANAGE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <div>
              <strong>Need a hand?</strong>
              <span>Visit the help center</span>
            </div>
            <Icon name="arrow" size={15} />
          </div>
          <button className="profile-button" onClick={signOut} title="Sign out">
            <span className="avatar">{owner?.fullName?.[0]?.toUpperCase() || 'O'}</span>
            <span className="profile-copy">
              <strong>{owner?.fullName || 'Hostel owner'}</strong>
              <small>Sign out</small>
            </span>
            <Icon name="dots" size={18} />
          </button>
        </div>
      </aside>
      {menuOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      <main className="main-panel">
        <header className="topbar">
          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>
          <div className="breadcrumb">
            <span>{selectedHostel?.name || 'Hostel setup'}</span>
            <b>/</b>
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="today-label">{today}</span>
          </div>
        </header>
        <Outlet />
        <footer className="app-footer">
          <span>
            Staywise <span className="footer-dot">·</span> Hostel operations, made
            clearer.
          </span>
          <span>
            Help center <b>·</b> Feedback
          </span>
        </footer>
      </main>
    </div>
  )
}
