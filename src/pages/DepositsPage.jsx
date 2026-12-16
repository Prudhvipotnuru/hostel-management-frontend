import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../layouts/AppLayout.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'

const today = () => new Date().toISOString().slice(0, 10)
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0))

export default function DepositsPage() {
  const { selectedHostel } = useHostels()
  const [residents, setResidents] = useState([])
  const [residentId, setResidentId] = useState('')
  const [deposit, setDeposit] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ transactionType: 'COLLECTION', amount: '', transactionDate: today(), reason: '' })

  const loadResidents = useCallback(async () => {
    const list = await api.get('/residents', { hostelId: selectedHostel.id })
    setResidents(list)
    if (!residentId && list.length) setResidentId(list[0].id)
  }, [selectedHostel, residentId])

  const loadDeposit = useCallback(async () => {
    if (!residentId) { setDeposit(null); return }
    setDeposit(await api.get(`/residents/${residentId}/deposit-transactions`, { hostelId: selectedHostel.id }))
  }, [selectedHostel, residentId])

  useEffect(() => {
    let active = true
    setLoading(true)
    loadResidents().catch((err) => { if (active) setError(err.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loadResidents])

  useEffect(() => { loadDeposit().catch((err) => setError(err.message)) }, [loadDeposit])

  async function submit(event) {
    event.preventDefault()
    if (!residentId) return
    setSaving(true)
    setError('')
    try {
      await api.post(`/residents/${residentId}/deposit-transactions`, { ...form, amount: Number(form.amount) }, { hostelId: selectedHostel.id })
      setForm({ transactionType: 'COLLECTION', amount: '', transactionDate: today(), reason: '' })
      setShowForm(false)
      await loadDeposit()
    } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  return <div className="page-content feature-page"><div className="page-heading-row"><div><p className="eyebrow">SEPARATE FROM RENT</p><h1>Security deposits</h1><p className="page-subtitle">Review deposit balances and their collection, deduction, and refund history.</p></div><button className="button-primary" onClick={() => setShowForm((current) => !current)} disabled={!residents.length}><Icon name="plus" size={17}/>{showForm ? 'Close form' : 'Record transaction'}</button></div>
    {error && <div className="page-error" role="alert">{error}</div>}
    {residents.length > 0 && <div className="deposit-toolbar"><label>Resident<select value={residentId} onChange={(e) => setResidentId(e.target.value)}>{residents.map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.phoneNumber}</option>)}</select></label><div className="deposit-balance"><span>Current deposit balance</span><strong>{money(deposit?.balance)}</strong></div></div>}
    {showForm && <section className="panel inline-form-panel"><form className="form-stack" onSubmit={submit}><h2>Record a deposit transaction</h2><p className="field-help">Deposits are separate from rent. Deductions and refunds reduce the available deposit balance.</p><div className="form-three-col"><label>Transaction<select value={form.transactionType} onChange={(e) => setForm({ ...form, transactionType: e.target.value })}><option value="COLLECTION">Collection</option><option value="DEDUCTION">Deduction</option><option value="REFUND">Refund</option></select></label><label>Amount (₹)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}/></label><label>Date<input required type="date" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}/></label></div><label>Reason <span className="optional-label">Required for deductions and refunds</span><input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required={form.transactionType !== 'COLLECTION'}/></label><div className="form-actions"><button className="button-primary" disabled={saving || !residentId}>{saving ? 'Saving…' : 'Save transaction'}</button></div></form></section>}
    <section className="panel feature-panel"><div className="feature-toolbar"><strong className="toolbar-title">Deposit history</strong></div>{loading ? <div className="panel-loading">Loading deposits…</div> : !residents.length ? <div className="empty-state"><span className="empty-icon"><Icon name="safe" size={23}/></span><h2>No residents to show</h2><p>Check in a resident before recording a deposit transaction.</p></div> : !deposit?.transactions?.length ? <div className="empty-state"><span className="empty-icon"><Icon name="safe" size={23}/></span><h2>No deposit transactions yet</h2><p>Record a collection to start this resident’s deposit history.</p><button className="button-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={17}/> Record collection</button></div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>DATE</th><th>TRANSACTION</th><th>REASON</th><th>AMOUNT</th></tr></thead><tbody>{deposit.transactions.map((transaction) => <tr key={transaction.id}><td>{transaction.transactionDate}</td><td><span className={`resident-status ${transaction.transactionType.toLowerCase()}`}>{transaction.transactionType}</span></td><td>{transaction.reason || '—'}</td><td className="amount-cell">{money(transaction.amount)}</td></tr>)}</tbody></table></div>}</section>
  </div>
}
