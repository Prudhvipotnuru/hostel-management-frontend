import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useHostels } from '../context/HostelContext.jsx'

export default function CreateHostelPage() {
  const { createHostel } = useHostels()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    address: '',
    defaultMonthlyRent: '',
    defaultDailyRate: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createHostel({
        ...form,
        defaultMonthlyRent:
          form.defaultMonthlyRent === '' ? null : Number(form.defaultMonthlyRent),
        defaultDailyRate:
          form.defaultDailyRate === '' ? null : Number(form.defaultDailyRate),
      })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-content feature-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">GET STARTED</p>
          <h1>Create your hostel</h1>
          <p className="page-subtitle">
            Set up a hostel workspace. You can add more hostels later.
          </p>
        </div>
      </div>
      <section className="panel form-panel">
        <form className="form-stack" onSubmit={submit}>
          <label>
            Hostel name
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Greenview Residency"
            />
          </label>
          <label>
            Address <span className="optional-label">Optional</span>
            <textarea
              rows="2"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Area, city, state"
            />
          </label>
          <div className="form-two-col">
            <label>
              Default monthly rent (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultMonthlyRent}
                onChange={(e) => setForm({ ...form, defaultMonthlyRent: e.target.value })}
                placeholder="Set later or enter amount"
              />
            </label>
            <label>
              Default daily rate (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultDailyRate}
                onChange={(e) => setForm({ ...form, defaultDailyRate: e.target.value })}
                placeholder="Used for prorated rent"
              />
            </label>
          </div>
          <p className="field-help">
            These amounts prefill each resident’s rent at check-in. You can change them
            for individual residents.
          </p>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="form-actions">
            <button className="button-primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create hostel'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
