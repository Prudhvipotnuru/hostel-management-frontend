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
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-[38px] px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-[1100px]:pl-[25px] max-[1100px]:pr-[25px] max-[760px]:pt-[23px] max-[760px]:px-[15px] max-[760px]:pb-8.5 min-[1200px]:pl-14 min-[1200px]:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-[#183725] [.feature-page_&]:mb-[23px] max-[760px]:items-start max-[760px]:gap-3 max-[760px]:[&_h1]:text-[30px] max-[430px]:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[27px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 min-[700px]:[.mobile-first-page_&]:flex min-[700px]:[.mobile-first-page_&]:items-end min-[700px]:[.mobile-first-page_&]:justify-between min-[700px]:[.mobile-first-page_&]:gap-5 gap-4.5 max-[760px]:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
            PEOPLE
          </p>
          <h1>Residents</h1>
          <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            Manage check-ins, rent terms, and resident history for {selectedHostel.name}.
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} /> {showForm ? 'Close form' : 'Check in resident'}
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
      {showForm && (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[var(--shadow)] overflow-hidden [&_h2]:m-0 [&_h2]:text-[#203d2c] [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium max-[760px]:rounded-[13px] max-[760px]:p-[17px]">
          <form
            className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
            onSubmit={checkIn}
          >
            <h2>Check in a resident</h2>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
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
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                Email{' '}
                <span className="text-[#a2aaa2] font-normal ml-[3px]">Optional</span>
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
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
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
                Assign bed{' '}
                <span className="text-[#a2aaa2] font-normal ml-[3px]">
                  Can assign later
                </span>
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
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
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
            <p className="text-[11px] text-[#7e8c81] leading-[1.6] mt-[-7px] mx-0 mb-0">
              Rent defaults came from this hostel and can be adjusted for this resident.
              The backend creates the initial prorated and cycle rent records at check-in.
            </p>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving}
              >
                {saving ? 'Saving check-in…' : 'Confirm check-in'}
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 min-h-0 max-[760px]:min-h-97.5 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
        <div className="h-15.5 py-0 px-[19px] border-b border-b-[#eef0ed] flex items-center justify-between max-[760px]:py-0 max-[760px]:px-3 max-[430px]:py-0 max-[430px]:px-[9px] border-[#edf1ed]">
          <div className="h-8 min-w-65 border border-[#e6eae5] rounded-[5px] text-[#9ba29b] flex gap-2 items-center py-0 px-[9px] text-[10px] max-[760px]:min-w-0 max-[760px]:w-[54%] max-[760px]:text-[9px] [&_input]:w-full [&_input]:border-0 [&_input]:[outline:0] [&_input]:[font:inherit] [&_input]:text-[#425044] [&_input]:text-[10px] [&_input]:bg-transparent [&_input::placeholder]:text-[#9ba29b]">
            <Icon name="search" size={17} />
            <input
              aria-label="Search residents"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or phone"
            />
          </div>
          <span className="text-[12px] text-[#435649] font-[650] [&_span]:text-[#b5bdb5] [&_span]:py-0 [&_span]:px-1">
            {residents.length} residents
          </span>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-[#8d978e] text-[10px]">
            Loading residents…
          </div>
        ) : visible.length === 0 ? (
          <div className="pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-[#294433] [&_p]:max-w-[395px] [&_p]:text-[#889188] [&_p]:text-[10px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-[760px]:py-16.5 max-[760px]:px-5 text-[#748278]">
            <span className="w-[45px] h-[45px] border border-[#e7ece6] rounded-[14px] bg-[#eaf4eb] text-[#34734a] grid place-items-center">
              <Icon name="people" size={23} />
            </span>
            <h2>{residents.length ? 'No matching residents' : 'No residents yet'}</h2>
            <p>
              {residents.length
                ? 'Try a different name or phone number.'
                : 'Check in your first resident to create their hostel record and initial rent records.'}
            </p>
            {!residents.length && (
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                onClick={() => setShowForm(true)}
              >
                <Icon name="plus" size={17} /> Check in resident
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-auto m-0 pt-0 px-[9px] pb-2.5">
            <table className="[border-collapse:collapse] w-full text-left [white-space:normal] [&_th]:h-7.5 [&_th]:bg-[#f7faf7] [&_th]:text-[#819087] [&_th]:text-[9px] [&_th]:font-[750] [&_th]:tracking-[1px] [&_th]:py-[13px] [&_th]:px-3.5 [&_th:first-child]:pl-[17px] [&_td:first-child]:pl-[17px] [&_th:last-child]:pr-[13px] [&_td:last-child]:pr-[13px] [&_td]:h-[59px] [&_td]:border-t [&_td]:border-t-[#f0f2ef] [&_td]:py-[15px] [&_td]:px-3.5 [&_td]:text-[11px] [&_td]:border-[#edf1ed] [&_td]:text-[#435147] [&_td]:[vertical-align:middle] [&_tbody_tr]:[transition:background_0.14s_ease] [&_tbody_tr:hover]:bg-[#f8fbf8] [&_td_strong]:text-[#243d2c] max-[760px]:whitespace-nowrap">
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
                      <div className="flex items-center gap-2 [&_strong]:block [&_small]:block [&_strong]:text-[9px] [&_strong]:font-[650] [&_strong]:text-[#3b463e] [&_small]:text-[8px] [&_small]:text-[#969e96] [&_small]:mt-1">
                        <span className="mint w-[29px] h-[29px] rounded-[50%] grid place-items-center text-[8px] font-bold text-[#536054] flex-none [&.lavender]:bg-[#eeebf5] [&.lavender]:text-[#716486] [&.peach]:bg-[#f7ece5] [&.peach]:text-[#9d7058] [&.mint]:bg-[#e9f2e9] [&.mint]:text-[#56755a]">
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
                        <span className="text-[#929a93] text-[8px]!">Unassigned</span>
                      )}
                    </td>
                    <td>
                      {resident.billingMethod === 'CUSTOM_DAY'
                        ? `Every ${resident.cycleDay}`
                        : resident.billingMethod === 'FIRST_OF_MONTH'
                          ? '1st of month'
                          : `Joining date · ${resident.cycleDay}`}
                    </td>
                    <td className="font-[650] text-[#39453b]">
                      ₹{Number(resident.monthlyRent || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span
                        className={`inline-flex rounded-[999px] py-1.5 px-[9px] text-[9px] bg-[#edf5ee] text-[#41704c] whitespace-nowrap [&.checked_out]:bg-[#fff0e9] [&.checked_out]:text-[#ab513b] [&.overdue]:bg-[#fff0e9] [&.overdue]:text-[#ab513b] [&.deduction]:bg-[#fff0e9] [&.deduction]:text-[#ab513b] [&.due]:bg-[#fff6df] [&.due]:text-[#8f6b1f] [&.upcoming]:bg-[#edf2fb] [&.upcoming]:text-[#4d668f] [&.refund]:bg-[#fff0e9] [&.refund]:text-[#ab513b] [&.paid]:bg-[#eef5ec] [&.paid]:text-[#527453] [&.collection]:bg-[#edf5ee] [&.collection]:text-[#41704c] font-bold tracking-[0.1px] ${resident.status.toLowerCase()}`}
                      >
                        {resident.status === 'ACTIVE' ? 'Active' : 'Checked out'}
                      </span>
                    </td>
                    <td>
                      {resident.status === 'ACTIVE' && (
                        <div className="flex items-center gap-2.5 max-[760px]:flex-col max-[760px]:items-start">
                          {!resident.roomNumber && (
                            <button
                              className="border-0 bg-transparent text-[#34734a] text-[11px] py-1 px-0.5 whitespace-nowrap hover:[text-decoration:underline] font-[650]"
                              onClick={() => {
                                setBedResident(resident)
                                setAllocationDate(today())
                              }}
                            >
                              Assign bed
                            </button>
                          )}
                          <button
                            className="border-0 bg-transparent text-[#34734a] text-[11px] py-1 px-0.5 whitespace-nowrap hover:[text-decoration:underline] font-[650]"
                            onClick={() => openRentChange(resident)}
                          >
                            Change rent
                          </button>
                          <button
                            className="border-0 bg-transparent text-[#34734a] text-[11px] py-1 px-0.5 whitespace-nowrap hover:[text-decoration:underline] font-[650]"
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
        <div
          className="fixed inset-0 bg-[#18221b66] grid place-items-center p-4.5 z-50"
          role="presentation"
        >
          <section
            className="confirm-modal w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-[#e4eae2] bg-[#fff] p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:text-[#1d3c2a] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-2 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[11px] [&>label]:text-[#4b5d50] [&>label]:mt-[15px] [&>label_input]:min-h-11 [&>label_input]:border [&>label_input]:border-[#dfe8e0] [&>label_input]:rounded-[9px] [&>label_input]:py-2 [&>label_input]:px-2.5 [&>label_input]:bg-[#fff] [&>label_input]:text-[#293b2e] [&>label_input]:[font:inherit] [&>label_input]:text-[13px] max-[760px]:p-5 [&>label]:font-[650] [&>label_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              CHECKOUT REVIEW
            </p>
            <h2 id="checkout-title">Check out {checkoutResident.fullName}?</h2>
            <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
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
            <div className="my-4 mx-0 py-3 px-[13px] bg-[#f5f8f3] border border-[#e7eee4] rounded-[11px] [&_span]:block [&_strong]:block [&_small]:block [&_span]:text-[9px] [&_span]:text-[#7f8b80] [&_strong]:text-[16px] [&_strong]:text-[#3a493c] [&_strong]:my-[5px] [&_strong]:mx-0 [&_small]:text-[9px] [&_small]:text-[#8b958b] [&_small]:leading-[1.5]">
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
            <div className="flex justify-end gap-2 mt-4.5">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#dfe8e0] bg-[#fff] text-[#3c5744] hover:bg-[#f4f8f4] hover:border-[#cbd9cd]"
                onClick={() => setCheckoutResident(null)}
              >
                Cancel
              </button>
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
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
        <div
          className="fixed inset-0 bg-[#18221b66] grid place-items-center p-4.5 z-50"
          role="presentation"
        >
          <section
            className="confirm-modal w-[min(520px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-[#e4eae2] bg-[#fff] p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:text-[#1d3c2a] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-2 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[11px] [&>label]:text-[#4b5d50] [&>label]:mt-[15px] [&>label_input]:min-h-11 [&>label_input]:border [&>label_input]:border-[#dfe8e0] [&>label_input]:rounded-[9px] [&>label_input]:py-2 [&>label_input]:px-2.5 [&>label_input]:bg-[#fff] [&>label_input]:text-[#293b2e] [&>label_input]:[font:inherit] [&>label_input]:text-[13px] max-[760px]:p-5 [&>label]:font-[650] [&>label_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rent-change-title"
          >
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              RENT TERMS
            </p>
            <h2 id="rent-change-title">Change rent for {rentEditResident.fullName}</h2>
            {!rentPreview ? (
              <form
                className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
                onSubmit={previewRentChange}
              >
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
                <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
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
                <p className="text-[11px] text-[#7e8c81] leading-[1.6] mt-[-7px] mx-0 mb-0">
                  The new terms begin at the next rent-cycle boundary. Existing rent
                  records remain unchanged.
                </p>
                <div className="flex justify-end gap-2 mt-4.5">
                  <button
                    type="button"
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#dfe8e0] bg-[#fff] text-[#3c5744] hover:bg-[#f4f8f4] hover:border-[#cbd9cd]"
                    onClick={() => setRentEditResident(null)}
                  >
                    Cancel
                  </button>
                  <button
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                    disabled={rentSaving}
                  >
                    {rentSaving ? 'Calculating…' : 'Preview change'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="my-4 mx-0 py-3 px-[13px] bg-[#f5f8f3] border border-[#e7eee4] rounded-[11px] [&_span]:block [&_strong]:block [&_small]:block [&_span]:text-[9px] [&_span]:text-[#7f8b80] [&_strong]:text-[16px] [&_strong]:text-[#3a493c] [&_strong]:my-[5px] [&_strong]:mx-0 [&_small]:text-[9px] [&_small]:text-[#8b958b] [&_small]:leading-[1.5]">
                  <span>Effective date</span>
                  <strong>{rentPreview.effectiveFrom}</strong>
                  <small>
                    New cycle begins {rentPreview.transitionEndsOn}. Transition:{' '}
                    {rentPreview.transitionDays} days × daily rate = ₹
                    {Number(rentPreview.transitionProration).toLocaleString('en-IN')}.
                  </small>
                </div>
                <p className="text-[11px] text-[#7e8c81] leading-[1.6] mt-[-7px] mx-0 mb-0">
                  New monthly rent: ₹
                  {Number(rentPreview.monthlyRent).toLocaleString('en-IN')} · Daily rate:
                  ₹{Number(rentPreview.dailyRate).toLocaleString('en-IN')}
                </p>
                <div className="flex justify-end gap-2 mt-4.5">
                  <button
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#dfe8e0] bg-[#fff] text-[#3c5744] hover:bg-[#f4f8f4] hover:border-[#cbd9cd]"
                    onClick={() => setRentPreview(null)}
                  >
                    Edit terms
                  </button>
                  <button
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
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
        <div
          className="fixed inset-0 bg-[#18221b66] grid place-items-center p-4.5 z-50"
          role="presentation"
        >
          <section
            className="confirm-modal w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-[#e4eae2] bg-[#fff] p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:text-[#1d3c2a] [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-2 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[11px] [&>label]:text-[#4b5d50] [&>label]:mt-[15px] [&>label_input]:min-h-11 [&>label_input]:border [&>label_input]:border-[#dfe8e0] [&>label_input]:rounded-[9px] [&>label_input]:py-2 [&>label_input]:px-2.5 [&>label_input]:bg-[#fff] [&>label_input]:text-[#293b2e] [&>label_input]:[font:inherit] [&>label_input]:text-[13px] max-[760px]:p-5 [&>label]:font-[650] [&>label_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-bed-title"
          >
            <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
              BED ALLOCATION
            </p>
            <h2 id="assign-bed-title">Assign a bed to {bedResident.fullName}</h2>
            <form
              className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
              onSubmit={assignBed}
            >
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
              <div className="flex justify-end gap-2 mt-4.5">
                <button
                  type="button"
                  className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#dfe8e0] bg-[#fff] text-[#3c5744] hover:bg-[#f4f8f4] hover:border-[#cbd9cd]"
                  onClick={() => setBedResident(null)}
                >
                  Cancel
                </button>
                <button
                  className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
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
