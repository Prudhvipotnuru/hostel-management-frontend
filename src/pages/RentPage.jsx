import { BalanceCard, PaymentCard } from '../components/RentCards.jsx'
import { formatMoney as money } from '../utils/formatters.js'
import { fuzzyMatch } from '../utils/search.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import ResidentPicker from '../components/ResidentPicker.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { Link } from 'react-router'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import Pager from '../components/Pager.jsx'
import { usePageSize } from '../hooks/usePageSize.js'

const today = () => {
  const date = new Date()
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
// How far ahead counts as "soon". Owners chase the fee a few days before the
// cycle turns, not on the day.
const SOON_DAYS = 7

const daysUntil = (date, from) => {
  if (!date) return null
  const target = Date.parse(String(date).slice(0, 10))
  const start = Date.parse(String(from).slice(0, 10))
  if (!Number.isFinite(target) || !Number.isFinite(start)) return null
  return Math.round((target - start) / 86400000)
}

const filters = [
  { id: 'DUE', labelKey: 'rent.filterDue' },
  { id: 'SOON', labelKey: 'rent.filterSoon' },
  { id: 'ALL', labelKey: 'rent.filterEveryone' },
  { id: 'CREDIT', labelKey: 'rent.filterCredit' },
  { id: 'CLEAR', labelKey: 'rent.filterSettled' },
]

export default function RentPage() {
  const { t } = useLanguage()
  const PAGE_SIZE = usePageSize(10, 5)
  const [activeTab, setActiveTab] = useState('dues')
  const [paymentsPage, setPaymentsPage] = useState(0)
  const [balancesPage, setBalancesPage] = useState(0)
  const [counts, setCounts] = useState({})
  const [paymentPage, setPaymentPage] = useState(null)
  const [balancePage, setBalancePage] = useState(null)
  const { selectedHostel } = useHostels()
  const [payments, setPayments] = useState([])
  const [balances, setBalances] = useState([])
  const [residents, setResidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  // one key per filled form: a retry or a double tap resolves to the same payment
  const [paymentKey, setPaymentKey] = useState(() => newPaymentKey())
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [balanceFilter, setBalanceFilter] = useState('DUE')
  const [balanceSearch, setBalanceSearch] = useState('')
  const [form, setForm] = useState({
    residentId: '',
    amount: '',
    paymentDate: today(),
    method: 'UPI',
    referenceNumber: '',
    note: '',
  })

  const hostelId = selectedHostel?.id

  const load = useCallback(async () => {
    const [paymentList, residentList, balanceList] = await Promise.all([
      api.get(`/payments?page=${paymentsPage}&size=${PAGE_SIZE}`, { hostelId }),
      api.get('/residents?size=200', { hostelId }),
      api.get(`/rent-balances?page=${balancesPage}&size=${PAGE_SIZE}&filter=${balanceFilter.toLowerCase()}`, { hostelId }),
    ])
    setPayments(paymentList.content || [])
    setPaymentPage(paymentList)
    setResidents(residentList.content || [])
    setBalances(balanceList.content || [])
    setBalancePage(balanceList)
    // the server counts every resident, not just this page
    setCounts(balanceList.counts || {})
  }, [hostelId, paymentsPage, balancesPage, balanceFilter, PAGE_SIZE])

  useEffect(() => {
    setPaymentsPage(0)
    setBalancesPage(0)
  }, [PAGE_SIZE])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    load()
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [load])

  /** The red due chip: open the payment form with that resident and that amount. */
  function payDue(balance) {
    setError('')
    setSuccess('')
    setPaymentKey(newPaymentKey())
    setForm({
      residentId: balance.residentId,
      amount: String(Number(balance.amountDue)),
      paymentDate: today(),
      method: 'UPI',
      referenceNumber: '',
      note: '',
    })
    setShowForm(true)
    setTimeout(() => {
      document.getElementById('payment-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
  }

  async function submitPayment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const result = await api.post(
        '/payments',
        { ...form, amount: Number(form.amount) },
        { hostelId, headers: { 'Idempotency-Key': paymentKey } },
      )
      setSuccess(
        `Payment recorded. ${money(result.amountDue)} due · ${money(result.rentCredit)} rent credit.`,
      )
      setShowForm(false)
      setPaymentKey(newPaymentKey())
      setForm({
        residentId: '',
        amount: '',
        paymentDate: today(),
        method: 'UPI',
        referenceNumber: '',
        note: '',
      })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const visibleBalances = useMemo(() => {
    const query = balanceSearch.trim().toLowerCase()
    return balances
      .filter((balance) => {
        const due = Number(balance.amountDue)
        const credit = Number(balance.rentCredit)
        // the filter runs in the query; filtering again here emptied the list
        return (
          !query ||
          fuzzyMatch(`${balance.residentName} ${balance.phoneNumber}`, query)
        )
      })
  }, [balances, balanceSearch])

  const monthCollected = payments
    .filter((payment) => String(payment.paymentDate).slice(0, 7) === today().slice(0, 7))
    .reduce((total, payment) => total + Number(payment.amount), 0)
  // the server counts every resident; counting the loaded page here made the
  // summary say "5 residents" beside a badge that said 28
  const residentsDue = counts.due ?? balances.filter((balance) => Number(balance.amountDue) > 0).length
  // Settled residents whose next cycle is about to start: the ones to ask for
  // next month's fee in advance. Anyone already behind belongs under "Has due".
  const residentsSoon = balances.filter((balance) => {
    const days = daysUntil(balance.nextCycleDate, today())
    return Number(balance.amountDue) === 0 && days !== null && days >= 0 && days <= SOON_DAYS
  }).length
  const paymentTotal = paymentPage?.totalElements ?? 0
  const totalCredit = balances.reduce(
    (total, balance) => total + Number(balance.rentCredit),
    0,
  )

  return (
    <div className="page-content feature-page rent-page-mobile-first w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-tablet:pl-[25px] max-tablet:pr-[25px] max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5 wide:pl-14 wide:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-deep-green [.feature-page_&]:mb-[23px] max-mobile:items-start max-mobile:gap-3 max-mobile:[&_h1]:text-[34px] max-narrow:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[31px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 compact:[.mobile-first-page_&]:flex compact:[.mobile-first-page_&]:items-end compact:[.mobile-first-page_&]:justify-between compact:[.mobile-first-page_&]:gap-5 gap-4.5 max-mobile:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
            {t('rent.eyebrow')}
          </p>
          <h1>{t('rent.title')}</h1>
          <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[18px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            {t('rent.subtitle')}
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} />
          {showForm ? t('common.close') : t('act.recordPayment')}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-danger-line-alt [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => load().catch((err) => setError(err.message))}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {success && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-[#f2faf3] text-[#357246] rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-[#d5ead8] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="status"
        >
          {success}
          <button onClick={() => setSuccess('')}>{t('common.dismiss')}</button>
        </div>
      )}
      {showForm && (
        <section id="payment-form" className="payment-entry-panel bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <form
            className="inline-form"
            onSubmit={submitPayment}
          >
            <h2>{t('rent.recordPayment')}</h2>
            <ResidentPicker
              residents={residents}
              value={form.residentId}
              onChange={(residentId) => {
                // the amount is almost always what he owes - type only to change it
                const due = balances.find((b) => b.residentId === residentId)
                const owed = due ? Number(due.amountDue) : 0
                setForm({ ...form, residentId, amount: owed > 0 ? String(owed) : form.amount })
              }}
              balances={balances}
            />
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.paymentAmount')}
                <span className="relative block [&_input]:pr-10">
                  <input
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={form.amount}
                    onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  />
                  {form.amount !== '' && (
                    <button
                      type="button"
                      aria-label={t('common.clear')}
                      title={t('common.clear')}
                      onClick={() => setForm({ ...form, amount: '' })}
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 grid place-items-center rounded-full border-0 bg-transparent text-[22px] leading-none text-text-muted cursor-pointer hover:bg-[#eef2ee] hover:text-ink"
                    >
                      ×
                    </button>
                  )}
                </span>
              </label>
              <label>
                {t('form.paymentDate')}
                <input
                  required
                  type="date"
                  value={form.paymentDate}
                  onChange={(event) =>
                    setForm({ ...form, paymentDate: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.paymentMethod')}
                <select
                  value={form.method}
                  onChange={(event) => setForm({ ...form, method: event.target.value })}
                >
                  <option value="UPI">UPI</option>
                  <option value="CASH">{t('method.CASH')}</option>
                  <option value="BANK_TRANSFER">{t('method.BANK_TRANSFER')}</option>
                </select>
              </label>
              <label>
                Reference number{' '}
                <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
                <input
                  value={form.referenceNumber}
                  onChange={(event) =>
                    setForm({ ...form, referenceNumber: event.target.value })
                  }
                />
              </label>
            </div>
            <label>
              Note <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
              <input
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
              />
            </label>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving || !form.residentId}
              >
                {saving ? 'Saving payment…' : 'Save payment'}
              </button>
            </div>
          </form>
          <Pager
          page={balancePage?.page ?? 0}
          totalPages={balancePage?.totalPages ?? 0}
          totalElements={balancePage?.totalElements ?? 0}
          size={PAGE_SIZE}
          onChange={setBalancesPage}
        />
      </section>
      )}
      <div className="flex grid-cols-[repeat(3,_minmax(0,_1fr))] gap-[9px] mb-3.5 max-mobile:grid-cols-[1fr] overflow-x-auto mt-0 mx-[-14px] mb-3.5 pt-0 px-3.5 pb-[5px] [scroll-snap-type:x_mandatory] compact:mt-0 compact:mx-0 compact:mb-[15px] compact:p-0 compact:[overflow:visible]">
        <div className="text-center bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[13px] min-w-[175px] py-[15px] px-4 [&_span]:block [&_span]:text-text-muted [&_span]:text-[16px] [&_small]:block [&_small]:text-text-muted [&_small]:text-[16px] [&_strong]:block [&_strong]:font-serif [&_strong]:text-[23px] [&_strong]:font-medium [&_strong]:text-forest [&_strong]:mt-1.5 [&_strong]:mx-0 [&_strong]:mb-[3px] flex-[0_0_175px] min-h-26 [scroll-snap-align:start] [&_strong]:wrap-anywhere compact:flex-1 compact:min-w-0 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
          <span>{t('rent.residentsWithDue')}</span>
          <strong>{loading ? '…' : error ? '—' : residentsDue}</strong>
          <small>{t('rent.afterPayments')}</small>
        </div>
        <div className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[13px] min-w-[175px] py-[15px] px-4 [&_span]:block [&_span]:text-text-muted [&_span]:text-[16px] [&_small]:block [&_small]:text-text-muted [&_small]:text-[16px] [&_strong]:block [&_strong]:font-serif [&_strong]:text-[23px] [&_strong]:font-medium [&_strong]:text-forest [&_strong]:mt-1.5 [&_strong]:mx-0 [&_strong]:mb-[3px] flex-[0_0_175px] min-h-26 [scroll-snap-align:start] [&_strong]:wrap-anywhere compact:flex-1 compact:min-w-0 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
          <span>{t('rent.collectedThisMonth')}</span>
          <strong>{loading ? '…' : money(monthCollected)}</strong>
          <small>{t('rent.allPaymentMethods')}</small>
        </div>
        <div className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[13px] min-w-[175px] py-[15px] px-4 [&_span]:block [&_span]:text-text-muted [&_span]:text-[16px] [&_small]:block [&_small]:text-text-muted [&_small]:text-[16px] [&_strong]:block [&_strong]:font-serif [&_strong]:text-[23px] [&_strong]:font-medium [&_strong]:text-forest [&_strong]:mt-1.5 [&_strong]:mx-0 [&_strong]:mb-[3px] flex-[0_0_175px] min-h-26 [scroll-snap-align:start] [&_strong]:wrap-anywhere compact:flex-1 compact:min-w-0 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
          <span>{t('rent.rentCredit')}</span>
          <strong>{loading ? '…' : money(totalCredit)}</strong>
          <small>{t('rent.availableAcross')}</small>
        </div>
      </div>
      <div
        role="tablist"
        aria-label={t('rent.title')}
        className="mb-3.5 grid grid-cols-2 gap-1.5 rounded-[13px] border border-line-soft bg-[rgba(255,_255,_255,_0.9)] p-1.5 shadow-[0_3px_12px_rgba(31,_60,_41,_0.04)]"
      >
        {[
          { id: 'dues', key: 'rent.tabDues', badge: residentsDue },
          { id: 'payments', key: 'rent.tabPayments', badge: paymentTotal },
        ].map(({ id, key, badge }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-[10px] text-[17px] [transition:background_0.16s,_color_0.16s] ${
                isActive
                  ? 'bg-[linear-gradient(160deg,_rgba(122,_197,_137,0.26),_rgba(122,_197,_137,0.12))] font-[750] text-forest shadow-[inset_0_0_0_1px_rgba(63,_139,_88,0.35)]'
                  : 'font-[600] text-[#6d7b6e] hover:bg-[rgba(35,_100,_66,0.06)]'
              }`}
            >
              {t(key)}
              {badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[13px] font-[750] ${
                    isActive ? 'bg-leaf text-white' : 'bg-[#e7efe7] text-[#4b6b52]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {activeTab === 'dues' && (
<section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 min-h-0 max-mobile:min-h-97.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
        <div className="balance-section-heading flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[26px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[17px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-text-muted [&_p:not(.eyebrow)]:m-0 [&_h2]:text-heading-strong">
          <div>
            <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
              {t('rent.paymentStatus')}
            </p>
            <h2>{balanceFilter === 'SOON' ? t('rent.whoIsDueSoon') : t('rent.whoHasDue')}</h2>
            <p>
              {error
                ? t('empty.balancesUnavailable')
                : balanceFilter === 'SOON'
                  ? t('rent.soonSummary', { count: counts.soon ?? residentsSoon })
                  : t('rent.balanceSummary', { count: residentsDue })}
            </p>
          </div>
        </div>
        <div className="pt-0 px-[15px] pb-3.5 grid gap-[11px] compact:grid-cols-[minmax(220px,_1fr)_auto] compact:items-center">
          <label className="flex items-center gap-[9px] min-h-11.5 py-0 px-3 border border-line-faint rounded-[10px] bg-surface text-text-muted [&_input]:w-full [&_input]:min-w-0 [&_input]:min-h-10.5 [&_input]:border-0 [&_input]:[outline:0] [&_input]:bg-transparent [&_input]:text-[#26352a] [&_input]:[font:inherit] [&_input]:text-[18px] border-line">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={balanceSearch}
              onChange={(event) => setBalanceSearch(event.target.value)}
              placeholder={t('rent.searchResident')}
              aria-label={t('empty.searchBalances')}
            />
          </label>
          <div
            className="balance-filter-strip flex gap-[7px] overflow-x-auto pb-[3px] [scrollbar-width:thin] [&_button]:flex-none [&_button]:flex [&_button]:items-center [&_button]:gap-1.5 [&_button]:min-h-10 [&_button]:py-0 [&_button]:px-3 [&_button]:border [&_button]:border-[#e2e8e0] [&_button]:rounded-[10px] [&_button]:bg-surface [&_button]:text-[#687369] [&_button]:text-[17px] [&_button]:whitespace-nowrap [&_button_span]:min-w-4.5 [&_button_span]:h-4.5 [&_button_span]:py-[1px] [&_button_span]:px-[5px] [&_button_span]:rounded-[20px] [&_button_span]:bg-surface [&_button_span]:text-[15px] [&_button_span]:text-center"
            role="group"
            aria-label="Filter residents by balance"
          >
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={
                  balanceFilter === filter.id
                    ? 'active [.balance-filter-strip_button&]:border-[#3d7d51] [.balance-filter-strip_button&]:bg-mint-soft [.balance-filter-strip_button&]:text-forest [.balance-filter-strip_button&]:font-[650] [.balance-filter-strip_button&]:shadow-[0_3px_9px_rgba(51,_112,_67,_0.1)]'
                    : ''
                }
                onClick={() => {
                  setBalanceFilter(filter.id)
                  setBalancesPage(0)
                }}
              >
                {t(filter.labelKey)}
                {filter.id === 'DUE' && !error && <span>{counts.due ?? residentsDue}</span>}
                {filter.id === 'SOON' && !error && <span>{counts.soon ?? residentsSoon}</span>}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
            {t('empty.loadingBalances')}
          </div>
        ) : error ? (
          <div className="py-5.5 px-[15px] text-text-quiet text-center text-[18px]">
            {t('empty.balancesUnavailable')}
          </div>
        ) : visibleBalances.length === 0 ? (
          <div className="py-5.5 px-[15px] text-text-quiet text-center text-[18px]">
            {balanceSearch
              ? 'No residents match that search.'
              : balanceFilter === 'DUE'
                ? 'No residents have rent due.'
                : 'No residents match this filter.'}
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 compact:py-0 compact:px-[15px]">
            {visibleBalances.map((balance) => (
              <Link
                key={balance.residentId}
                to={`/residents/${balance.residentId}?from=rent`}
                className="block [text-decoration:none] text-inherit rounded-[12px] focus-visible:outline-3 focus-visible:outline-accent"
              >
                <BalanceCard balance={balance} hostelName={selectedHostel?.name} onPay={payDue} />
              </Link>
            ))}
          </div>
        )}
      </section>
      )}

      
      {activeTab === 'payments' && (
<section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 min-h-0 max-mobile:min-h-97.5 mt-3.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
        <div className="balance-section-heading compact flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[26px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[17px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-text-muted [&_p:not(.eyebrow)]:m-0 [&_h2]:text-heading-strong">
          <div>
            <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
              {t('rent.paymentHistory')}
            </p>
            <h2>{t('dash.recentPayments')}</h2>
            <p>{t('rent.paymentsRecorded', { count: payments.length })}</p>
          </div>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
            {t('empty.loadingPayments')}
          </div>
        ) : payments.length === 0 ? (
          <div className="py-5.5 px-[15px] text-text-quiet text-center text-[18px]">
            {t('empty.paymentsAppear')}
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 compact:py-0 compact:px-[15px]">
            {payments.map((payment) => (
              <PaymentCard key={payment.id} payment={payment} />
            ))}
          </div>
        )}
        <Pager
          page={paymentPage?.page ?? 0}
          totalPages={paymentPage?.totalPages ?? 0}
          totalElements={paymentPage?.totalElements ?? 0}
          size={PAGE_SIZE}
          onChange={setPaymentsPage}
        />
      </section>
      )}

    </div>
  )
}

function newPaymentKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  // no randomUUID (older browser, or not a secure context): still a real UUID,
  // because the backend parses this as one - a shorter string is a 400
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
