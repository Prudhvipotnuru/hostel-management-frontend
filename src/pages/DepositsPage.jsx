import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import ResidentPicker from '../components/ResidentPicker.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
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
    const list = await api.get('/residents', { hostelId: selectedHostel.id })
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
    <div className="page-content feature-page mobile-first-page w-[min(1320px,_100%)] my-0 mx-auto pt-[38px] px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-[1100px]:pl-[25px] max-[1100px]:pr-[25px] max-[760px]:pt-[23px] max-[760px]:px-[15px] max-[760px]:pb-8.5 min-[700px]:pt-7.5 min-[700px]:px-7 min-[700px]:pb-10.5 min-[1200px]:pl-14 min-[1200px]:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-[#183725] [.feature-page_&]:mb-[23px] max-[760px]:items-start max-[760px]:gap-3 max-[760px]:[&_h1]:text-[30px] max-[430px]:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[27px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 min-[700px]:[.mobile-first-page_&]:flex min-[700px]:[.mobile-first-page_&]:items-end min-[700px]:[.mobile-first-page_&]:justify-between min-[700px]:[.mobile-first-page_&]:gap-5 gap-4.5 max-[760px]:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
            SEPARATE FROM RENT
          </p>
          <h1>Security deposits</h1>
          <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            Search by resident name or phone to review and update their deposit.
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
          disabled={!residentId}
        >
          <Icon name="plus" size={17} />
          {showForm ? 'Close' : 'Record transaction'}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#fff6f2] text-[#a34531] rounded-[10px] py-2.5 px-3 text-[12px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[10px] [&_button]:[text-decoration:underline] border-[#f0d5cc] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => loadResidents().catch((err) => setError(err.message))}>
            Retry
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
            <div className="min-w-0 py-[13px] px-[15px] bg-[#eef4ec] border border-[#e2ebdf] rounded-[11px] [&_span]:block [&_strong]:block [&_span]:text-[11px] [&_span]:text-[#738374] [&_strong]:font-serif [&_strong]:text-[22px] [&_strong]:text-[#36543b] [&_strong]:mt-1 max-[760px]:min-w-0">
              <span>Current deposit balance</span>
              <strong>{money(deposit?.balance)}</strong>
            </div>
          )}
        </div>
      )}
      {showForm && residentId && (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[var(--shadow)] overflow-hidden [&_h2]:m-0 [&_h2]:text-[#203d2c] [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium max-[760px]:rounded-[13px] max-[760px]:p-[17px]">
          <form
            className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
            onSubmit={submit}
          >
            <h2>Record a deposit transaction</h2>
            <p className="text-[11px] text-[#7e8c81] leading-[1.6] mt-[-7px] mx-0 mb-0">
              Deposits are separate from rent. Deductions and refunds reduce the available
              deposit balance.
            </p>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                Transaction
                <select
                  value={form.transactionType}
                  onChange={(event) =>
                    setForm({ ...form, transactionType: event.target.value })
                  }
                >
                  <option value="COLLECTION">Collection</option>
                  <option value="DEDUCTION">Deduction</option>
                  <option value="REFUND">Refund</option>
                </select>
              </label>
              <label>
                Amount (₹)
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
              <span className="text-[#a2aaa2] font-normal ml-[3px]">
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
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save transaction'}
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 min-h-0 max-[760px]:min-h-97.5 mt-0 mx-0 mb-3.5 pb-2.5 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
        <div className="balance-section-heading compact flex items-start justify-between gap-3 pt-4.5 px-[15px] pb-3 [&.compact]:pb-3 [&_h2]:text-[22px] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-[5px] [&_h2]:font-serif [&_h2]:font-medium [&_p:not(.eyebrow)]:text-[12px] [&_p:not(.eyebrow)]:leading-[1.45] [&_p:not(.eyebrow)]:text-[#7a857b] [&_p:not(.eyebrow)]:m-0 [&_h2]:text-[#203d2c]">
          <div>
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              DEPOSIT LEDGER
            </p>
            <h2>{residentId ? 'Transaction history' : 'Choose a resident'}</h2>
            <p>
              {residentId
                ? 'Collections, deductions, and refunds for this resident.'
                : 'Search above by name or phone number to view their deposit.'}
            </p>
          </div>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-[#8d978e] text-[10px]">
            Loading residents…
          </div>
        ) : !residents.length ? (
          <div className="pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-[#294433] [&_p]:max-w-[395px] [&_p]:text-[#889188] [&_p]:text-[10px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-[760px]:py-16.5 max-[760px]:px-5 text-[#748278]">
            <span className="w-[45px] h-[45px] border border-[#e7ece6] rounded-[14px] bg-[#eaf4eb] text-[#34734a] grid place-items-center">
              <Icon name="safe" size={23} />
            </span>
            <h2>No residents to show</h2>
            <p>Check in a resident before recording a deposit transaction.</p>
          </div>
        ) : !residentId ? (
          <div className="py-5.5 px-[15px] text-[#788379] text-center text-[13px]">
            Select a resident to see their deposit balance and history.
          </div>
        ) : !deposit?.transactions?.length ? (
          <div className="py-5.5 px-[15px] text-[#788379] text-center text-[13px]">
            No deposit transactions for this resident yet.
          </div>
        ) : (
          <div className="grid gap-[9px] py-0 px-3 min-[700px]:py-0 min-[700px]:px-[15px]">
            {deposit.transactions.map((transaction) => (
              <article
                className="deposit-transaction-card min-w-0 border border-[#e8ece7] rounded-[12px] bg-[#fff] p-[13px] [&_strong]:text-[13px] [&_strong]:text-[#2c382e] [&_small]:block [&_small]:text-[#828c83] [&_small]:text-[11px] [&_small]:leading-[1.45] [&_small]:mt-[3px] flex items-center justify-between gap-3 [&>div]:min-w-0 [&>strong]:flex-none [&>strong]:text-[14px] border-[#e6ece6] shadow-[0_3px_12px_rgba(31,_60,_41,_0.025)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease]"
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
                      : '[.deposit-transaction-card_&]:text-[#a84e38]'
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
