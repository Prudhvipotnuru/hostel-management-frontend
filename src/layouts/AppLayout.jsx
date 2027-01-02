import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useHostels } from '../context/HostelContext.jsx'
import { useFeatures } from '../hooks/useFeatures.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import BottomNav from '../components/BottomNav.jsx'
import { formatLongDate } from '../utils/formatters.js'

const navigation = [
  { to: '/', key: 'nav.overview', icon: 'grid', end: true },
  { to: '/residents', key: 'nav.residents', icon: 'people' },
  { to: '/rooms', key: 'nav.rooms', icon: 'bed' },
  { to: '/rent', key: 'nav.rent', icon: 'receipt' },
  { to: '/reports', key: 'nav.reports', icon: 'chart' },
  { to: '/deposits', key: 'nav.deposits', icon: 'safe', feature: 'SECURITY_DEPOSITS' },
]

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileMenu, setProfileMenu] = useState(false)
  const { owner, logout } = useAuth()
  const { hostels, selectedHostel, selectHostel } = useHostels()
  const { has } = useFeatures()
  const location = useLocation()
  const navigate = useNavigate()
  const { t, lang, setLang, languages } = useLanguage()

  // picking a language closes the drawer
  useEffect(() => {
    setMenuOpen(false)
  }, [lang])
  const activeItem = navigation.find(
    (item) => item.to === location.pathname || (item.to !== '/' && location.pathname.startsWith(item.to + '/')),
  )
  // pages that are not in the side menu still need a name up top
  const otherTitles = {
    '/hostels/new': t('nav.newHostel'),
    '/settings': t('nav.settings'),
    '/help': t('nav.help'),
  }
  const title = activeItem ? t(activeItem.key) : (otherTitles[location.pathname] ?? t('nav.overview'))
  const today = formatLongDate(new Date())

  async function signOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen min-h-dvh bg-[#f6f7f5] text-[#202a24] flex min-h-screen min-h-dvh bg-[radial-gradient(ellipse_at_85%_2%,_rgba(215,_236,_218,_0.42),_transparent_31%),_#f4f7f3]">
      <aside
        id="owner-navigation"
        className={`sidebar fixed inset-y-0 left-0 right-auto w-66 bg-[linear-gradient(165deg,_#173d2c_0%,_#123424_64%,_#102d21_100%)] border-r border-r-[#e9ece8] flex flex-col pt-6 px-4 pb-4 z-20 overflow-y-auto overscroll-contain max-mobile:z-40 max-tablet:w-57.5 max-mobile:w-[min(310px,_86vw)] max-mobile:transition-transform max-mobile:duration-[380ms] max-mobile:ease-[cubic-bezier(0.32,0.72,0,1)] max-mobile:will-change-transform motion-reduce:max-mobile:transition-none border-0 text-[#f2f7f1] shadow-[10px_0_35px_rgba(19,_51,_34,_0.08)] max-mobile:pt-5.5 max-mobile:px-4 max-mobile:pb-[calc(92px_+_env(safe-area-inset-bottom))] wide:w-69 ${menuOpen ? 'max-mobile:translate-x-0' : 'max-mobile:-translate-x-full'}`}
      >
        <div className="h-[43px] flex items-center gap-2.5 py-0 px-[7px] mb-7.5">
          <div className="h-[39px] w-[39px] rounded-[13px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-on-accent grid place-items-center font-serif text-[33px] font-semibold italic leading-[1] shadow-[0_5px_14px_rgba(16,_37,_25,_0.22)]">
            s
          </div>
          <div>
            <span className="block font-serif font-bold text-[27px] tracking-[-0.8px] leading-[1.1] text-[#f7fbf6]">
              staywise
            </span>
            <span className="block text-[#9fbaa7] text-[16px] tracking-[1.8px] font-bold mt-1">
              {t('app.tagline')}
            </span>
          </div>
          <button
            className="hidden max-mobile:block max-mobile:ml-auto max-mobile:border-0 max-mobile:bg-transparent max-mobile:text-[#778078] max-mobile:text-[27px] max-mobile:leading-[1] text-[#b7cbbb]"
            onClick={() => setMenuOpen(false)}
            aria-label={t('nav.close')}
          >
            ×
          </button>
        </div>

        <div className="text-[17px] font-[750] tracking-[1.5px] text-text-muted-green py-0 px-2.5 mb-2 max-mobile:hidden.5">
          {t('nav.workspace')}
        </div>
        <div className="hostel-switcher-wrap h-[61px] border border-[#e9ece8] bg-[rgba(255,_255,_255,_0.075)] rounded-[12px] flex items-center p-2 gap-2 mb-6.5 border-[rgba(231,_247,_235,_0.15)] shadow-[inset_0_1px_rgba(255,_255,_255,_0.05)]">
          <span className="w-[35px] h-[35px] rounded-[10px] grid place-items-center bg-[#d8ebdc] text-[#27563a] font-serif text-[25px] font-bold [.hostel-switcher-wrap_&]:flex-none">
            {selectedHostel?.name?.[0]?.toUpperCase() || '+'}
          </span>
          <select
            className="flex-1 min-w-0 border-0 bg-transparent text-[#f4faf4] text-[19px] font-[650] outline-none [&_option]:text-[#203629] [&_option]:bg-surface"
            aria-label={t('nav.selectHostel')}
            value={selectedHostel?.id || ''}
            onChange={(event) => {
              selectHostel(hostels.find((item) => item.id === event.target.value))
              setMenuOpen(false)
            }}
          >
            {!selectedHostel && <option value="">{t('nav.chooseHostel')}</option>}
            {hostels.map((hostel) => (
              <option key={hostel.id} value={hostel.id}>
                {hostel.name}
              </option>
            ))}
          </select>
          <Link
            className="h-8.5 w-8.5 grid place-items-center rounded-[9px] text-[#d8ebdc] bg-[rgba(255,_255,_255,_0.1)] [text-decoration:none] hover:bg-[rgba(255,_255,_255,_0.18)]"
            to="/hostels/new"
            title={t('nav.createAnother')}
            onClick={() => setMenuOpen(false)}
          >
            <Icon name="plus" size={15} />
          </Link>
        </div>

        <div className="text-[17px] font-[750] tracking-[1.5px] text-text-muted-green py-0 px-2.5 mb-2 max-mobile:hidden">
          {t('nav.manage')}
        </div>
        <nav className="grid gap-[5px] max-mobile:hidden" aria-label={t('nav.main')}>
          {navigation.filter((item) => !item.feature || has(item.feature)).map(({ to, key, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `h-11.5 rounded-[10px] flex items-center gap-[11px] py-0 px-[13px] [text-decoration:none] text-[#bfd0c3] text-[19px] font-[550] [transition:background_0.15s,_color_0.15s] hover:bg-[rgba(255,_255,_255,_0.08)] hover:text-on-accent [&.active]:bg-[linear-gradient(_100deg,_rgba(122,_197,_137,_0.22),_rgba(122,_197,_137,_0.09)_)] [&.active]:text-[#f6fff6] [&.active]:font-[650] [&_svg]:opacity-[0.85] [&.active]:shadow-[inset_3px_0_#81ce90] [&.active_svg]:text-[#9ee2a8] [&.active_svg]:[opacity:1] max-mobile:[.sidebar_&]:h-12 max-mobile:[.sidebar_&]:text-[19px] ${isActive ? 'active [.balance-filter-strip_button&]:border-[#3d7d51] [.balance-filter-strip_button&]:bg-mint-soft [.balance-filter-strip_button&]:text-forest [.balance-filter-strip_button&]:font-[650] [.balance-filter-strip_button&]:shadow-[0_3px_9px_rgba(51,_112,_67,_0.1)]' : ''}`
              }
            >
              <Icon name={icon} />
              <span>{t(key)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="mb-3.5 rounded-[11px] border border-[rgba(230,_245,_233,_0.12)] bg-[rgba(255,_255,_255,_0.065)] p-2.5">
            <div className="mb-2 text-[19px] font-[750] tracking-[1.4px] text-text-muted-green">
              {t('lang.label')}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {languages.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => setLang(option.code)}
                  aria-pressed={lang === option.code}
                  className={`h-10 rounded-[9px] border text-[19px] font-[650] [transition:background_0.15s,_color_0.15s] ${
                    lang === option.code
                      ? 'border-[#81ce90] bg-[rgba(122,_197,_137,_0.22)] text-[#f6fff6]'
                      : 'border-[rgba(231,_247,_235,_0.15)] bg-transparent text-[#bfd0c3] hover:bg-[rgba(255,_255,_255,_0.08)]'
                  }`}
                >
                  {option.native}
                </button>
              ))}
            </div>
          </div>
          <Link
            to="/help"
            onClick={() => setMenuOpen(false)}
            className="bg-[rgba(255,_255,_255,_0.065)] border border-[#edf0eb] rounded-[11px] p-3 flex items-center gap-[9px] mt-0 mx-[1px] mb-3.5 [&>div:nth-child(2)]:flex-1 [&_strong]:block [&_span]:block [&_strong]:text-[18px] [&_strong]:font-[650] [&_span]:text-[#a9c0ae] [&_span]:text-[17px] [&_span]:mt-[3px] [&>svg]:text-[#9fc2a6] border-[rgba(230,_245,_233,_0.12)] text-[#f3f8f3] mb-[15px] [text-decoration:none] hover:bg-[rgba(255,_255,_255,_0.11)]"
          >
            <div className="w-5.5 h-5.5 rounded-[50%] border border-[#c7d2c6] grid place-items-center text-[#b2d8b8] font-serif text-[19px] border-[rgba(223,_246,_228,_0.45)]">
              ?
            </div>
            <div>
              <strong>{t('nav.needHand')}</strong>
              <span>{t('nav.helpCenter')}</span>
            </div>
            <Icon name="arrow" size={15} />
          </Link>
          <div className="relative w-full border-t border-t-[#edf0ec] border-[rgba(231,_247,_235,_0.15)] pt-[15px] flex items-center text-left gap-[9px] text-[#f2f7f1]">
            <span className="w-8 h-8 rounded-[50%] bg-[#d9ebdd] text-[#27563a] grid place-items-center text-[19px] font-bold">
              {owner?.fullName?.[0]?.toUpperCase() || 'O'}
            </span>
            <span className="flex-1 min-w-0 [&_strong]:block [&_strong]:truncate [&_small]:block [&_small]:truncate [&_strong]:text-[18px] [&_strong]:font-[650] [&_small]:text-[#a7bcae] [&_small]:text-[18px] [&_small]:mt-[3px]">
              <strong>{owner?.fullName || t('nav.owner')}</strong>
              <small>{owner?.email || ''}</small>
            </span>
            <button
              type="button"
              className="flex-none border-0 bg-transparent p-1 cursor-pointer text-[#a7bcae]"
              onClick={() => setProfileMenu((v) => !v)}
              aria-label={t('nav.settings')}
              aria-expanded={profileMenu}
            >
              <Icon name="dots" size={18} />
            </button>
            {profileMenu && (
              <div className="absolute bottom-full right-0 mb-2 min-w-[190px] rounded-[12px] border border-[#dfe7dd] bg-surface shadow-[0_10px_30px_rgba(24,_53,_36,_0.18)] py-1.5 z-40">
                <Link
                  to="/settings"
                  onClick={() => {
                    setProfileMenu(false)
                    setMenuOpen(false)
                  }}
                  className="block px-3.5 py-2.5 text-[17px] text-[#203629] no-underline hover:bg-mint-soft"
                >
                  {t('nav.settings')}
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="w-full text-left border-0 bg-transparent px-3.5 py-2.5 text-[17px] text-[#a34430] cursor-pointer hover:bg-[#fdf1ee]"
                >
                  {t('common.signOut')}
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
      <button
        type="button"
        aria-label={t('nav.closeOverlay')}
        tabIndex={menuOpen ? 0 : -1}
        onClick={() => setMenuOpen(false)}
        className={`hidden max-mobile:block max-mobile:fixed max-mobile:inset-0 max-mobile:border-0 max-mobile:bg-[#17221955] max-mobile:z-[35] bg-[rgba(14,_35,_23,_0.55)] [backdrop-filter:blur(3px)] [transition:opacity_380ms_cubic-bezier(0.32,0.72,0,1),visibility_380ms] motion-reduce:[transition:none] ${
          menuOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
      />

      <main className="w-[calc(100%_-_264px)] ml-66 min-h-screen min-h-dvh flex flex-col max-mobile:pb-[calc(92px_+_env(safe-area-inset-bottom))] max-tablet:w-[calc(100%_-_230px)] max-tablet:ml-57.5 max-mobile:w-full max-mobile:ml-0 wide:w-[calc(100%_-_276px)] wide:ml-69">
        <header className="h-17 [border-bottom:1px_solid_rgba(222,_232,_224,_0.9)] bg-[rgba(249,_251,_248,_0.82)] flex items-center justify-between py-0 px-[clamp(20px,_4vw,_54px)] sticky [top:0] z-10 [backdrop-filter:blur(16px)] max-tablet:py-0 max-tablet:px-[25px] max-mobile:h-15 max-mobile:py-0 max-mobile:px-[15px] max-mobile:justify-start max-mobile:gap-[13px] shadow-[0_3px_16px_rgba(34,_54,_41,_0.025)]">
          <button
            className="hidden max-mobile:block max-mobile:border-0 max-mobile:[background:none] max-mobile:text-[#526153] max-mobile:text-[24px] max-mobile:p-1"
            onClick={() => setMenuOpen(true)}
            aria-label={t('nav.open')}
            aria-expanded={menuOpen}
            aria-controls="owner-navigation"
          >
            ☰
          </button>
          <div className="flex items-center gap-3 text-[19px] [&_span]:text-[#89918a] [&_b]:text-[#cad5cc] [&_b]:font-normal [&_strong]:font-[650] [&_strong]:text-[#27392d] max-mobile:text-[18px] max-mobile:flex-1 max-narrow:gap-1.5 max-narrow:[&_span]:max-w-25 max-narrow:[&_span]:overflow-hidden max-narrow:[&_span]:[text-overflow:ellipsis] max-narrow:[&_span]:whitespace-nowrap text-[#839087]">
            <span>{selectedHostel?.name || t('rooms.eyebrow')}</span>
            <b>/</b>
            <strong>{title}</strong>
          </div>
          <div className="flex items-center gap-[17px] max-mobile:gap-[11px] max-narrow:gap-[7px]">
            <span className="text-[18px] text-[#738278] max-mobile:hidden">{today}</span>
          </div>
        </header>
        <Outlet />
        <footer className="h-[47px] border-t border-t-[#e9ece8] my-0 mx-[39px] flex justify-between items-center text-[#87948a] text-[18px] [&_b]:py-0 [&_b]:px-[5px] [&_b]:text-[#c1c7c0] max-mobile:my-0 max-mobile:mx-[17px] max-mobile:h-[43px] max-narrow:[&_span:last-child]:hidden">
          <span>
            Staywise <span className="py-0 px-[5px] text-[#c1c7c0]">·</span>{' '}
            {t('nav.footer')}
          </span>
          <span>
            <Link to="/help" className="text-inherit [text-decoration:none] hover:underline">
              {t('nav.helpCenter')}
            </Link>{' '}
            <b>·</b> {t('nav.feedback')}
          </span>
        </footer>
      </main>
      <BottomNav />
    </div>
  )
}
