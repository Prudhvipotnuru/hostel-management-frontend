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
    <div className="page-content feature-page mobile-first-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">SEPARATE FROM RENT</p>
          <h1>Security deposits</h1>
          <p className="page-subtitle">
            Search by resident name or phone to review and update their deposit.
          </p>
        </div>
        <button
          className="button-primary"
          onClick={() => setShowForm((current) => !current)}
          disabled={!residentId}
        >
          <Icon name="plus" size={17} />
          {showForm ? 'Close' : 'Record transaction'}
        </button>
      </div>
      {error && (
        <div className="page-error" role="alert">
          {error}
          <button onClick={() => loadResidents().catch((err) => setError(err.message))}>
            Retry
          </button>
        </div>
      )}
      {residents.length > 0 && (
        <div className="deposit-mobile-overview">
          <ResidentPicker
            residents={residents}
            value={residentId}
            onChange={setResidentId}
          />
          {residentId && (
            <div className="deposit-balance">
              <span>Current deposit balance</span>
              <strong>{money(deposit?.balance)}</strong>
            </div>
          )}
        </div>
      )}
      {showForm && residentId && (
        <section className="panel inline-form-panel">
          <form className="form-stack" onSubmit={submit}>
            <h2>Record a deposit transaction</h2>
            <p className="field-help">
              Deposits are separate from rent. Deductions and refunds reduce the available
              deposit balance.
            </p>
            <div className="form-two-col">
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
              <span className="optional-label">Required for deductions and refunds</span>
              <input
                value={form.reason}
                onChange={(event) => setForm({ ...form, reason: event.target.value })}
                required={form.transactionType !== 'COLLECTION'}
              />
            </label>
            <div className="form-actions">
              <button className="button-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save transaction'}
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="panel feature-panel deposit-history-mobile">
        <div className="balance-section-heading compact">
          <div>
            <p className="eyebrow">DEPOSIT LEDGER</p>
            <h2>{residentId ? 'Transaction history' : 'Choose a resident'}</h2>
            <p>
              {residentId
                ? 'Collections, deductions, and refunds for this resident.'
                : 'Search above by name or phone number to view their deposit.'}
            </p>
          </div>
        </div>
        {loading ? (
          <div className="panel-loading">Loading residents…</div>
        ) : !residents.length ? (
          <div className="empty-state">
            <span className="empty-icon">
              <Icon name="safe" size={23} />
            </span>
            <h2>No residents to show</h2>
            <p>Check in a resident before recording a deposit transaction.</p>
          </div>
        ) : !residentId ? (
          <div className="balance-empty">
            Select a resident to see their deposit balance and history.
          </div>
        ) : !deposit?.transactions?.length ? (
          <div className="balance-empty">
            No deposit transactions for this resident yet.
          </div>
        ) : (
          <div className="deposit-transaction-list">
            {deposit.transactions.map((transaction) => (
              <article className="deposit-transaction-card" key={transaction.id}>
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
                      ? 'deposit-in'
                      : 'deposit-out'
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
