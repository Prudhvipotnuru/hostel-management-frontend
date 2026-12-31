import { Link, Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { Icon } from '../components/Icon.jsx'
import { STAYWISE_PHONE } from '../utils/contact.js'

/** What an owner gets, in the order they meet it. */
const FEATURES = [
  ['rooms', 'bed'],
  ['rent', 'receipt'],
  ['dues', 'chat'],
  ['payments', 'people'],
  ['checkout', 'safe'],
  ['reports', 'chart'],
]

/** The page a stranger lands on: what Staywise is, and how to get in. */
export default function LandingPage() {
  const { owner, ready } = useAuth()
  const { t, lang, setLang, languages } = useLanguage()
  if (ready && owner) return <Navigate to="/" replace />

  return (
    <main className="min-h-[100vh] bg-[radial-gradient(circle_at_15%_10%,_rgba(135,_203,_149,_0.2),_transparent_31%),_linear-gradient(135deg,_#eaf2e9,_#f8faf7_55%,_#e8f0e8)] text-ink">
      <div className="w-[min(1080px,_100%)] mx-auto px-5 py-6 max-mobile:px-4 max-mobile:py-4">
        <header className="flex items-center justify-between gap-3 mb-8 max-mobile:mb-5">
          <span className="flex items-center gap-2.5">
            <span className="h-[38px] w-[38px] rounded-[12px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-on-accent grid place-items-center font-serif text-[30px] font-semibold italic leading-[1] shadow-[0_5px_14px_rgba(16,_37,_25,_0.22)]">
              s
            </span>
            <span className="font-serif font-bold text-[25px] tracking-[-0.8px] leading-[1.1] text-deep-green">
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
                className={`h-9 rounded-[8px] border px-2.5 text-[16px] font-[650] max-mobile:h-8 max-mobile:px-2 max-mobile:text-[15px] ${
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
              className="inline-flex items-center h-9 rounded-[9px] px-3.5 text-[16px] font-[650] border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] [text-decoration:none] whitespace-nowrap max-mobile:h-8 max-mobile:px-3 max-mobile:text-[15px]"
            >
              {t('landing.login')}
            </Link>
          </span>
        </header>

        <section className="text-center pb-8 max-mobile:pb-5">
          <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow m-0 mb-2">
            {t('landing.eyebrow')}
          </p>
          <h1 className="font-serif text-[length:clamp(34px,_5vw,_54px)] tracking-[-1.4px] font-medium leading-[1.15] m-0 text-deep-green">
            {t('landing.title')}
          </h1>
          <p className="text-text-subtle text-[19px] leading-[1.55] mt-3 mx-auto mb-0 max-w-[620px]">
            {t('landing.subtitle')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6 max-mobile:flex-col max-mobile:gap-2.5">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 h-[52px] rounded-[11px] px-6 text-[19px] font-[650] border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_6px_16px_rgba(34,_101,_63,_0.18)] [text-decoration:none] max-mobile:w-full max-mobile:justify-center"
            >
              <Icon name="arrow" size={18} />
              {t('landing.login')}
            </Link>
            <a
              href={`tel:${STAYWISE_PHONE.tel}`}
              className="inline-flex items-center gap-2 h-[52px] rounded-[11px] px-6 text-[19px] font-[650] border border-line bg-surface text-ink [text-decoration:none] max-mobile:w-full max-mobile:justify-center"
            >
              <Icon name="phone" size={18} />
              {STAYWISE_PHONE.display}
            </a>
          </div>
        </section>

        <section className="grid gap-3.5 grid-cols-3 max-tablet:grid-cols-2 max-mobile:grid-cols-1">
          {FEATURES.map(([key, icon]) => (
            <article
              key={key}
              className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] p-5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] max-mobile:p-4"
            >
              <span className="w-[42px] h-[42px] rounded-[12px] bg-mint-soft text-forest grid place-items-center">
                <Icon name={icon} size={20} />
              </span>
              <h2 className="font-serif text-[21px] font-medium text-heading-strong mt-3 mb-1.5">
                {t(`landing.f.${key}.title`)}
              </h2>
              <p className="text-text-subtle text-[17px] leading-[1.55] m-0">
                {t(`landing.f.${key}.text`)}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-6 bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] p-6 text-center max-mobile:p-4">
          <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">{t('landing.who')}</h2>
          <p className="text-text-subtle text-[18px] leading-[1.55] mt-2 mx-auto mb-0 max-w-[560px]">
            {t('landing.whoText')}
          </p>
        </section>

        <section className="mt-4 bg-[rgba(255,_255,_255,_0.94)] border border-accent-strong rounded-[15px] p-6 text-center max-mobile:p-4">
          <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">{t('landing.callTitle')}</h2>
          <p className="text-text-subtle text-[17px] leading-[1.55] mt-1.5 mx-auto mb-4 max-w-[520px]">
            {t('landing.callHint')}
          </p>
          <a
            href={`tel:${STAYWISE_PHONE.tel}`}
            className="inline-flex items-center gap-2.5 h-[52px] rounded-[11px] px-5 text-[21px] font-[650] border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] [text-decoration:none] whitespace-nowrap"
          >
            <Icon name="phone" size={20} />
            {STAYWISE_PHONE.display}
          </a>
        </section>

        <p className="text-center text-text-muted text-[16px] mt-6 mb-0">
          Staywise <span className="mx-1.5">·</span> {t('landing.footer')}
        </p>
      </div>
    </main>
  )
}
