import { useEffect, useState } from 'react'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

/**
 * The hostel's own details and its three rent defaults.
 *
 * <p>Changing a default affects new check-ins only: a resident already in the
 * hostel keeps the terms he was given.
 */
export default function SettingsPage() {
  const { t } = useLanguage()
  const { selectedHostel, refresh } = useHostels()
  const [form, setForm] = useState({
    name: '',
    address: '',
    defaultMonthlyRent: '',
    defaultDailyRate: '',
    defaultProrationRate: '',
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!selectedHostel) return
    setForm({
      name: selectedHostel.name || '',
      address: selectedHostel.address || '',
      defaultMonthlyRent: selectedHostel.defaultMonthlyRent ?? '',
      defaultDailyRate: selectedHostel.defaultDailyRate ?? '',
      defaultProrationRate: selectedHostel.defaultProrationRate ?? '',
    })
  }, [selectedHostel])

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api.patch(
        `/hostels/${selectedHostel.id}`,
        {
          name: form.name,
          address: form.address,
          defaultMonthlyRent: form.defaultMonthlyRent === '' ? null : Number(form.defaultMonthlyRent),
          defaultDailyRate: form.defaultDailyRate === '' ? null : Number(form.defaultDailyRate),
          defaultProrationRate:
            form.defaultProrationRate === '' ? null : Number(form.defaultProrationRate),
        },
        {},
      )
      await refresh?.()
      setMessage(t('settings.saved'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const monthly = Number(form.defaultMonthlyRent) || 0
  const derived = monthly > 0 ? (monthly / 30).toFixed(2) : ''
  const inr = (value) =>
    new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(value) || 0)

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5">
      <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2">
        {t('settings.eyebrow')}
      </p>
      <h1 className="font-serif text-[length:clamp(30px,_3vw,_38px)] tracking-[-1.1px] font-medium leading-[1.2] m-0 text-deep-green">
        {t('settings.title')}
      </h1>
      <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-6 leading-[1.55] max-w-162.5">
        {t('settings.subtitle')}
      </p>

      {message && (
        <p className="mb-4 text-[17px] font-[650] text-[#2f7a4a] bg-[#eef7ef] border border-[#cfe3d3] rounded-[10px] px-3.5 py-3">
          {message}
        </p>
      )}
      {error && (
        <p className="mb-4 text-[17px] font-[650] text-[#a34430] bg-danger-soft border border-[#f0cfc6] rounded-[10px] px-3.5 py-3">
          {error}
        </p>
      )}

      <form className="inline-form grid gap-4 max-w-[880px]" onSubmit={save}>
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] p-6 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">
            {t('settings.detailsHeading')}
          </h2>
          <p className="text-text-muted text-[16px] mt-1 mx-0 mb-4">
            {t('settings.detailsHint')}
          </p>
          <div className="grid gap-[13px]">
            <label>
              {t('settings.hostelName')}
              <input required value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>
              {t('settings.address')}
              <input value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </label>
          </div>
        </section>

        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] p-6 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">
            {t('settings.rentHeading')}
          </h2>
          <p className="text-text-muted text-[16px] mt-1 mx-0 mb-4">
            {t('settings.rentHint')}
          </p>

          <div className="grid grid-cols-[repeat(3,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr]">
            <label>
              {t('settings.defaultMonthlyRent')}
              <input type="number" min="0" step="0.01" value={form.defaultMonthlyRent}
                onChange={(e) => setForm({ ...form, defaultMonthlyRent: e.target.value })} />
              <span className="block text-[15px] text-text-dim mt-[4px]">
                {t('settings.monthlyHint')}
              </span>
            </label>
            <label>
              {t('settings.defaultProrationRate')}
              <input type="number" min="0" step="0.01" value={form.defaultProrationRate}
                onChange={(e) => setForm({ ...form, defaultProrationRate: e.target.value })}
                placeholder={derived} />
              <span className="block text-[15px] text-text-dim mt-[4px]">
                {derived ? t('form.dailyRateHint').replace('{amount}', derived) : t('settings.prorationHint')}
              </span>
            </label>
            <label>
              {t('settings.defaultDailyRate')}
              <input type="number" min="0" step="0.01" value={form.defaultDailyRate}
                onChange={(e) => setForm({ ...form, defaultDailyRate: e.target.value })} />
              <span className="block text-[15px] text-text-dim mt-[4px]">
                {t('settings.dailyHint')}
              </span>
            </label>
          </div>

          {monthly > 0 && (
            <p className="mt-4 mb-0 text-[16px] text-[#3f5a45] bg-[#f4f9f4] border border-[#e2ece3] rounded-[10px] px-3.5 py-3">
              {t('settings.example')
                .replace('{monthly}', inr(monthly))
                .replace('{rate}', inr(derived))
                .replace('{seven}', inr(Number(derived) * 7))}
            </p>
          )}

          <div className="flex justify-end pt-4">
            <button type="submit" disabled={saving}
              className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center text-[17px] font-[650] border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] disabled:opacity-[0.58] disabled:[cursor:not-allowed]">
              {saving ? t('settings.saving') : t('settings.save')}
            </button>
          </div>
        </section>
      </form>
    </div>
  )
}
