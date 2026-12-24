import { NavLink } from 'react-router'
import { BedDouble, LayoutDashboard, Receipt, ShieldCheck, Users } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { useFeatures } from '../hooks/useFeatures.js'

const items = [
  { to: '/', key: 'nav.shortOverview', Icon: LayoutDashboard, end: true },
  { to: '/residents', key: 'nav.shortResidents', Icon: Users },
  { to: '/rooms', key: 'nav.shortRooms', Icon: BedDouble },
  { to: '/rent', key: 'nav.shortRent', Icon: Receipt },
  { to: '/deposits', key: 'nav.shortDeposits', Icon: ShieldCheck, feature: 'SECURITY_DEPOSITS' },
]

export default function BottomNav() {
  const { t } = useLanguage()
  const { has } = useFeatures()
  const visible = items.filter((item) => !item.feature || has(item.feature))
  return (
    <nav
      aria-label={t('nav.main')}
      className="hidden max-mobile:flex fixed inset-x-0 bottom-0 z-30 items-stretch gap-1 border-t border-[#e3eae3] bg-[rgba(252,253,251,0.94)] px-1.5 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-6px_24px_rgba(24,_53,_36,_0.09)] [backdrop-filter:blur(14px)]"
    >
      {visible.map(({ to, key, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `relative flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[13px] px-0.5 py-1.5 [text-decoration:none] [transition:background_0.16s,_color_0.16s] ${
              isActive
                ? 'bg-[linear-gradient(160deg,_rgba(122,_197,_137,0.24),_rgba(122,_197,_137,0.1))] text-forest'
                : 'text-[#71806f] hover:bg-[rgba(35,_100,_66,0.06)]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                aria-hidden="true"
                className={`absolute top-0 h-[3px] w-7 rounded-b-full [transition:opacity_0.16s] ${
                  isActive ? 'bg-[#3f8b58] opacity-100' : 'opacity-0'
                }`}
              />
              <Icon size={21} strokeWidth={isActive ? 2.4 : 1.9} />
              <span
                className={`w-full truncate text-center text-[13px] leading-[1.15] ${
                  isActive ? 'font-[750]' : 'font-[600]'
                }`}
              >
                {t(key)}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
