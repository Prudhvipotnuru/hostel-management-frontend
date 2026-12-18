import { BalanceCard, RentDueCard, PaymentCard } from '../components/RentCards.jsx'
import { formatMoney as money } from '../utils/formatters.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import ResidentPicker from '../components/ResidentPicker.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'

const today = () => {
  const date = new Date()
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
const filters = [
  { id: 'DUE', label: 'Has due' },
  { id: 'ALL', label: 'Everyone' },
  { id: 'CREDIT', label: 'Has credit' },
  { id: 'CLEAR', label: 'Settled' },
]

export default function RentPage() {
  const { selectedHostel } = useHostels()
  const [records, setRecords] = useState([])
  const [payments, setPayments] = useState([])
  const [balances, setBalances] = useState([])
  const [residents, setResidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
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

  const load = useCallback(async () => {
    const [rentRecords, paymentList, residentList, balanceList] = await Promise.all([
      api.get('/rent-records?outstandingOnly=true', { hostelId: selectedHostel.id }),
      api.get('/payments', { hostelId: selectedHostel.id }),
      api.get('/residents', { hostelId: selectedHostel.id }),
      api.get('/rent-balances', { hostelId: selectedHostel.id }),
    ])
    setRecords(rentRecords)
    setPayments(paymentList)
    setResidents(residentList)
    setBalances(balanceList)
  }, [selectedHostel])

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

  async function submitPayment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const result = await api.post(
        '/payments',
        { ...form, amount: Number(form.amount) },
        { hostelId: selectedHostel.id },
      )
      setSuccess(
        `Payment recorded. ${money(result.amountDue)} due · ${money(result.rentCredit)} rent credit.`,
      )
      setShowForm(false)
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
        const matchesFilter =
          balanceFilter === 'ALL' ||
          (balanceFilter === 'DUE' && due > 0) ||
          (balanceFilter === 'CREDIT' && credit > 0) ||
          (balanceFilter === 'CLEAR' && due === 0 && credit === 0)
        const matchesSearch =
          !query ||
          `${balance.residentName} ${balance.phoneNumber}`.toLowerCase().includes(query)
        return matchesFilter && matchesSearch
      })
      .sort((a, b) => Number(b.amountDue) - Number(a.amountDue))
  }, [balances, balanceFilter, balanceSearch])

  const monthCollected = payments
    .filter((payment) => String(payment.paymentDate).slice(0, 7) === today().slice(0, 7))
    .reduce((total, payment) => total + Number(payment.amount), 0)
  const residentsDue = balances.filter((balance) => Number(balance.amountDue) > 0).length
  const totalCredit = balances.reduce(
    (total, balance) => total + Number(balance.rentCredit),
    0,
  )

  return (
    <div className="page-content feature-page rent-page-mobile-first w-[min(1320px,_100%)] my-0 mx-auto pt-[38px] px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-[1100px]:pl-[25px] max-[1100px]:pr-[25px] max-[760px]:pt-[23px] max-[760px]:px-[15px] max-[760px]:pb-8.5 min-[1200px]:pl-14 min-[1200px]:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-[#183725] [.feature-page_&]:mb-[23px] max-[760px]:items-start max-[760px]:gap-3 max-[760px]:[&_h1]:text-[30px] max-[430px]:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[27px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 min-[700px]:[.mobile-first-page_&]:flex min-[700px]:[.mobile-first-page_&]:items-end min-[700px]:[.mobile-first-page_&]:justify-between min-[700px]:[.mobile-first-page_&]:gap-5 gap-4.5 max-[760px]:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
            RENT TRACKING
          </p>
          <h1>Rent & payments</h1>
          <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            Rent due is total rent records minus total payments. Extra payments become
            rent credit.
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} />
          {showForm ? 'Close' : 'Record payment'}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#fff6f2] text-[#a34531] rounded-[10px] py-2.5 px-3 text-[12px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[10px] [&_button]:[text-decoration:underline] border-[#f0d5cc] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => load().catch((err) => setError(err.message))}>
            Retry
          </button>
        </div>
      )}
      {success && (
        <div
          className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#f2faf3] text-[#357246] rounded-[10px] py-2.5 px-3 text-[12px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[10px] [&_button]:[text-decoration:underline] border-[#d5ead8] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="status"
        >
          {success}
          <button onClick={() => setSuccess('')}>Dismiss</button>
        </div>
      )}
      {showForm && (
        <section className="payment-entry-panel bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[var(--shadow)] overflow-hidden [&_h2]:m-0 [&_h2]:text-[#203d2c] [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium max-[760px]:rounded-[13px] max-[760px]:p-[17px]">
          <form
            className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
            onSubmit={submitPayment}
          >
            <h2>Record a rent payment</h2>
            <ResidentPicker
              residents={residents}
              value={form.residentId}
              onChange={(residentId) => setForm({ ...form, residentId })}
              balances={balances}
            />
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                Payment amount (₹)
                <input
                  required
                  min="0.01"
                  step="0.01"
                  type="number"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                />
              </label>
              <label>
                Payment date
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
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                Payment method
                <select
                  value={form.method}
                  onChange={(event) => setForm({ ...form, method: event.target.value })}
                >
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank transfer</option>
                </select>
              </label>
              <label>
                Reference number{' '}
                <span className="text-[#a2aaa2] font-normal ml-[3px]">Optional</span>
                <input
                  value={form.referenceNumber}
                  onChange={(event) =>
                    setForm({ ...form, referenceNumber: event.target.value })
                  }
                />
              </label>
            </div>
            <label>
              Note <span className="text-[#a2aaa2] font-normal ml-[3px]">Optional</span>
              <input
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
              />
            </label>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving || !form.residentId}
              >
                {saving ? 'Saving payment…' : 'Save payment'}
              </button>
            </div>
          </form>
        </section>
      )}
      <div className="flex grid-cols-[repeat(3,_minmax(0,_1fr))] gap-[9px] mb-3.5 max-[760px]:grid-cols-[1fr] overflow-x-auto mt-0 mx-[-14px] mb-3.5 pt-0 px-3.5 pb-[5px] [scroll-snap-type:x_mandatory] min-[700px]:mt-0 min-[700px]:mx-0 min-[700px]:mb-[15px] min-[700px]:p-0 min-[700px]:[overflow:visible]">
        <div className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[13px] min-w-[175px] py-[15px] px-4 [&_span]:block [&_span]:text-[#748279] [&_span]:text-[11px] [&_small]:block [&_small]:text-[#8b968d] [&_small]:text-[11px] [&_strong]:block [&_strong]:font-serif [&_strong]:text-[19px] [&_strong]:font-medium [&_strong]:text-[#1e4a31] [&_strong]:mt-1.5 [&_strong]:mx-0 [&_strong]:mb-[3px] flex-[0_0_175px] min-h-26 [scroll-snap-align:start] [&_strong]:wrap-anywhere min-[700px]:flex-1 min-[700px]:min-w-0 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
          <span>Residents with rent due</span>
          <strong>{loading ? '…' : residentsDue}</strong>
          <small>After payments and credits</small>
        </div>
        <div className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[13px] min-w-[175px] py-[15px] px-4 [&_span]:block [&_span]:text-[#748279] [&_span]:text-[11px] [&_small]:block [&_small]:text-[#8b968d] [&_small]:text-[11px] [&_strong]:block [&_strong]:font-serif [&_strong]:text-[19px] [&_strong]:font-medium [&_strong]:text-[#1e4a31] [&_strong]:mt-1.5 [&_strong]:mx-0 [&_strong]:mb-[3px] flex-[0_0_175px] min-h-26 [scroll-snap-align:start] [&_strong]:wrap-anywhere min-[700px]:flex-1 min-[700px]:min-w-0 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
          <span>Collected this month</span>
          <strong>{loading ? '…' : money(monthCollected)}</strong>
          <small>All payment methods</small>
        </div>
        <div className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[13px] min-w-[175px] py-[15px] px-4 [&_span]:block [&_span]:text-[#748279] [&_span]:text-[11px] [&_small]:block [&_small]:text-[#8b968d] [&_small]:text-[11px] [&_strong]:block [&_strong]:font-serif [&_strong]:text-[19px] [&_strong]:font-medium [&_strong]:text-[#1e4a31] [&_strong]:mt-1.5 [&_strong]:mx-0 [&_strong]:mb-[3px] flex-[0_0_175px] min-h-26 [scroll-snap-align:start] [&_strong]:wrap-anywhere min-[700px]:flex-1 min-[700px]:min-w-0 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
          <span>Rent credit</span>
          <strong>{loading ? '…' : money(totalCredit)}</strong>
          <small>Available across residents</small>
        </div>
      </div>
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 min-h-0 max-[760px]:min-h-97.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
        <div className="balance-section-heading flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[22px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[12px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-[#7a857b] [&_p:not(.eyebrow)]:m-0 [&_h2]:text-[#203d2c]">
          <div>
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              PAYMENT STATUS
            </p>
            <h2>Who has rent due?</h2>
            <p>{residentsDue} residents currently have a positive balance.</p>
          </div>
        </div>
        <div className="pt-0 px-[15px] pb-3.5 grid gap-[11px] min-[700px]:grid-cols-[minmax(220px,_1fr)_auto] min-[700px]:items-center">
          <label className="flex items-center gap-[9px] min-h-11.5 py-0 px-3 border border-[#dfe6de] rounded-[10px] bg-[#fff] text-[#79847a] [&_input]:w-full [&_input]:min-w-0 [&_input]:min-h-10.5 [&_input]:border-0 [&_input]:[outline:0] [&_input]:bg-transparent [&_input]:text-[#26352a] [&_input]:[font:inherit] [&_input]:text-[14px] border-[#dfe8e0]">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={balanceSearch}
              onChange={(event) => setBalanceSearch(event.target.value)}
              placeholder="Find resident by name or phone"
              aria-label="Search resident balances"
            />
          </label>
          <div
            className="balance-filter-strip flex gap-[7px] overflow-x-auto pb-[3px] [scrollbar-width:thin] [&_button]:flex-none [&_button]:flex [&_button]:items-center [&_button]:gap-1.5 [&_button]:min-h-10 [&_button]:py-0 [&_button]:px-3 [&_button]:border [&_button]:border-[#e2e8e0] [&_button]:rounded-[10px] [&_button]:bg-[#fff] [&_button]:text-[#687369] [&_button]:text-[12px] [&_button]:whitespace-nowrap [&_button_span]:min-w-4.5 [&_button_span]:h-4.5 [&_button_span]:py-[1px] [&_button_span]:px-[5px] [&_button_span]:rounded-[20px] [&_button_span]:bg-[#fff] [&_button_span]:text-[10px] [&_button_span]:text-center"
            role="group"
            aria-label="Filter residents by balance"
          >
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={
                  balanceFilter === filter.id
                    ? 'active [.balance-filter-strip_button&]:border-[#3d7d51] [.balance-filter-strip_button&]:bg-[#eaf4eb] [.balance-filter-strip_button&]:text-[#245d38] [.balance-filter-strip_button&]:font-[650] [.balance-filter-strip_button&]:shadow-[0_3px_9px_rgba(51,_112,_67,_0.1)]'
                    : ''
                }
                onClick={() => setBalanceFilter(filter.id)}
              >
                {filter.label}
                {filter.id === 'DUE' && <span>{residentsDue}</span>}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-[#8d978e] text-[10px]">
            Loading balances…
          </div>
        ) : visibleBalances.length === 0 ? (
          <div className="py-5.5 px-[15px] text-[#788379] text-center text-[13px]">
            {balanceSearch
              ? 'No residents match that search.'
              : balanceFilter === 'DUE'
                ? 'No residents have rent due.'
                : 'No residents match this filter.'}
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 min-[700px]:py-0 min-[700px]:px-[15px]">
            {visibleBalances.map((balance) => (
              <BalanceCard key={balance.residentId} balance={balance} />
            ))}
          </div>
        )}
      </section>
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 min-h-0 max-[760px]:min-h-97.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
        <div className="balance-section-heading compact flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[22px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[12px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-[#7a857b] [&_p:not(.eyebrow)]:m-0 [&_h2]:text-[#203d2c]">
          <div>
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              DATED CHARGES
            </p>
            <h2>Rent dues</h2>
            <p>Payments are applied to oldest rent records first for this view.</p>
          </div>
          <span className="text-[11px] text-[#738174] whitespace-nowrap pt-5.5">
            {records.length} open
          </span>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-[#8d978e] text-[10px]">
            Loading rent records…
          </div>
        ) : records.length === 0 ? (
          <div className="pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-[#294433] [&_p]:max-w-[395px] [&_p]:text-[#889188] [&_p]:text-[10px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-[760px]:py-16.5 max-[760px]:px-5 text-[#748278]">
            <span className="w-[45px] h-[45px] border border-[#e7ece6] rounded-[14px] bg-[#eaf4eb] text-[#34734a] grid place-items-center">
              <Icon name="receipt" size={23} />
            </span>
            <h2>No rent dues</h2>
            <p>Outstanding records will appear here after rent is due.</p>
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 min-[700px]:py-0 min-[700px]:px-[15px]">
            {records.map((record) => (
              <RentDueCard key={record.id} record={record} />
            ))}
          </div>
        )}
      </section>
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 min-h-0 max-[760px]:min-h-97.5 mt-3.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
        <div className="balance-section-heading compact flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[22px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[12px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-[#7a857b] [&_p:not(.eyebrow)]:m-0 [&_h2]:text-[#203d2c]">
          <div>
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              PAYMENT HISTORY
            </p>
            <h2>Recent payments</h2>
            <p>{payments.length} payments recorded</p>
          </div>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-[#8d978e] text-[10px]">
            Loading payments…
          </div>
        ) : payments.length === 0 ? (
          <div className="py-5.5 px-[15px] text-[#788379] text-center text-[13px]">
            Payments you record will appear here.
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 min-[700px]:py-0 min-[700px]:px-[15px]">
            {payments.map((payment) => (
              <PaymentCard key={payment.id} payment={payment} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
