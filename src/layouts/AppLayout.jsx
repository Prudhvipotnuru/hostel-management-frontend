import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { useHostels } from '../context/HostelContext.jsx'

const navigation = [
  { to: '/', label: 'Overview', icon: 'grid', end: true },
  { to: '/residents', label: 'Residents', icon: 'people' },
  { to: '/rooms', label: 'Rooms & beds', icon: 'bed' },
  { to: '/rent', label: 'Rent & payments', icon: 'receipt' },
  { to: '/deposits', label: 'Security deposits', icon: 'safe' },
]

function Icon({ name, size = 19 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
    people: <><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M17 11a3.5 3.5 0 0 0 0-7m4 16v-1.5a4 4 0 0 0-3-3.87"/></>,
    bed: <><path d="M3 19v-9m0 5h18v4M3 12h18a2 2 0 0 1 2 2v1H3z"/><path d="M7 12V8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v4"/></>,
    receipt: <><path d="M6 3.5h12a1 1 0 0 1 1 1v16l-3.5-2-3.5 2-3.5-2-3.5 2v-17a1 1 0 0 1 1-1Z"/><path d="M8.5 8h7m-7 4h7m-7 4h3"/></>,
    safe: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M7 5V3h10v2m-6 4h5m-5 4h5m-9-4v4"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
    dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

export { Icon }

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { owner, logout } = useAuth()
  const { hostels, selectedHostel, selectHostel } = useHostels()
  const location = useLocation()
  const navigate = useNavigate()
  const title = navigation.find((item) => item.to === location.pathname)?.label || (location.pathname === '/hostels/new' ? 'New hostel' : 'Overview')
  const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  async function signOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell min-h-screen bg-[#f6f7f5] text-[#202a24]">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark">s</div>
          <div><span className="brand-name">staywise</span><span className="brand-caption">HOSTEL MANAGER</span></div>
          <button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation">×</button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <div className="hostel-switcher-wrap">
          <span className="hostel-monogram">{selectedHostel?.name?.[0]?.toUpperCase() || '+'}</span>
          <select className="hostel-select" aria-label="Select hostel" value={selectedHostel?.id || ''} onChange={(event) => selectHostel(hostels.find((item) => item.id === event.target.value))}>
            {!selectedHostel && <option value="">Choose hostel</option>}
            {hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}
          </select>
          <Link className="add-hostel-link" to="/hostels/new" title="Create another hostel"><Icon name="plus" size={15}/></Link>
        </div>

        <div className="nav-section-label">MANAGE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon name={icon} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">?</div><div><strong>Need a hand?</strong><span>Visit the help center</span></div><Icon name="arrow" size={15} /></div>
          <button className="profile-button" onClick={signOut} title="Sign out"><span className="avatar">{owner?.fullName?.[0]?.toUpperCase() || 'O'}</span><span className="profile-copy"><strong>{owner?.fullName || 'Hostel owner'}</strong><small>Sign out</small></span><Icon name="dots" size={18} /></button>
        </div>
      </aside>
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation overlay" />}

      <main className="main-panel">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumb"><span>{selectedHostel?.name || 'Hostel setup'}</span><b>/</b><strong>{title}</strong></div>
          <div className="topbar-actions">
            <span className="today-label">{today}</span>
          </div>
        </header>
        <Outlet />
        <footer className="app-footer"><span>Staywise <span className="footer-dot">·</span> Hostel operations, made clearer.</span><span>Help center <b>·</b> Feedback</span></footer>
      </main>
    </div>
  )
}
