import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const { t, lang, setLang, languages } = useLanguage()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await login(identifier, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen min-h-dvh bg-[radial-gradient(circle_at_15%_20%,_rgba(135,_203,_149,_0.2),_transparent_31%),_radial-gradient(circle_at_85%_90%,_rgba(71,_133,_91,_0.17),_transparent_32%),_linear-gradient(135deg,_#eaf2e9,_#f8faf7_55%,_#e8f0e8)] grid place-items-center p-6 max-mobile:p-3 relative overflow-hidden [&:before]:content-[''] [&:before]:absolute [&:before]:w-100 [&:before]:h-100 [&:before]:border [&:before]:border-[rgba(50,_111,_68,_0.1)] [&:before]:rounded-[50%] [&:before]:[right:-180px] [&:before]:[top:-210px] [&:before]:shadow-[0_0_0_32px_rgba(50,_111,_68,_0.025),_0_0_0_68px_rgba(50,_111,_68,_0.02)]">
      <section className="w-[min(560px,_100%)] [background:white] border border-[rgba(226,_236,_227,_0.9)] rounded-[22px] p-10.5 shadow-[0_25px_75px_rgba(29,_67,_42,_0.12)] [&_h1]:font-serif [&_h1]:text-[44px] [&_h1]:font-medium [&_h1]:mt-2.5 [&_h1]:mx-0 [&_h1]:mb-2 [&_h1]:text-deep-green max-mobile:py-8 max-mobile:px-[22px] [&_h1]:tracking-[-1.1px] relative max-mobile:rounded-[18px] max-mobile:[&_h1]:text-[38px]">
        <div className="mb-7 flex flex-wrap items-center justify-end gap-2">
          <span className="text-[18px] text-text-subtle">{t('lang.label')}</span>
          {languages.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => setLang(option.code)}
              aria-pressed={lang === option.code}
              className={`h-9 rounded-[8px] border px-3 text-[19px] font-[650] ${
                lang === option.code
                  ? 'border-accent-strong bg-mint-soft text-forest'
                  : 'border-line bg-surface text-text-subtle'
              }`}
            >
              {option.native}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2.5 mb-9">
          <span className="h-[39px] w-[39px] rounded-[13px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-on-accent grid place-items-center font-serif text-[33px] font-semibold italic leading-[1] shadow-[0_5px_14px_rgba(16,_37,_25,_0.22)]">
            s
          </span>
          <span className="block font-serif font-bold text-[27px] tracking-[-0.8px] leading-[1.1] text-deep-green">
            staywise
          </span>
        </div>
        <p className="eyebrow text-[17px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
          {t('login.eyebrow')}
        </p>
        <h1>{t('login.title')}</h1>
        <p className="text-text-subtle text-[19px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[19px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
          {t('login.subtitle')}
        </p>
        <form
          className="auth-fields"
          onSubmit={submit}
        >
          <label>
            {t('login.identifier')}
            <input
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              placeholder={t('login.identifierPlaceholder')}
            />
          </label>
          <label>
            {t('login.password')}
            <input
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <div
              className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[19px] border-danger-line-alt"
              role="alert"
            >
              {error}
            </div>
          )}
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[19px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] w-full [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed] min-h-12 mt-0.5"
            disabled={saving}
          >
            {saving ? t('login.signingIn') : t('login.submit')}
          </button>
        </form>
        <p className="border-t border-t-[#edf1ed] mt-7 mx-0 mb-0 pt-5 text-center text-[#809087] text-[18px]">
          {t('login.footnote')}
        </p>
      </section>
    </main>
  )
}
