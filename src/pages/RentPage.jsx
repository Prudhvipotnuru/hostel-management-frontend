import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'

const today = () => {
  const date = new Date()
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0))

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
  const [form, setForm] = useState({ residentId: '', amount: '', paymentDate: today(), method: 'UPI', referenceNumber: '', note: '' })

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
    load().catch((err) => { if (active) setError(err.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [load])

  async function submitPayment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const result = await api.post('/payments', { ...form, amount: Number(form.amount) }, { hostelId: selectedHostel.id })
      setSuccess(`Payment recorded. ${money(result.amountDue)} due · ${money(result.rentCredit)} rent credit.`)
      setShowForm(false)
      setForm({ residentId: '', amount: '', paymentDate: today(), method: 'UPI', referenceNumber: '', note: '' })
      await load()
    } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  const monthCollected = payments.filter((payment) => String(payment.paymentDate).slice(0, 7) === today().slice(0, 7))
    .reduce((total, payment) => total + Number(payment.amount), 0)
  const residentsDue = balances.filter((balance) => Number(balance.amountDue) > 0).length
  const totalCredit = balances.reduce((total, balance) => total + Number(balance.rentCredit), 0)

  return <div className="page-content feature-page">
    <div className="page-heading-row"><div><p className="eyebrow">RENT TRACKING</p><h1>Rent & payments</h1><p className="page-subtitle">A resident’s balance is total rent records minus total payments. Extra payments remain as rent credit.</p></div><button className="button-primary" onClick={() => setShowForm((current) => !current)}><Icon name="plus" size={17}/>{showForm ? 'Close form' : 'Record payment'}</button></div>
    {error && <div className="page-error" role="alert">{error}<button onClick={() => load().catch((err) => setError(err.message))}>Retry</button></div>}
    {success && <div className="page-success" role="status">{success}<button onClick={() => setSuccess('')}>Dismiss</button></div>}
    {showForm && <section className="panel inline-form-panel"><form className="form-stack" onSubmit={submitPayment}><h2>Record a rent payment</h2><div className="form-three-col"><label>Resident<select required value={form.residentId} onChange={(event) => setForm({ ...form, residentId: event.target.value })}><option value="">Choose resident</option>{residents.map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.phoneNumber}{resident.status === 'CHECKED_OUT' ? ' · Checked out' : ''}</option>)}</select></label><label>Payment amount (₹)<input required min="0.01" step="0.01" type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })}/></label><label>Payment date<input required type="date" value={form.paymentDate} onChange={(event) => setForm({ ...form, paymentDate: event.target.value })}/></label></div><div className="form-two-col"><label>Payment method<select value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}><option value="UPI">UPI</option><option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank transfer</option></select></label><label>Reference number <span className="optional-label">Optional</span><input value={form.referenceNumber} onChange={(event) => setForm({ ...form, referenceNumber: event.target.value })}/></label></div><label>Note <span className="optional-label">Optional</span><input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })}/></label><div className="form-actions"><button className="button-primary" disabled={saving || !form.residentId}>{saving ? 'Saving payment…' : 'Save payment'}</button></div></form></section>}
    <div className="rent-summary-row"><div className="panel rent-summary-card"><span>Residents with rent due</span><strong>{loading ? '…' : residentsDue}</strong><small>After payments and credits</small></div><div className="panel rent-summary-card"><span>Collected this month</span><strong>{loading ? '…' : money(monthCollected)}</strong><small>All payment methods</small></div><div className="panel rent-summary-card"><span>Rent credit</span><strong>{loading ? '…' : money(totalCredit)}</strong><small>Available across residents</small></div></div>
    <section className="panel feature-panel rent-record-panel"><div className="feature-toolbar"><strong className="toolbar-title">Resident balances <span>·</span> {balances.length} residents</strong></div>{loading ? <div className="panel-loading">Loading resident balances…</div> : balances.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="people" size={23}/></span><h2>No residents yet</h2><p>Resident rent balances will appear here.</p></div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>TOTAL RENT</th><th>TOTAL PAYMENTS</th><th>AMOUNT DUE</th><th>RENT CREDIT</th></tr></thead><tbody>{balances.map((balance) => <tr key={balance.residentId}><td><strong>{balance.residentName}</strong><small className="table-subtext">{balance.phoneNumber} · {balance.status === 'ACTIVE' ? 'Active' : 'Checked out'}</small></td><td>{money(balance.totalRent)}</td><td>{money(balance.totalPayments)}</td><td className="amount-cell">{money(balance.amountDue)}</td><td>{money(balance.rentCredit)}</td></tr>)}</tbody></table></div>}</section>
    <section className="panel feature-panel rent-record-panel"><div className="feature-toolbar"><strong className="toolbar-title">Rent dues <span>·</span> {records.length} open records</strong></div>{loading ? <div className="panel-loading">Loading rent records…</div> : records.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="receipt" size={23}/></span><h2>No rent dues</h2><p>Outstanding records are calculated after applying resident payments oldest rent first.</p></div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>PERIOD</th><th>DUE DATE</th><th>RENT</th><th>PAYMENTS APPLIED</th><th>AMOUNT DUE</th><th>STATUS</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><strong>{record.residentName}</strong></td><td>{record.periodStart} – {record.periodEnd}</td><td>{record.dueDate}</td><td>{money(record.amount)}</td><td>{money(record.amountPaid)}</td><td className="amount-cell">{money(record.outstanding)}</td><td><span className={`resident-status ${record.status.toLowerCase()}`}>{record.status}</span></td></tr>)}</tbody></table></div>}</section>
    <section className="panel feature-panel payment-history-panel"><div className="feature-toolbar"><strong className="toolbar-title">Payment history <span>·</span> {payments.length} payments</strong></div>{loading ? <div className="panel-loading">Loading payments…</div> : payments.length > 0 && <div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>DATE</th><th>METHOD</th><th>AMOUNT</th><th>REFERENCE</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{payment.residentName}</td><td>{payment.paymentDate}</td><td>{payment.method}</td><td>{money(payment.amount)}</td><td>{payment.referenceNumber || '—'}</td></tr>)}</tbody></table></div>}</section>
  </div>
}
