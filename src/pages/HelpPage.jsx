import { useLanguage } from '../i18n/LanguageContext.jsx'
import { Icon } from '../components/Icon.jsx'
import { STAYWISE_PHONE } from '../utils/contact.js'

/** The questions owners ask most, in the order a new hostel meets them. */
const SECTIONS = ['start', 'rooms', 'checkin', 'payment', 'change', 'checkout', 'reports', 'language']

export default function HelpPage() {
  const { t } = useLanguage()
  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5">
      <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2">
        {t('help.eyebrow')}
      </p>
      <h1 className="font-serif text-[length:clamp(30px,_3vw,_38px)] tracking-[-1.1px] font-medium leading-[1.2] m-0 text-deep-green">
        {t('help.title')}
      </h1>
      <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-6 leading-[1.55] max-w-162.5">
        {t('help.subtitle')}
      </p>

      <div className="grid gap-3.5 max-w-[880px]">
        {SECTIONS.map((section) => {
          const steps = []
          for (let n = 1; n <= 6; n++) {
            const key = `help.${section}.s${n}`
            const text = t(key)
            if (text === key) break
            steps.push(text)
          }
          return (
            <section
              key={section}
              className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] p-6 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] max-mobile:rounded-[13px] max-mobile:p-[17px]"
            >
              <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">
                {t(`help.${section}.title`)}
              </h2>
              <ol className="mt-2.5 mb-0 pl-5 grid gap-1.5 text-text-subtle text-[17px] leading-[1.6] [&_li]:pl-1">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          )
        })}

        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-accent-strong rounded-[15px] p-6 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">
            {t('help.callTitle')}
          </h2>
          <p className="text-text-subtle text-[17px] leading-[1.6] mt-1.5 mx-0 mb-4">
            {t('help.callHint')}
          </p>
          <a
            href={`tel:${STAYWISE_PHONE.tel}`}
            className="inline-flex items-center gap-2.5 h-[52px] rounded-[11px] px-5 text-[21px] font-[650] border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] [text-decoration:none] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] whitespace-nowrap"
          >
            <Icon name="phone" size={20} />
            {STAYWISE_PHONE.display}
          </a>
        </section>
      </div>
    </div>
  )
}
