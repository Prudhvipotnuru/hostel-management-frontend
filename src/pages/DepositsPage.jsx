import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import ResidentPicker from '../components/ResidentPicker.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatDate } from '../utils/formatters.js'

const today = () => {
  const date = new Date()
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

export default function DepositsPage() {
  const { t } = useLanguage()
  const { selectedHostel } = useHostels()
  const [residents, setResidents] = useState([])
  const [residentId, setResidentId] = useState('')
  const [deposit, setDeposit] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    transactionType: 'COLLECTION',
    amount: '',
    transactionDate: today(),
    reason: '',
  })

  const loadResidents = useCallback(async () => {
    const page = await api.get('/residents?size=200', { hostelId: selectedHostel.id })
    const list = page.content || []
    setResidents(list)
    setResidentId((current) =>
      list.some((resident) => resident.id === current) ? current : '',
    )
  }, [selectedHostel])

  const loadDeposit = useCallback(async () => {
    if (!residentId) {
      setDeposit(null)
      return
    }
    setDeposit(
      await api.get(`/residents/${residentId}/deposit-transactions`, {
        hostelId: selectedHostel.id,
      }),
    )
  }, [selectedHostel, residentId])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    loadResidents()
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [loadResidents])

  useEffect(() => {
    loadDeposit().catch((err) => setError(err.message))
  }, [loadDeposit])

  async function submit(event) {
    event.preventDefault()
    if (!residentId) return
    setSaving(true)
    setError('')
    try {
      await api.post(
        `/residents/${residentId}/deposit-transactions`,
        { ...form, amount: Number(form.amount) },
        { hostelId: selectedHostel.id },
      )
      setForm({
        transactionType: 'COLLECTION',
        amount: '',
        transactionDate: today(),
        reason: '',
      })
      setShowForm(false)
      await loadDeposit()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-content feature-page mobile-first-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-tablet:pl-[25px] max-tablet:pr-[25px] max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5 compact:pt-7.5 compact:px-7 compact:pb-10.5 wide:pl-14 wide:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-deep-green [.feature-page_&]:mb-[23px] max-mobile:items-start max-mobile:gap-3 max-mobile:[&_h1]:text-[34px] max-narrow:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[31px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 compact:[.mobile-first-page_&]:flex compact:[.mobile-first-page_&]:items-end compact:[.mobile-first-page_&]:justify-between compact:[.mobile-first-page_&]:gap-5 gap-4.5 max-mobile:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
            {t('dep.eyebrow')}
          </p>
          <h1>{t('dep.title')}</h1>
          <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[18px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            {t('dep.subtitle')}
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
          disabled={!residentId}
        >
          <Icon name="plus" size={17} />
          {showForm ? t('common.close') : t('act.recordTransaction')}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-danger-line-alt [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => loadResidents().catch((err) => setError(err.message))}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {residents.length > 0 && (
        <div className="grid gap-2.5 mb-3.5">
          <ResidentPicker
            residents={residents}
            value={residentId}
            onChange={setResidentId}
          />
          {residentId && (
            <div className="min-w-0 py-[13px] px-[15px] bg-[#eef4ec] border border-[#e2ebdf] rounded-[11px] [&_span]:block [&_strong]:block [&_span]:text-[16px] [&_span]:text-[#738374] [&_strong]:font-serif [&_strong]:text-[26px] [&_strong]:text-[#36543b] [&_strong]:mt-1 max-mobile:min-w-0">
              <span>{t('deposits.currentBalance')}</span>
              <strong>{money(deposit?.balance)}</strong>
            </div>
          )}
        </div>
      )}
      {showForm && residentId && (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <form
            className="inline-form"
            onSubmit={submit}
          >
            <h2>{t('dep.recordTransaction')}</h2>
            <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
              Deposits are separate from rent. Deductions and refunds reduce the available
              deposit balance.
            </p>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.transaction')}
                <select
                  value={form.transactionType}
                  onChange={(event) =>
                    setForm({ ...form, transactionType: event.target.value })
                  }
                >
                  <option value="COLLECTION">{t('deposit.COLLECTION')}</option>
                  <option value="DEDUCTION">{t('deposit.DEDUCTION')}</option>
                  <option value="REFUND">{t('deposit.REFUND')}</option>
                </select>
              </label>
              <label>
                {t('form.amount')}
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                />
              </label>
            </div>
            <label>
              Date
              <input
                required
                type="date"
                value={form.transactionDate}
                onChange={(event) =>
                  setForm({ ...form, transactionDate: event.target.value })
                }
              />
            </label>
            <label>
              Reason{' '}
              <span className="text-text-ghost font-normal ml-[3px]">
                Required for deductions and refunds
              </span>
              <input
                value={form.reason}
                onChange={(event) => setForm({ ...form, reason: event.target.value })}
                required={form.transactionType !== 'COLLECTION'}
              />
            </label>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save transaction'}
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 min-h-0 max-mobile:min-h-97.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
        <div className="balance-section-heading compact flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[26px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[17px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-text-muted [&_p:not(.eyebrow)]:m-0 [&_h2]:text-heading-strong">
          <div>
            <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
              {t('dep.ledger')}
            </p>
            <h2>{residentId ? t('modal.transactionHistory') : t('dep.chooseResident')}</h2>
            <p>
              {residentId
                ? 'Collections, deductions, and refunds for this resident.'
                : t('dep.chooseHint')}
            </p>
          </div>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
            {t('empty.loadingDeposits')}
          </div>
        ) : !residents.length ? (
          <div className="pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-forest-ink [&_p]:max-w-[395px] [&_p]:text-text-muted [&_p]:text-[15px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-mobile:py-16.5 max-mobile:px-5 text-text-muted">
            <span className="w-[45px] h-[45px] border border-line-faint rounded-[14px] bg-mint-soft text-green-mid grid place-items-center">
              <Icon name="safe" size={23} />
            </span>
            <h2>{t('empty.noResidents')}</h2>
            <p>Check in a resident before recording a deposit transaction.</p>
          </div>
        ) : !residentId ? (
          <div className="py-5.5 px-[15px] text-text-quiet text-center text-[18px]">
            {t('dep.selectHint')}
          </div>
        ) : !deposit?.transactions?.length ? (
          <div className="py-5.5 px-[15px] text-text-quiet text-center text-[18px]">
            {t('empty.noDepositTx')}
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 compact:py-0 compact:px-[15px]">
            {deposit.transactions.map((transaction) => (
              <article
                className="deposit-transaction-card min-w-0 border border-line-faint rounded-[12px] bg-surface p-[13px] [&_strong]:text-[18px] [&_strong]:text-ink-soft [&_small]:block [&_small]:text-text-muted [&_small]:text-[16px] [&_small]:leading-[1.45] [&_small]:mt-[3px] flex items-center justify-between gap-3 [&>div]:min-w-0 [&>strong]:flex-none [&>strong]:text-[18px] border-line-faint shadow-[0_3px_12px_rgba(31,_60,_41,_0.025)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease]"
                key={transaction.id}
              >
                <div>
                  <strong>{transaction.transactionType}</strong>
                  <small>
                    {formatDate(transaction.transactionDate)}
                    {transaction.reason ? ` · ${transaction.reason}` : ''}
                  </small>
                </div>
                <strong
                  className={
                    transaction.transactionType === 'COLLECTION'
                      ? '[.deposit-transaction-card_&]:text-[#376945]'
                      : '[.deposit-transaction-card_&]:text-danger-amount'
                  }
                >
                  {transaction.transactionType === 'COLLECTION' ? '+' : '−'}
                  {money(transaction.amount)}
                </strong>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
