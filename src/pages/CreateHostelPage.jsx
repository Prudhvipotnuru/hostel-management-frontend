import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function CreateHostelPage() {
  const { t } = useLanguage()
  const { createHostel } = useHostels()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    address: '',
    defaultMonthlyRent: '',
    defaultDailyRate: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createHostel({
        ...form,
        defaultMonthlyRent:
          form.defaultMonthlyRent === '' ? null : Number(form.defaultMonthlyRent),
        defaultDailyRate:
          form.defaultDailyRate === '' ? null : Number(form.defaultDailyRate),
      })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-tablet:pl-[25px] max-tablet:pr-[25px] max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5 wide:pl-14 wide:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-deep-green [.feature-page_&]:mb-[23px] max-mobile:items-start max-mobile:gap-3 max-mobile:[&_h1]:text-[32px] max-narrow:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[29px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 compact:[.mobile-first-page_&]:flex compact:[.mobile-first-page_&]:items-end compact:[.mobile-first-page_&]:justify-between compact:[.mobile-first-page_&]:gap-5 gap-4.5 max-mobile:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[12px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
            {t('hostel.eyebrow')}
          </p>
          <h1>{t('hostel.title')}</h1>
          <p className="text-text-subtle text-[16px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[16px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            {t('hostel.subtitle')}
          </p>
        </div>
      </div>
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] shadow-shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[24px] [&_h2]:font-medium max-mobile:rounded-[13px]">
        <form
          className="inline-form"
          onSubmit={submit}
        >
          <label>
            {t('hostel.name')}
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t('hostel.namePlaceholder')}
            />
          </label>
          <label>
            {t('hostel.address')} <span className="text-text-ghost font-normal ml-[3px]">{t('common.optional')}</span>
            <textarea
              rows="2"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder={t('hostel.addressPlaceholder')}
            />
          </label>
          <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
            <label>
              {t('form.defaultMonthlyRent')}
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultMonthlyRent}
                onChange={(e) => setForm({ ...form, defaultMonthlyRent: e.target.value })}
                placeholder={t('hostel.setLater')}
              />
            </label>
            <label>
              {t('form.defaultDailyRate')}
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultDailyRate}
                onChange={(e) => setForm({ ...form, defaultDailyRate: e.target.value })}
                placeholder={t('hostel.prorated')}
              />
            </label>
          </div>
          <p className="text-[14px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
            These amounts prefill each resident’s rent at check-in. You can change them
            for individual residents.
          </p>
          {error && (
            <div
              className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[15px] border-danger-line-alt"
              role="alert"
            >
              {error}
            </div>
          )}
          <div className="form-actions flex justify-end pt-[3px]">
            <button
              className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[15px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
              disabled={saving}
            >
              {saving ? t('common.loading') : t('hostel.create')}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
