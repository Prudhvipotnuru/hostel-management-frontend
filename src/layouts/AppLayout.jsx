import { NavLink, Outlet } from 'react-router'
import { useState } from 'react'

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

  return (
    <div className="app-shell min-h-screen bg-[#f6f7f5] text-[#202a24]">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark">s</div>
          <div><span className="brand-name">staywise</span><span className="brand-caption">HOSTEL MANAGER</span></div>
          <button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation">×</button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <button className="hostel-switcher" aria-label="Current hostel: Greenview Residency">
          <span className="hostel-monogram">G</span>
          <span className="hostel-name-wrap"><strong>Greenview Residency</strong><small>Bengaluru, Karnataka</small></span>
          <Icon name="chevron" size={16} />
        </button>

        <div className="nav-section-label">MANAGE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon name={icon} /><span>{label}</span>
              {label === 'Rent & payments' && <span className="nav-count">3</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">?</div><div><strong>Need a hand?</strong><span>Visit the help center</span></div><Icon name="arrow" size={15} /></div>
          <button className="profile-button"><span className="avatar">A</span><span className="profile-copy"><strong>Arjun Mehta</strong><small>Hostel owner</small></span><Icon name="dots" size={18} /></button>
        </div>
      </aside>
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation overlay" />}

      <main className="main-panel">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumb"><span>Greenview Residency</span><b>/</b><strong>Overview</strong></div>
          <div className="topbar-actions">
            <button className="icon-button search-button" aria-label="Search"><Icon name="search" /></button>
            <button className="icon-button notification-button" aria-label="Notifications"><Icon name="bell" /><i /></button>
            <span className="topbar-divider" />
            <span className="today-label">Tuesday, 15 December 2026</span>
          </div>
        </header>
        <div className="preview-ribbon"><span className="preview-dot" />Preview workspace <span>·</span> Sample figures and names are illustrative; no backend is connected yet.</div>
        <Outlet />
        <footer className="app-footer"><span>Staywise <span className="footer-dot">·</span> Hostel operations, made clearer.</span><span>Help center <b>·</b> Feedback</span></footer>
      </main>
    </div>
  )
}
