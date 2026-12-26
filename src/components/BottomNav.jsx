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
      className="hidden max-mobile:flex fixed left-3 right-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 items-center gap-[3px] rounded-[26px] border border-[rgba(255,255,255,0.75)] bg-[rgba(255,255,255,0.72)] px-1.5 py-2 shadow-[0_12px_34px_rgba(20,_45,_28,0.18),0_2px_6px_rgba(20,_45,_28,0.08)] [backdrop-filter:blur(22px)_saturate(180%)]"
    >
      {visible.map(({ to, key, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[20px] px-0.5 py-2 [text-decoration:none] [transition:background_0.18s_ease,color_0.18s_ease,transform_0.18s_ease] ${
              isActive
                ? 'bg-[rgba(47,_122,_74,0.13)] text-[#1f5a37]'
                : 'text-[#6d7b6e] active:scale-[0.96]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={22} strokeWidth={isActive ? 2.5 : 1.9} />
              <span
                className={`w-full truncate text-center text-[11.5px] leading-[1.15] tracking-[-0.1px] ${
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
