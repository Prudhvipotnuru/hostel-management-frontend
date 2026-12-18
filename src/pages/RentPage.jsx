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
    <div className="page-content feature-page rent-page-mobile-first">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">RENT TRACKING</p>
          <h1>Rent & payments</h1>
          <p className="page-subtitle">
            Rent due is total rent records minus total payments. Extra payments become
            rent credit.
          </p>
        </div>
        <button
          className="button-primary"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} />
          {showForm ? 'Close' : 'Record payment'}
        </button>
      </div>
      {error && (
        <div className="page-error" role="alert">
          {error}
          <button onClick={() => load().catch((err) => setError(err.message))}>
            Retry
          </button>
        </div>
      )}
      {success && (
        <div className="page-success" role="status">
          {success}
          <button onClick={() => setSuccess('')}>Dismiss</button>
        </div>
      )}
      {showForm && (
        <section className="panel inline-form-panel payment-entry-panel">
          <form className="form-stack" onSubmit={submitPayment}>
            <h2>Record a rent payment</h2>
            <ResidentPicker
              residents={residents}
              value={form.residentId}
              onChange={(residentId) => setForm({ ...form, residentId })}
              balances={balances}
            />
            <div className="form-two-col">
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
            <div className="form-two-col">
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
                Reference number <span className="optional-label">Optional</span>
                <input
                  value={form.referenceNumber}
                  onChange={(event) =>
                    setForm({ ...form, referenceNumber: event.target.value })
                  }
                />
              </label>
            </div>
            <label>
              Note <span className="optional-label">Optional</span>
              <input
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
              />
            </label>
            <div className="form-actions">
              <button className="button-primary" disabled={saving || !form.residentId}>
                {saving ? 'Saving payment…' : 'Save payment'}
              </button>
            </div>
          </form>
        </section>
      )}
      <div className="rent-summary-row">
        <div className="panel rent-summary-card">
          <span>Residents with rent due</span>
          <strong>{loading ? '…' : residentsDue}</strong>
          <small>After payments and credits</small>
        </div>
        <div className="panel rent-summary-card">
          <span>Collected this month</span>
          <strong>{loading ? '…' : money(monthCollected)}</strong>
          <small>All payment methods</small>
        </div>
        <div className="panel rent-summary-card">
          <span>Rent credit</span>
          <strong>{loading ? '…' : money(totalCredit)}</strong>
          <small>Available across residents</small>
        </div>
      </div>
      <section className="panel feature-panel balance-list-panel">
        <div className="balance-section-heading">
          <div>
            <p className="eyebrow">PAYMENT STATUS</p>
            <h2>Who has rent due?</h2>
            <p>{residentsDue} residents currently have a positive balance.</p>
          </div>
        </div>
        <div className="balance-list-controls">
          <label className="balance-search">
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
            className="balance-filter-strip"
            role="group"
            aria-label="Filter residents by balance"
          >
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={balanceFilter === filter.id ? 'active' : ''}
                onClick={() => setBalanceFilter(filter.id)}
              >
                {filter.label}
                {filter.id === 'DUE' && <span>{residentsDue}</span>}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="panel-loading">Loading balances…</div>
        ) : visibleBalances.length === 0 ? (
          <div className="balance-empty">
            {balanceSearch
              ? 'No residents match that search.'
              : balanceFilter === 'DUE'
                ? 'No residents have rent due.'
                : 'No residents match this filter.'}
          </div>
        ) : (
          <div className="balance-card-list">
            {visibleBalances.map((balance) => (
              <BalanceCard key={balance.residentId} balance={balance} />
            ))}
          </div>
        )}
      </section>
      <section className="panel feature-panel rent-record-panel">
        <div className="balance-section-heading compact">
          <div>
            <p className="eyebrow">DATED CHARGES</p>
            <h2>Rent dues</h2>
            <p>Payments are applied to oldest rent records first for this view.</p>
          </div>
          <span className="record-count">{records.length} open</span>
        </div>
        {loading ? (
          <div className="panel-loading">Loading rent records…</div>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <Icon name="receipt" size={23} />
            </span>
            <h2>No rent dues</h2>
            <p>Outstanding records will appear here after rent is due.</p>
          </div>
        ) : (
          <div className="rent-due-card-list">
            {records.map((record) => (
              <RentDueCard key={record.id} record={record} />
            ))}
          </div>
        )}
      </section>
      <section className="panel feature-panel payment-history-panel">
        <div className="balance-section-heading compact">
          <div>
            <p className="eyebrow">PAYMENT HISTORY</p>
            <h2>Recent payments</h2>
            <p>{payments.length} payments recorded</p>
          </div>
        </div>
        {loading ? (
          <div className="panel-loading">Loading payments…</div>
        ) : payments.length === 0 ? (
          <div className="balance-empty">Payments you record will appear here.</div>
        ) : (
          <div className="payment-card-list">
            {payments.map((payment) => (
              <PaymentCard key={payment.id} payment={payment} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
