import { Link, Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { Icon } from '../components/Icon.jsx'
import { STAYWISE_PHONE } from '../utils/contact.js'
import { useInstallPrompt } from '../hooks/useInstallPrompt.js'

/** What an owner gets, in the order they meet it. */
const FEATURES = [
  ['rooms', 'bed'],
  ['rent', 'receipt'],
  ['dues', 'chat'],
  ['payments', 'people'],
  ['checkout', 'safe'],
  ['reports', 'chart'],
]

const STEPS = ['checkin', 'payment', 'dues']

/** The page a stranger lands on: what Staywise is, and how to get in. */
export default function LandingPage() {
  const { owner, ready } = useAuth()
  const { t, lang, setLang, languages } = useLanguage()
  const { canInstall, install } = useInstallPrompt()
  if (ready && owner) return <Navigate to="/" replace />

  return (
    <main className="min-h-screen min-h-dvh bg-[#f3f7f2] text-ink max-mobile:pb-[calc(86px_+_env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-20 border-b border-[#e3ebe2] bg-[rgba(243,247,242,0.88)] [backdrop-filter:blur(14px)]">
        <div className="w-[min(1080px,_100%)] mx-auto px-5 h-16 flex items-center justify-between gap-3 max-mobile:px-4 max-mobile:h-14">
          <span className="flex items-center gap-2.5">
            <span className="h-[36px] w-[36px] rounded-[12px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-on-accent grid place-items-center font-serif text-[28px] font-semibold italic leading-[1] shadow-[0_5px_14px_rgba(16,_37,_25,_0.22)]">
              s
            </span>
            <span className="font-serif font-bold text-[24px] tracking-[-0.8px] leading-[1.1] text-deep-green max-mobile:text-[21px]">
              staywise
            </span>
          </span>
          <span className="flex items-center gap-2 max-mobile:gap-1.5">
            {languages.map((option) => (
              <button
                key={option.code}
                type="button"
                onClick={() => setLang(option.code)}
                aria-pressed={lang === option.code}
                className={`h-9 rounded-[8px] border px-2.5 text-[15px] font-[650] max-mobile:h-8 max-mobile:px-2 max-mobile:text-[14px] ${
                  lang === option.code
                    ? 'border-accent-strong bg-mint-soft text-forest'
                    : 'border-line bg-surface text-text-subtle'
                }`}
              >
                {option.native}
              </button>
            ))}
            <Link
              to="/login"
              className="inline-flex items-center h-9 rounded-[9px] px-4 text-[16px] font-[650] border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] [text-decoration:none] whitespace-nowrap max-mobile:h-8 max-mobile:px-3 max-mobile:text-[15px]"
            >
              {t('landing.login')}
            </Link>
          </span>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden bg-[linear-gradient(155deg,_#0f2d1b,_#1b4a2c_46%,_#24683f)] text-white">
        <span className="pointer-events-none absolute -right-24 -top-28 w-[380px] h-[380px] rounded-full bg-[rgba(126,_214,150,0.16)] blur-[2px]" />
        <span className="pointer-events-none absolute -left-24 bottom-[-140px] w-[320px] h-[320px] rounded-full bg-[rgba(126,_214,150,0.12)]" />
        <div className="relative w-[min(1080px,_100%)] mx-auto px-5 pt-12 pb-14 grid grid-cols-[1.15fr_0.85fr] gap-10 items-center max-tablet:grid-cols-1 max-mobile:px-4 max-mobile:pt-8 max-mobile:pb-9 max-mobile:gap-7">
          <div className="max-tablet:text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-[rgba(180,232,196,0.35)] bg-[rgba(126,_214,150,0.14)] px-3 py-1 text-[13px] font-[700] tracking-[1.3px] text-[#bfe9cb] m-0">
              {t('landing.eyebrow')}
            </p>
            <h1 className="font-serif text-[length:clamp(34px,_5vw,_56px)] tracking-[-1.6px] font-medium leading-[1.08] mt-4 mb-0 text-white">
              {t('landing.title')}
            </h1>
            <p className="text-[rgba(226,243,229,0.86)] text-[19px] leading-[1.55] mt-4 mb-0 max-w-[520px] max-tablet:mx-auto max-mobile:text-[17px]">
              {t('landing.subtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-7 max-tablet:justify-center max-mobile:flex-col max-mobile:gap-2.5">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 h-[52px] rounded-[11px] px-6 text-[19px] font-[650] bg-white text-[#14432a] shadow-[0_10px_26px_rgba(4,_22,_12,0.35)] [text-decoration:none] hover:bg-[#f0faf2] max-mobile:w-full"
              >
                <Icon name="arrow" size={18} />
                {t('landing.login')}
              </Link>
              {canInstall && (
                <button
                  type="button"
                  onClick={install}
                  className="inline-flex items-center justify-center gap-2 h-[52px] rounded-[11px] px-6 text-[19px] font-[650] border border-[rgba(198,238,210,0.45)] bg-[rgba(126,_214,150,0.16)] text-white cursor-pointer hover:bg-[rgba(126,_214,150,0.26)] max-mobile:w-full"
                >
                  <Icon name="download" size={18} />
                  {t('landing.install')}
                </button>
              )}
              <a
                href={`tel:${STAYWISE_PHONE.tel}`}
                className="inline-flex items-center justify-center gap-2 h-[52px] rounded-[11px] px-6 text-[19px] font-[650] border border-[rgba(198,238,210,0.45)] text-white [text-decoration:none] hover:bg-[rgba(255,255,255,0.09)] max-mobile:w-full"
              >
                <Icon name="phone" size={18} />
                {STAYWISE_PHONE.display}
              </a>
            </div>
            <p className="text-[rgba(198,226,205,0.8)] text-[15px] mt-4 mb-0">{t('landing.note')}</p>
          </div>

          {/* a phone, so the page shows the thing itself */}
          <div className="justify-self-center w-[250px] rounded-[32px] border-[7px] border-[#0b2114] bg-white shadow-[0_34px_70px_rgba(2,_16,_8,0.45)] overflow-hidden rotate-[-2deg] max-mobile:w-[224px] max-mobile:rotate-0">
            <div className="h-[22px] w-[86px] mx-auto rounded-b-[12px] bg-[#0b2114]" />
            <div className="px-3.5 pb-4 pt-3">
              <p className="text-[11px] font-[750] tracking-[1.4px] text-[#849386] m-0">
                {t('landing.mock.rooms')}
              </p>
              <div className="mt-1.5 rounded-[12px] border border-[#e6ece5] bg-[#fbfdfb] p-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="text-[15px] font-[650] text-[#243d2c]">Room 202</strong>
                  <span className="text-[12px] text-[#8b968c]">
                    {t('landing.mock.beds').replace('{count}', '3')}
                  </span>
                </div>
                <div className="flex gap-1.5 mt-2">
                  {['occupied', 'occupied', 'free'].map((state, index) => (
                    <span
                      key={index}
                      className={`flex-1 h-[42px] rounded-[10px] grid place-items-center ${
                        state === 'occupied'
                          ? 'bg-[#e9f2e9] text-[#3e724c]'
                          : 'bg-[#f1f3f0] text-[#a3ada4]'
                      }`}
                    >
                      <Icon name="bed" size={17} />
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-[11px] font-[750] tracking-[1.4px] text-[#849386] mt-3 mb-0">
                {t('landing.mock.title')}
              </p>
              {[
                ['Kumar', 'Room 202 · Bed 2', '6,300'],
                ['Peter', 'Room 202 · Bed 1', '6,450'],
                ['Abhishek', 'Room 200 · Bed 3', '250'],
              ].map(([name, room, amount], index) => (
                <div
                  key={name}
                  className={`flex items-center gap-2.5 py-2.5 ${index === 0 ? '' : 'border-t border-[#eef2ee]'}`}
                >
                  <span className="w-8 h-8 flex-none rounded-full bg-[#e9f2e9] text-[#56755a] grid place-items-center text-[13px] font-bold">
                    {name[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-[14px] font-[650] text-[#243d2c] truncate">{name}</strong>
                    <small className="block text-[12px] text-[#8b968c] truncate">{room}</small>
                  </span>
                  <span className="flex-none rounded-[7px] bg-danger-soft px-1.5 py-0.5 text-[12px] font-[700] text-[#a34430] whitespace-nowrap">
                    ₹{amount}
                  </span>
                </div>
              ))}
              <div className="mt-2.5 rounded-[10px] bg-[linear-gradient(135deg,_#347d50,_#236442)] text-white text-center text-[14px] font-[650] py-2.5">
                {t('landing.mock.cta')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* features */}
      <section className="w-[min(1080px,_100%)] mx-auto px-5 pt-12 pb-4 max-mobile:px-4 max-mobile:pt-8">
        <h2 className="font-serif text-[length:clamp(26px,_3vw,_34px)] font-medium tracking-[-0.8px] text-deep-green m-0 text-center">
          {t('landing.featuresTitle')}
        </h2>
        <div className="grid gap-3.5 grid-cols-3 mt-7 max-tablet:grid-cols-2 max-mobile:grid-cols-1 max-mobile:gap-2.5">
          {FEATURES.map(([key, icon]) => (
            <article
              key={key}
              className="bg-white border border-[#e4ebe3] rounded-[16px] p-5 shadow-[0_10px_28px_rgba(29,_55,_39,0.06)] max-mobile:p-4"
            >
              <span className="w-[42px] h-[42px] rounded-[13px] bg-[linear-gradient(145deg,_#e7f4ea,_#d3ebda)] text-[#2f7a4a] grid place-items-center">
                <Icon name={icon} size={20} />
              </span>
              <h3 className="font-serif text-[21px] font-medium text-heading-strong mt-3.5 mb-1.5">
                {t(`landing.f.${key}.title`)}
              </h3>
              <p className="text-text-subtle text-[16.5px] leading-[1.55] m-0">
                {t(`landing.f.${key}.text`)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section className="w-[min(1080px,_100%)] mx-auto px-5 pt-10 pb-2 max-mobile:px-4 max-mobile:pt-7">
        <h2 className="font-serif text-[length:clamp(26px,_3vw,_34px)] font-medium tracking-[-0.8px] text-deep-green m-0 text-center">
          {t('landing.howTitle')}
        </h2>
        <div className="grid gap-3.5 grid-cols-3 mt-7 max-mobile:grid-cols-1 max-mobile:gap-2.5">
          {STEPS.map((step, index) => (
            <article key={step} className="bg-white border border-[#e4ebe3] rounded-[16px] p-5 max-mobile:p-4">
              <span className="inline-flex w-9 h-9 items-center justify-center rounded-full bg-[#14432a] text-white font-serif text-[19px] font-semibold">
                {index + 1}
              </span>
              <h3 className="font-serif text-[20px] font-medium text-heading-strong mt-3 mb-1.5">
                {t(`landing.s.${step}.title`)}
              </h3>
              <p className="text-text-subtle text-[16.5px] leading-[1.55] m-0">
                {t(`landing.s.${step}.text`)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* who + call */}
      <section className="w-[min(1080px,_100%)] mx-auto px-5 pt-10 pb-12 max-mobile:px-4 max-mobile:pt-7 max-mobile:pb-8">
        <div className="rounded-[20px] bg-[linear-gradient(140deg,_#0f2d1b,_#1b4a2c_50%,_#24683f)] text-white p-8 text-center max-mobile:p-5">
          <h2 className="font-serif text-[length:clamp(24px,_3vw,_30px)] font-medium m-0">
            {t('landing.callTitle')}
          </h2>
          <p className="text-[rgba(226,243,229,0.86)] text-[17.5px] leading-[1.55] mt-2 mx-auto mb-5 max-w-[540px]">
            {t('landing.callHint')}
          </p>
          <a
            href={`tel:${STAYWISE_PHONE.tel}`}
            className="inline-flex items-center gap-2.5 h-[54px] rounded-[12px] px-6 text-[22px] font-[650] bg-white text-[#14432a] [text-decoration:none] whitespace-nowrap shadow-[0_10px_26px_rgba(4,_22,_12,0.35)] hover:bg-[#f0faf2] max-mobile:w-full max-mobile:justify-center max-mobile:text-[20px]"
          >
            <Icon name="phone" size={20} />
            {STAYWISE_PHONE.display}
          </a>
          <p className="text-[rgba(198,226,205,0.8)] text-[15px] mt-4 mb-0">{t('landing.whoText')}</p>
        </div>
      </section>

      <footer className="bg-[linear-gradient(160deg,_#0f2d1b,_#16402a)] text-white">
        <div className="w-[min(1080px,_100%)] mx-auto px-5 pt-10 pb-6 max-mobile:px-4 max-mobile:pt-7">
          <div className="grid grid-cols-[1.3fr_0.7fr_0.8fr] gap-8 max-mobile:grid-cols-1 max-mobile:gap-6">
            <div>
              <span className="flex items-center gap-2.5">
                <span className="h-[34px] w-[34px] rounded-[11px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-on-accent grid place-items-center font-serif text-[26px] font-semibold italic leading-[1]">
                  s
                </span>
                <span className="font-serif font-bold text-[22px] tracking-[-0.6px] leading-[1.1] text-white">
                  staywise
                </span>
              </span>
              <p className="text-[rgba(214,236,220,0.82)] text-[16.5px] leading-[1.55] mt-3 mb-0 max-w-[330px]">
                {t('landing.footer')}
              </p>
              <p className="text-[rgba(170,205,180,0.75)] text-[15px] mt-2 mb-0">
                {t('landing.note')}
              </p>
            </div>

            <div>
              <p className="text-[13px] font-[750] tracking-[1.4px] text-[#9ec9ab] m-0">
                {t('landing.footer.links')}
              </p>
              <ul className="list-none p-0 mt-3 mb-0 grid gap-2 text-[16.5px]">
                <li>
                  <Link to="/login" className="text-[rgba(226,243,229,0.92)] [text-decoration:none] hover:text-white hover:underline">
                    {t('landing.login')}
                  </Link>
                </li>
                <li>
                  <a href={`tel:${STAYWISE_PHONE.tel}`} className="text-[rgba(226,243,229,0.92)] [text-decoration:none] hover:text-white hover:underline">
                    {t('landing.call')}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[13px] font-[750] tracking-[1.4px] text-[#9ec9ab] m-0">
                {t('landing.footer.talk')}
              </p>
              <a
                href={`tel:${STAYWISE_PHONE.tel}`}
                className="mt-3 inline-flex items-center gap-2 text-[21px] font-[650] text-white [text-decoration:none] hover:underline whitespace-nowrap"
              >
                <Icon name="phone" size={18} />
                {STAYWISE_PHONE.display}
              </a>
              <p className="text-[rgba(170,205,180,0.75)] text-[15px] mt-1.5 mb-0">
                {t('landing.footer.hours')}
              </p>
            </div>
          </div>

          <div className="mt-9 pt-4 border-t border-[rgba(198,238,210,0.16)] flex flex-wrap items-center justify-between gap-2 text-[14.5px] text-[rgba(170,205,180,0.8)]">
            <span>© {new Date().getFullYear()} Staywise</span>
            <span>{t('landing.footer.madeIn')}</span>
          </div>
        </div>
      </footer>

      {/* the one thing to do, always in reach on a phone */}
      <div className="hidden max-mobile:flex fixed inset-x-0 bottom-0 z-30 gap-2 px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] bg-[rgba(255,255,255,0.94)] border-t border-[#e3ebe2] [backdrop-filter:blur(14px)]">
        <a
          href={`tel:${STAYWISE_PHONE.tel}`}
          className="inline-flex items-center justify-center gap-2 h-[50px] px-4 rounded-[11px] border border-line bg-surface text-[17px] font-[650] text-ink [text-decoration:none] whitespace-nowrap"
        >
          <Icon name="phone" size={17} />
          {t('landing.call')}
        </a>
        <Link
          to="/login"
          className="inline-flex items-center justify-center flex-1 h-[50px] px-4 rounded-[11px] border border-accent-strong text-[18px] font-[650] text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] [text-decoration:none] whitespace-nowrap"
        >
          {t('landing.login')}
        </Link>
      </div>
    </main>
  )
}
