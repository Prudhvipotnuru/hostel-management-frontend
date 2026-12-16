import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '../layouts/AppLayout.jsx'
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
  const [residents, setResidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ residentId: '', amount: '', paymentDate: today(), method: 'UPI', referenceNumber: '', note: '' })
  const [selectedAllocations, setSelectedAllocations] = useState({})
  const [creditPayment, setCreditPayment] = useState(null)
  const [creditAllocations, setCreditAllocations] = useState({})
  const [creditSaving, setCreditSaving] = useState(false)

  const load = useCallback(async () => {
    const [rentRecords, paymentList, residentList] = await Promise.all([
      api.get('/rent-records?outstandingOnly=true', { hostelId: selectedHostel.id }),
      api.get('/payments', { hostelId: selectedHostel.id }),
      api.get('/residents', { hostelId: selectedHostel.id }),
    ])
    setRecords(rentRecords)
    setPayments(paymentList)
    setResidents(residentList)
  }, [selectedHostel])

  useEffect(() => {
    let active = true
    setLoading(true)
    load().catch((err) => { if (active) setError(err.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [load])

  const residentRecords = useMemo(() => records.filter((record) => record.residentId === form.residentId), [records, form.residentId])
  const allocationTotal = Object.values(selectedAllocations).reduce((total, value) => total + Number(value || 0), 0)

  function chooseResident(residentId) {
    setForm({ ...form, residentId })
    const initial = {}
    records.filter((record) => record.residentId === residentId).forEach((record) => { initial[record.id] = Number(record.outstanding) })
    setSelectedAllocations(initial)
  }

  async function submitPayment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const allocations = Object.entries(selectedAllocations).filter(([, amount]) => Number(amount) > 0)
      .map(([rentRecordId, amount]) => ({ rentRecordId, amount: Number(amount) }))
    try {
      const result = await api.post('/payments', { ...form, amount: Number(form.amount), allocations }, { hostelId: selectedHostel.id })
      setSuccess(`Payment recorded. ${money(result.rentCredit)} remains as unallocated rent credit.`)
      setShowForm(false)
      setForm({ residentId: '', amount: '', paymentDate: today(), method: 'UPI', referenceNumber: '', note: '' })
      setSelectedAllocations({})
      await load()
    } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  function openCreditAllocation(payment) {
    let remaining = Number(payment.rentCredit)
    const initial = {}
    records.filter((record) => record.residentId === payment.residentId).forEach((record) => {
      if (remaining <= 0) return
      const amount = Math.min(remaining, Number(record.outstanding))
      initial[record.id] = amount
      remaining -= amount
    })
    setCreditPayment(payment)
    setCreditAllocations(initial)
  }

  async function confirmCreditAllocation() {
    if (!creditPayment) return
    setCreditSaving(true)
    setError('')
    try {
      const allocations = Object.entries(creditAllocations).filter(([, amount]) => Number(amount) > 0)
        .map(([rentRecordId, amount]) => ({ rentRecordId, amount: Number(amount) }))
      await api.post(`/payments/${creditPayment.id}/allocations`, { allocations }, { hostelId: selectedHostel.id })
      setCreditPayment(null)
      setCreditAllocations({})
      await load()
    } catch (err) { setError(err.message) } finally { setCreditSaving(false) }
  }

  return <div className="page-content feature-page"><div className="page-heading-row"><div><p className="eyebrow">RENT TRACKING</p><h1>Rent & payments</h1><p className="page-subtitle">Rent charges and payments are separate records; balances come from their allocations.</p></div><button className="button-primary" onClick={() => setShowForm((current) => !current)}><Icon name="plus" size={17}/>{showForm ? 'Close form' : 'Record payment'}</button></div>
    {error && <div className="page-error" role="alert">{error}<button onClick={() => load().catch((err) => setError(err.message))}>Retry</button></div>}{success && <div className="page-success" role="status">{success}<button onClick={() => setSuccess('')}>Dismiss</button></div>}
    {showForm && <section className="panel inline-form-panel"><form className="form-stack" onSubmit={submitPayment}><h2>Record a rent payment</h2><div className="form-three-col"><label>Resident<select required value={form.residentId} onChange={(e) => chooseResident(e.target.value)}><option value="">Choose resident</option>{residents.filter((r) => r.status === 'ACTIVE').map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.phoneNumber}</option>)}</select></label><label>Payment amount (₹)<input required min="0.01" step="0.01" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}/></label><label>Payment date<input required type="date" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}/></label></div><div className="form-two-col"><label>Payment method<select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option value="UPI">UPI</option><option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank transfer</option></select></label><label>Reference number <span className="optional-label">Optional</span><input value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}/></label></div>{form.residentId && <div className="allocation-box"><div className="allocation-heading"><strong>Allocate to rent records</strong><span>Unallocated amount becomes rent credit.</span></div>{residentRecords.length === 0 ? <p className="field-help">This resident has no outstanding rent records. The full payment will remain as rent credit.</p> : residentRecords.map((record) => <label className="allocation-row" key={record.id}><input type="checkbox" checked={selectedAllocations[record.id] !== undefined} onChange={(e) => { const next = { ...selectedAllocations }; if (e.target.checked) next[record.id] = Number(record.outstanding); else delete next[record.id]; setSelectedAllocations(next) }}/><span><strong>{record.periodStart} to {record.periodEnd}</strong><small>Due {record.dueDate} · Outstanding {money(record.outstanding)}</small></span><input aria-label={`Allocate to rent record due ${record.dueDate}`} type="number" min="0" max={record.outstanding} step="0.01" disabled={selectedAllocations[record.id] === undefined} value={selectedAllocations[record.id] ?? ''} onChange={(e) => setSelectedAllocations({ ...selectedAllocations, [record.id]: e.target.value })}/></label>)}<div className="allocation-total">Selected allocation: {money(allocationTotal)}</div></div>}<label>Note <span className="optional-label">Optional</span><input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}/></label><div className="form-actions"><button className="button-primary" disabled={saving || !form.residentId}>{saving ? 'Saving payment…' : 'Save payment'}</button></div></form></section>}
    <div className="rent-summary-row"><div className="panel rent-summary-card"><span>Outstanding rent records</span><strong>{loading ? '…' : records.filter((r) => r.status === 'DUE' || r.status === 'OVERDUE').length}</strong><small>Due or overdue</small></div><div className="panel rent-summary-card"><span>Collected this month</span><strong>{loading ? '…' : money(payments.filter((p) => String(p.paymentDate).slice(0, 7) === today().slice(0, 7)).reduce((sum, p) => sum + Number(p.amount), 0))}</strong><small>All payment methods</small></div><div className="panel rent-summary-card"><span>Recent payments</span><strong>{loading ? '…' : payments.length}</strong><small>Recorded for this hostel</small></div></div>
    <section className="panel feature-panel rent-record-panel"><div className="feature-toolbar"><strong className="toolbar-title">Rent dues <span>·</span> {records.length} open records</strong></div>{loading ? <div className="panel-loading">Loading rent records…</div> : records.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="receipt" size={23}/></span><h2>No rent dues</h2><p>Open rent records with an outstanding amount will appear here. New cycle records are generated by the backend.</p></div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>PERIOD</th><th>DUE DATE</th><th>AMOUNT</th><th>PAID</th><th>OUTSTANDING</th><th>STATUS</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><strong>{record.residentName}</strong></td><td>{record.periodStart} – {record.periodEnd}</td><td>{record.dueDate}</td><td>{money(record.amount)}</td><td>{money(record.amountPaid)}</td><td className="amount-cell">{money(record.outstanding)}</td><td><span className={`resident-status ${record.status.toLowerCase()}`}>{record.status}</span></td></tr>)}</tbody></table></div>}</section>
    <section className="panel feature-panel payment-history-panel"><div className="feature-toolbar"><strong className="toolbar-title">Payment history <span>·</span> {payments.length} payments</strong></div>{payments.length > 0 && <div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>DATE</th><th>METHOD</th><th>AMOUNT</th><th>ALLOCATED</th><th>RENT CREDIT</th><th /></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{payment.residentName}</td><td>{payment.paymentDate}</td><td>{payment.method}</td><td>{money(payment.amount)}</td><td>{money(payment.allocatedAmount)}</td><td>{money(payment.rentCredit)}</td><td>{Number(payment.rentCredit) > 0 && <button className="row-action" onClick={() => openCreditAllocation(payment)}>Allocate credit</button>}</td></tr>)}</tbody></table></div>}</section>
    {creditPayment && <div className="modal-scrim" role="presentation"><section className="confirm-modal rent-change-modal" role="dialog" aria-modal="true" aria-labelledby="credit-title"><p className="eyebrow">RENT CREDIT</p><h2 id="credit-title">Allocate {money(creditPayment.rentCredit)} for {creditPayment.residentName}</h2><p className="page-subtitle">Choose outstanding rent records. Any amount left unallocated remains as rent credit.</p>{records.filter((record) => record.residentId === creditPayment.residentId).map((record) => <label className="allocation-row" key={record.id}><input type="checkbox" checked={creditAllocations[record.id] !== undefined} onChange={(e) => { const next = { ...creditAllocations }; if (e.target.checked) next[record.id] = Math.min(Number(record.outstanding), Number(creditPayment.rentCredit)); else delete next[record.id]; setCreditAllocations(next) }}/><span><strong>{record.periodStart} to {record.periodEnd}</strong><small>Due {record.dueDate} · Outstanding {money(record.outstanding)}</small></span><input aria-label={`Allocate credit to ${record.periodStart}`} type="number" min="0" max={record.outstanding} step="0.01" disabled={creditAllocations[record.id] === undefined} value={creditAllocations[record.id] ?? ''} onChange={(e) => setCreditAllocations({ ...creditAllocations, [record.id]: e.target.value })}/></label>)}<div className="modal-actions"><button className="button-secondary" onClick={() => setCreditPayment(null)}>Cancel</button><button className="button-primary" onClick={confirmCreditAllocation} disabled={creditSaving || !Object.values(creditAllocations).some((amount) => Number(amount) > 0)}>{creditSaving ? 'Allocating…' : 'Confirm allocation'}</button></div></section></div>}
  </div>
}
