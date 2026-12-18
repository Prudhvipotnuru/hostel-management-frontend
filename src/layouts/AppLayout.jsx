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
    <div className="min-h-screen bg-[#f6f7f5] text-[#202a24] flex min-h-[100vh] bg-[radial-gradient(ellipse_at_85%_2%,_rgba(215,_236,_218,_0.42),_transparent_31%),_#f4f7f3]">
      <aside
        id="owner-navigation"
        className={`sidebar fixed inset-y-0 left-0 right-auto w-66 bg-[linear-gradient(165deg,_#173d2c_0%,_#123424_64%,_#102d21_100%)] border-r border-r-[#e9ece8] flex flex-col pt-6 px-4 pb-4 z-20 max-[1100px]:w-57.5 max-[760px]:w-[min(310px,_86vw)] max-[760px]:transition-transform max-[760px]:duration-200 border-0 text-[#f2f7f1] shadow-[10px_0_35px_rgba(19,_51,_34,_0.08)] max-[760px]:pt-5.5 max-[760px]:px-4 max-[760px]:pb-[15px] min-[1200px]:w-69 ${menuOpen ? 'max-[760px]:translate-x-0' : 'max-[760px]:-translate-x-full'}`}
      >
        <div className="h-[43px] flex items-center gap-2.5 py-0 px-[7px] mb-7.5">
          <div className="h-[39px] w-[39px] rounded-[13px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-[#fff] grid place-items-center font-serif text-[28px] font-semibold italic leading-[1] shadow-[0_5px_14px_rgba(16,_37,_25,_0.22)]">
            s
          </div>
          <div>
            <span className="block font-serif font-bold text-[23px] tracking-[-0.8px] leading-[1.1] text-[#f7fbf6]">
              staywise
            </span>
            <span className="block text-[#9fbaa7] text-[8px] tracking-[1.8px] font-bold mt-1">
              HOSTEL MANAGER
            </span>
          </div>
          <button
            className="hidden max-[760px]:block max-[760px]:ml-auto max-[760px]:border-0 max-[760px]:bg-transparent max-[760px]:text-[#778078] max-[760px]:text-[23px] max-[760px]:leading-[1] text-[#b7cbbb]"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>

        <div className="text-[9px] font-[750] tracking-[1.5px] text-[#8eaa97] py-0 px-2.5 mb-2.5">
          WORKSPACE
        </div>
        <div className="hostel-switcher-wrap h-[61px] border border-[#e9ece8] bg-[rgba(255,_255,_255,_0.075)] rounded-[12px] flex items-center p-2 gap-2 mb-6.5 border-[rgba(231,_247,_235,_0.15)] shadow-[inset_0_1px_rgba(255,_255,_255,_0.05)]">
          <span className="w-[35px] h-[35px] rounded-[10px] grid place-items-center bg-[#d8ebdc] text-[#27563a] font-serif text-[19px] font-bold [.hostel-switcher-wrap_&]:flex-none">
            {selectedHostel?.name?.[0]?.toUpperCase() || '+'}
          </span>
          <select
            className="flex-1 min-w-0 border-0 bg-transparent text-[#f4faf4] text-[12px] font-[650] outline-none [&_option]:text-[#203629] [&_option]:bg-[#fff]"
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
            className="h-8.5 w-8.5 grid place-items-center rounded-[9px] text-[#d8ebdc] bg-[rgba(255,_255,_255,_0.1)] [text-decoration:none] hover:bg-[rgba(255,_255,_255,_0.18)]"
            to="/hostels/new"
            title="Create another hostel"
          >
            <Icon name="plus" size={15} />
          </Link>
        </div>

        <div className="text-[9px] font-[750] tracking-[1.5px] text-[#8eaa97] py-0 px-2.5 mb-2">
          MANAGE
        </div>
        <nav className="grid gap-[5px]" aria-label="Main navigation">
          {navigation.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `h-11.5 rounded-[10px] flex items-center gap-[11px] py-0 px-[13px] [text-decoration:none] text-[#bfd0c3] text-[12px] font-[550] [transition:background_0.15s,_color_0.15s] hover:bg-[rgba(255,_255,_255,_0.08)] hover:text-[#fff] [&.active]:bg-[linear-gradient(_100deg,_rgba(122,_197,_137,_0.22),_rgba(122,_197,_137,_0.09)_)] [&.active]:text-[#f6fff6] [&.active]:font-[650] [&_svg]:opacity-[0.85] [&.active]:shadow-[inset_3px_0_#81ce90] [&.active_svg]:text-[#9ee2a8] [&.active_svg]:[opacity:1] max-[760px]:[.sidebar_&]:h-12 max-[760px]:[.sidebar_&]:text-[13px] ${isActive ? 'active [.balance-filter-strip_button&]:border-[#3d7d51] [.balance-filter-strip_button&]:bg-[#eaf4eb] [.balance-filter-strip_button&]:text-[#245d38] [.balance-filter-strip_button&]:font-[650] [.balance-filter-strip_button&]:shadow-[0_3px_9px_rgba(51,_112,_67,_0.1)]' : ''}`
              }
            >
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="bg-[rgba(255,_255,_255,_0.065)] border border-[#edf0eb] rounded-[11px] p-3 flex items-center gap-[9px] mt-0 mx-[1px] mb-3.5 [&>div:nth-child(2)]:flex-1 [&_strong]:block [&_span]:block [&_strong]:text-[10px] [&_strong]:font-[650] [&_span]:text-[#a9c0ae] [&_span]:text-[9px] [&_span]:mt-[3px] [&>svg]:text-[#9fc2a6] border-[rgba(230,_245,_233,_0.12)] text-[#f3f8f3] mb-[15px]">
            <div className="w-5.5 h-5.5 rounded-[50%] border border-[#c7d2c6] grid place-items-center text-[#b2d8b8] font-serif text-[14px] border-[rgba(223,_246,_228,_0.45)]">
              ?
            </div>
            <div>
              <strong>Need a hand?</strong>
              <span>Visit the help center</span>
            </div>
            <Icon name="arrow" size={15} />
          </div>
          <button
            className="w-full border-0 border-t border-t-[#edf0ec] bg-transparent pt-3.5 px-[5px] pb-0.5 flex items-center text-left gap-[9px] [&>svg]:text-[#a7bcae] border-[rgba(231,_247,_235,_0.15)] text-[#f2f7f1] pt-[15px]"
            onClick={signOut}
            title="Sign out"
          >
            <span className="w-8 h-8 rounded-[50%] bg-[#d9ebdd] text-[#27563a] grid place-items-center text-[12px] font-bold">
              {owner?.fullName?.[0]?.toUpperCase() || 'O'}
            </span>
            <span className="flex-1 [&_strong]:block [&_small]:block [&_strong]:text-[11px] [&_strong]:font-[650] [&_small]:text-[#a7bcae] [&_small]:text-[10px] [&_small]:mt-[3px]">
              <strong>{owner?.fullName || 'Hostel owner'}</strong>
              <small>Sign out</small>
            </span>
            <Icon name="dots" size={18} />
          </button>
        </div>
      </aside>
      {menuOpen && (
        <button
          className="hidden max-[760px]:block max-[760px]:fixed max-[760px]:inset-0 max-[760px]:border-0 max-[760px]:bg-[#17221955] max-[760px]:z-15 bg-[rgba(14,_35,_23,_0.55)] [backdrop-filter:blur(3px)]"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      <main className="w-[calc(100%_-_264px)] ml-66 min-h-[100vh] flex flex-col max-[1100px]:w-[calc(100%_-_230px)] max-[1100px]:ml-57.5 max-[760px]:w-full max-[760px]:ml-0 min-[1200px]:w-[calc(100%_-_276px)] min-[1200px]:ml-69">
        <header className="h-17 [border-bottom:1px_solid_rgba(222,_232,_224,_0.9)] bg-[rgba(249,_251,_248,_0.82)] flex items-center justify-between py-0 px-[clamp(20px,_4vw,_54px)] sticky [top:0] z-10 [backdrop-filter:blur(16px)] max-[1100px]:py-0 max-[1100px]:px-[25px] max-[760px]:h-15 max-[760px]:py-0 max-[760px]:px-[15px] max-[760px]:justify-start max-[760px]:gap-[13px] shadow-[0_3px_16px_rgba(34,_54,_41,_0.025)]">
          <button
            className="hidden max-[760px]:block max-[760px]:border-0 max-[760px]:[background:none] max-[760px]:text-[#526153] max-[760px]:text-[17px] max-[760px]:p-1"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            aria-controls="owner-navigation"
          >
            ☰
          </button>
          <div className="flex items-center gap-3 text-[12px] [&_span]:text-[#89918a] [&_b]:text-[#cad5cc] [&_b]:font-normal [&_strong]:font-[650] [&_strong]:text-[#27392d] max-[760px]:text-[10px] max-[760px]:flex-1 max-[430px]:gap-1.5 max-[430px]:[&_span]:max-w-25 max-[430px]:[&_span]:overflow-hidden max-[430px]:[&_span]:[text-overflow:ellipsis] max-[430px]:[&_span]:whitespace-nowrap text-[#839087]">
            <span>{selectedHostel?.name || 'Hostel setup'}</span>
            <b>/</b>
            <strong>{title}</strong>
          </div>
          <div className="flex items-center gap-[17px] max-[760px]:gap-[11px] max-[430px]:gap-[7px]">
            <span className="text-[11px] text-[#738278] max-[760px]:hidden">{today}</span>
          </div>
        </header>
        <Outlet />
        <footer className="h-[47px] border-t border-t-[#e9ece8] my-0 mx-[39px] flex justify-between items-center text-[#87948a] text-[10px] [&_b]:py-0 [&_b]:px-[5px] [&_b]:text-[#c1c7c0] max-[760px]:my-0 max-[760px]:mx-[17px] max-[760px]:h-[43px] max-[430px]:[&_span:last-child]:hidden">
          <span>
            Staywise <span className="py-0 px-[5px] text-[#c1c7c0]">·</span> Hostel
            operations, made clearer.
          </span>
          <span>
            Help center <b>·</b> Feedback
          </span>
        </footer>
      </main>
    </div>
  )
}
