import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'

const today = () => new Date().toISOString().slice(0, 10)

export default function ResidentsPage() {
  const { selectedHostel } = useHostels()
  const [residents, setResidents] = useState([])
  const [beds, setBeds] = useState([])
  const [rentRecords, setRentRecords] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [checkoutResident, setCheckoutResident] = useState(null)
  const [checkoutDate, setCheckoutDate] = useState(today())
  const [checkoutSaving, setCheckoutSaving] = useState(false)
  const [rentEditResident, setRentEditResident] = useState(null)
  const [rentForm, setRentForm] = useState({
    billingMethod: 'JOINING_DATE',
    cycleDay: '1',
    monthlyRent: '',
    dailyRate: '',
  })
  const [rentPreview, setRentPreview] = useState(null)
  const [rentSaving, setRentSaving] = useState(false)
  const [bedResident, setBedResident] = useState(null)
  const [allocationDate, setAllocationDate] = useState(today())
  const [bedId, setBedId] = useState('')
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    joinedOn: today(),
    bedId: '',
    billingMethod: 'JOINING_DATE',
    cycleDay: '1',
    monthlyRent: '',
    dailyRate: '',
  })

  const load = useCallback(async () => {
    const [residentList, bedList, rentList] = await Promise.all([
      api.get('/residents', { hostelId: selectedHostel.id }),
      api.get('/beds', { hostelId: selectedHostel.id }),
      api.get('/rent-records?outstandingOnly=true', { hostelId: selectedHostel.id }),
    ])
    setResidents(residentList)
    setBeds(bedList)
    setRentRecords(rentList)
  }, [selectedHostel])

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([load(), api.get('/hostels')])
      .then(([, hostels]) => {
        if (!active) return
        const current = hostels.find((item) => item.id === selectedHostel.id)
        setForm((prev) => ({
          ...prev,
          monthlyRent: current?.defaultMonthlyRent ?? '',
          dailyRate: current?.defaultDailyRate ?? '',
        }))
        setError('')
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [load, selectedHostel])

  async function checkIn(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      ...form,
      bedId: form.bedId || null,
      email: form.email || null,
      monthlyRent: Number(form.monthlyRent),
      dailyRate: Number(form.dailyRate),
      cycleDay: form.billingMethod === 'CUSTOM_DAY' ? Number(form.cycleDay) : null,
    }
    try {
      await api.post('/residents', payload, { hostelId: selectedHostel.id })
      setShowForm(false)
      setForm((prev) => ({
        fullName: '',
        phoneNumber: '',
        email: '',
        joinedOn: today(),
        bedId: '',
        billingMethod: 'JOINING_DATE',
        cycleDay: '1',
        monthlyRent: prev.monthlyRent,
        dailyRate: prev.dailyRate,
      }))
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmCheckout() {
    if (!checkoutResident) return
    setCheckoutSaving(true)
    setError('')
    try {
      await api.post(
        `/residents/${checkoutResident.id}/checkouts`,
        { checkedOutOn: checkoutDate },
        { hostelId: selectedHostel.id },
      )
      setCheckoutResident(null)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setCheckoutSaving(false)
    }
  }

  function openRentChange(resident) {
    setRentEditResident(resident)
    setRentPreview(null)
    setRentForm({
      billingMethod: resident.billingMethod || 'JOINING_DATE',
      cycleDay: String(resident.cycleDay || 1),
      monthlyRent: String(resident.monthlyRent ?? ''),
      dailyRate: String(resident.dailyRate ?? ''),
    })
  }

  async function previewRentChange(event) {
    event.preventDefault()
    setRentSaving(true)
    setError('')
    try {
      const payload = {
        ...rentForm,
        cycleDay:
          rentForm.billingMethod === 'CUSTOM_DAY' ? Number(rentForm.cycleDay) : null,
        monthlyRent: Number(rentForm.monthlyRent),
        dailyRate: Number(rentForm.dailyRate),
      }
      const preview = await api.post(
        `/residents/${rentEditResident.id}/rent-terms/preview`,
        payload,
        { hostelId: selectedHostel.id },
      )
      setRentPreview({ ...preview, payload })
    } catch (err) {
      setError(err.message)
    } finally {
      setRentSaving(false)
    }
  }

  async function confirmRentChange() {
    if (!rentEditResident || !rentPreview) return
    setRentSaving(true)
    setError('')
    try {
      await api.patch(
        `/residents/${rentEditResident.id}/rent-terms`,
        rentPreview.payload,
        { hostelId: selectedHostel.id },
      )
      setRentEditResident(null)
      setRentPreview(null)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setRentSaving(false)
    }
  }

  async function assignBed(event) {
    event.preventDefault()
    if (!bedResident || !bedId) return
    setSaving(true)
    setError('')
    try {
      await api.post(
        `/residents/${bedResident.id}/bed-allocations`,
        { bedId, startedOn: allocationDate },
        { hostelId: selectedHostel.id },
      )
      setBedResident(null)
      setBedId('')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const visible = residents.filter((resident) =>
    `${resident.fullName} ${resident.phoneNumber}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )
  const availableBeds = beds.filter(
    (bed) => !bed.residentId && bed.status === 'AVAILABLE',
  )

  return (
    <div className="page-content feature-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">PEOPLE</p>
          <h1>Residents</h1>
          <p className="page-subtitle">
            Manage check-ins, rent terms, and resident history for {selectedHostel.name}.
          </p>
        </div>
        <button
          className="button-primary"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} /> {showForm ? 'Close form' : 'Check in resident'}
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
      {showForm && (
        <section className="panel inline-form-panel">
          <form className="form-stack" onSubmit={checkIn}>
            <h2>Check in a resident</h2>
            <div className="form-two-col">
              <label>
                Full name
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </label>
              <label>
                Phone number
                <input
                  required
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="Resident's unique phone number"
                />
              </label>
            </div>
            <div className="form-two-col">
              <label>
                Email <span className="optional-label">Optional</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label>
                Joining date
                <input
                  required
                  type="date"
                  value={form.joinedOn}
                  onChange={(e) => setForm({ ...form, joinedOn: e.target.value })}
                />
              </label>
            </div>
            <div className="form-two-col">
              <label>
                Billing approach
                <select
                  value={form.billingMethod}
                  onChange={(e) => setForm({ ...form, billingMethod: e.target.value })}
                >
                  <option value="JOINING_DATE">Joining date</option>
                  <option value="FIRST_OF_MONTH">First of each month</option>
                  <option value="CUSTOM_DAY">Custom cycle date</option>
                </select>
              </label>
              {form.billingMethod === 'CUSTOM_DAY' && (
                <label>
                  Cycle day
                  <input
                    required
                    type="number"
                    min="1"
                    max="31"
                    value={form.cycleDay}
                    onChange={(e) => setForm({ ...form, cycleDay: e.target.value })}
                  />
                </label>
              )}
              <label>
                Assign bed <span className="optional-label">Can assign later</span>
                <select
                  value={form.bedId}
                  onChange={(e) => setForm({ ...form, bedId: e.target.value })}
                >
                  <option value="">No bed yet</option>
                  {availableBeds.map((bed) => (
                    <option key={bed.id} value={bed.id}>
                      Room {bed.roomNumber} · {bed.bedLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-two-col">
              <label>
                Monthly rent (₹)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthlyRent}
                  onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                />
              </label>
              <label>
                Daily rate (₹)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.dailyRate}
                  onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
                />
              </label>
            </div>
            <p className="field-help">
              Rent defaults came from this hostel and can be adjusted for this resident.
              The backend creates the initial prorated and cycle rent records at check-in.
            </p>
            <div className="form-actions">
              <button className="button-primary" disabled={saving}>
                {saving ? 'Saving check-in…' : 'Confirm check-in'}
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="panel feature-panel">
        <div className="feature-toolbar">
          <div className="search-field">
            <Icon name="search" size={17} />
            <input
              aria-label="Search residents"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or phone"
            />
          </div>
          <span className="toolbar-title">{residents.length} residents</span>
        </div>
        {loading ? (
          <div className="panel-loading">Loading residents…</div>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <Icon name="people" size={23} />
            </span>
            <h2>{residents.length ? 'No matching residents' : 'No residents yet'}</h2>
            <p>
              {residents.length
                ? 'Try a different name or phone number.'
                : 'Check in your first resident to create their hostel record and initial rent records.'}
            </p>
            {!residents.length && (
              <button className="button-primary" onClick={() => setShowForm(true)}>
                <Icon name="plus" size={17} /> Check in resident
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table residents-table">
              <thead>
                <tr>
                  <th>RESIDENT</th>
                  <th>BED</th>
                  <th>RENT CYCLE</th>
                  <th>MONTHLY RENT</th>
                  <th>STATUS</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((resident) => (
                  <tr key={resident.id}>
                    <td>
                      <div className="person-cell">
                        <span className="person-avatar mint">
                          {resident.fullName
                            .split(' ')
                            .map((x) => x[0])
                            .slice(0, 2)
                            .join('')}
                        </span>
                        <span>
                          <strong>{resident.fullName}</strong>
                          <small>{resident.phoneNumber}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      {resident.roomNumber ? (
                        `Room ${resident.roomNumber} · ${resident.bedLabel}`
                      ) : (
                        <span className="muted-cell">Unassigned</span>
                      )}
                    </td>
                    <td>
                      {resident.billingMethod === 'CUSTOM_DAY'
                        ? `Every ${resident.cycleDay}`
                        : resident.billingMethod === 'FIRST_OF_MONTH'
                          ? '1st of month'
                          : `Joining date · ${resident.cycleDay}`}
                    </td>
                    <td className="amount-cell">
                      ₹{Number(resident.monthlyRent || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span
                        className={`resident-status ${resident.status.toLowerCase()}`}
                      >
                        {resident.status === 'ACTIVE' ? 'Active' : 'Checked out'}
                      </span>
                    </td>
                    <td>
                      {resident.status === 'ACTIVE' && (
                        <div className="table-actions">
                          {!resident.roomNumber && (
                            <button
                              className="row-action"
                              onClick={() => {
                                setBedResident(resident)
                                setAllocationDate(today())
                              }}
                            >
                              Assign bed
                            </button>
                          )}
                          <button
                            className="row-action"
                            onClick={() => openRentChange(resident)}
                          >
                            Change rent
                          </button>
                          <button
                            className="row-action"
                            onClick={() => {
                              setCheckoutResident(resident)
                              setCheckoutDate(today())
                            }}
                          >
                            Check out
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {checkoutResident && (
        <div className="modal-scrim" role="presentation">
          <section
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            <p className="eyebrow">CHECKOUT REVIEW</p>
            <h2 id="checkout-title">Check out {checkoutResident.fullName}?</h2>
            <p className="page-subtitle">
              The bed will be released and the resident’s rent, payment, and allocation
              history will remain recorded.
            </p>
            <label>
              Checkout date
              <input
                type="date"
                value={checkoutDate}
                onChange={(e) => setCheckoutDate(e.target.value)}
              />
            </label>
            <div className="checkout-balance">
              <span>Outstanding rent records</span>
              <strong>
                ₹
                {rentRecords
                  .filter((record) => record.residentId === checkoutResident.id)
                  .reduce((sum, record) => sum + Number(record.outstanding), 0)
                  .toLocaleString('en-IN')}
              </strong>
              <small>Outstanding rent does not prevent checkout.</small>
            </div>
            <div className="modal-actions">
              <button
                className="button-secondary"
                onClick={() => setCheckoutResident(null)}
              >
                Cancel
              </button>
              <button
                className="button-primary"
                onClick={confirmCheckout}
                disabled={checkoutSaving}
              >
                {checkoutSaving ? 'Checking out…' : 'Confirm checkout'}
              </button>
            </div>
          </section>
        </div>
      )}
      {rentEditResident && (
        <div className="modal-scrim" role="presentation">
          <section
            className="confirm-modal rent-change-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rent-change-title"
          >
            <p className="eyebrow">RENT TERMS</p>
            <h2 id="rent-change-title">Change rent for {rentEditResident.fullName}</h2>
            {!rentPreview ? (
              <form className="form-stack" onSubmit={previewRentChange}>
                <label>
                  Billing approach
                  <select
                    value={rentForm.billingMethod}
                    onChange={(e) =>
                      setRentForm({ ...rentForm, billingMethod: e.target.value })
                    }
                  >
                    <option value="JOINING_DATE">Joining date</option>
                    <option value="FIRST_OF_MONTH">First of each month</option>
                    <option value="CUSTOM_DAY">Custom cycle date</option>
                  </select>
                </label>
                {rentForm.billingMethod === 'CUSTOM_DAY' && (
                  <label>
                    Cycle day
                    <input
                      type="number"
                      min="1"
                      max="31"
                      required
                      value={rentForm.cycleDay}
                      onChange={(e) =>
                        setRentForm({ ...rentForm, cycleDay: e.target.value })
                      }
                    />
                  </label>
                )}
                <div className="form-two-col">
                  <label>
                    Monthly rent (₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={rentForm.monthlyRent}
                      onChange={(e) =>
                        setRentForm({ ...rentForm, monthlyRent: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Daily rate (₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={rentForm.dailyRate}
                      onChange={(e) =>
                        setRentForm({ ...rentForm, dailyRate: e.target.value })
                      }
                    />
                  </label>
                </div>
                <p className="field-help">
                  The new terms begin at the next rent-cycle boundary. Existing rent
                  records remain unchanged.
                </p>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setRentEditResident(null)}
                  >
                    Cancel
                  </button>
                  <button className="button-primary" disabled={rentSaving}>
                    {rentSaving ? 'Calculating…' : 'Preview change'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="checkout-balance">
                  <span>Effective date</span>
                  <strong>{rentPreview.effectiveFrom}</strong>
                  <small>
                    New cycle begins {rentPreview.transitionEndsOn}. Transition:{' '}
                    {rentPreview.transitionDays} days × daily rate = ₹
                    {Number(rentPreview.transitionProration).toLocaleString('en-IN')}.
                  </small>
                </div>
                <p className="field-help">
                  New monthly rent: ₹
                  {Number(rentPreview.monthlyRent).toLocaleString('en-IN')} · Daily rate:
                  ₹{Number(rentPreview.dailyRate).toLocaleString('en-IN')}
                </p>
                <div className="modal-actions">
                  <button
                    className="button-secondary"
                    onClick={() => setRentPreview(null)}
                  >
                    Edit terms
                  </button>
                  <button
                    className="button-primary"
                    onClick={confirmRentChange}
                    disabled={rentSaving}
                  >
                    {rentSaving ? 'Saving…' : 'Confirm change'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
      {bedResident && (
        <div className="modal-scrim" role="presentation">
          <section
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-bed-title"
          >
            <p className="eyebrow">BED ALLOCATION</p>
            <h2 id="assign-bed-title">Assign a bed to {bedResident.fullName}</h2>
            <form className="form-stack" onSubmit={assignBed}>
              <label>
                Available bed
                <select required value={bedId} onChange={(e) => setBedId(e.target.value)}>
                  <option value="">Choose a bed</option>
                  {availableBeds.map((bed) => (
                    <option key={bed.id} value={bed.id}>
                      Room {bed.roomNumber} · {bed.bedLabel}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Allocation start date
                <input
                  type="date"
                  required
                  value={allocationDate}
                  onChange={(e) => setAllocationDate(e.target.value)}
                />
              </label>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setBedResident(null)}
                >
                  Cancel
                </button>
                <button
                  className="button-primary"
                  disabled={saving || !availableBeds.length}
                >
                  {saving ? 'Assigning…' : 'Assign bed'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
