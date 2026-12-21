import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../components/Icon.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import Pager from '../components/Pager.jsx'
import { usePageSize } from '../hooks/usePageSize.js'

const today = () => new Date().toISOString().slice(0, 10)

/** Groups beds by room, keeps each room's free beds, and sorts A-1, A-2, A-10. */
function groupRooms(beds) {
  const byRoom = new Map()
  for (const bed of beds) {
    if (bed.status === 'MAINTENANCE') continue
    if (!byRoom.has(bed.roomId)) {
      byRoom.set(bed.roomId, { roomId: bed.roomId, roomNumber: bed.roomNumber, beds: [] })
    }
    byRoom.get(bed.roomId).beds.push(bed)
  }
  return [...byRoom.values()]
    .map((room) => ({
      ...room,
      free: room.beds.filter((bed) => !bed.residentId && bed.status === 'AVAILABLE'),
    }))
    .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }))
}

export default function ResidentsPage() {
  const { t } = useLanguage()
  const [page, setPage] = useState(0)
  const PAGE_SIZE = usePageSize(20, 8)
  const [residentPage, setResidentPage] = useState(null)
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
  const [assignRoomId, setAssignRoomId] = useState('')
  const [roomRates, setRoomRates] = useState({})
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    joinedOn: today(),
    roomId: '',
    bedId: '',
    billingMethod: 'JOINING_DATE',
    cycleDay: '1',
    monthlyRent: '',
    dailyRate: '',
  })

  const load = useCallback(async () => {
    const [residentPage, bedList, rentList, roomPage] = await Promise.all([
      api.get(`/residents?page=${page}&size=${PAGE_SIZE}`, { hostelId: selectedHostel.id }),
      api.get('/beds', { hostelId: selectedHostel.id }),
      api.get('/rent-records?outstandingOnly=true', { hostelId: selectedHostel.id }),
      api.get('/rooms?size=200', { hostelId: selectedHostel.id }),
    ])
    setRoomRates(
      Object.fromEntries((roomPage.content || []).map((room) => [room.id, room])),
    )
    setResidents(residentPage.content || [])
    setResidentPage(residentPage)
    setBeds(bedList)
    setRentRecords(rentList)
  }, [selectedHostel, page, PAGE_SIZE])

  useEffect(() => {
    setPage(0)
  }, [PAGE_SIZE])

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
        roomId: '',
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
      setAssignRoomId('')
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
  const rooms = groupRooms(beds)

  function pickRoom(event, apply) {
    const roomId = event.target.value
    const room = rooms.find((row) => row.roomId === roomId)
    const rates = roomRates[roomId]
    apply(roomId, room?.free[0]?.id || '', rates)
  }

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-tablet:pl-[25px] max-tablet:pr-[25px] max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5 wide:pl-14 wide:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-deep-green [.feature-page_&]:mb-[23px] max-mobile:items-start max-mobile:gap-3 max-mobile:[&_h1]:text-[34px] max-narrow:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[31px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 compact:[.mobile-first-page_&]:flex compact:[.mobile-first-page_&]:items-end compact:[.mobile-first-page_&]:justify-between compact:[.mobile-first-page_&]:gap-5 gap-4.5 max-mobile:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
            {t('res.eyebrow')}
          </p>
          <h1>{t('res.title')}</h1>
          <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[18px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            {t('res.subtitle', { name: selectedHostel.name })}
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} /> {showForm ? t('act.closeForm') : t('act.checkIn')}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-danger-line-alt [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => load().catch((err) => setError(err.message))}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {showForm && (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <form
            className="inline-form"
            onSubmit={checkIn}
          >
            <h2>{t('dash.step2Title')}</h2>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.fullName')}
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </label>
              <label>
                {t('form.phone')}
                <input
                  required
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder={t('form.phonePlaceholder')}
                />
              </label>
            </div>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                Email{' '}
                <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label>
                {t('form.joiningDate')}
                <input
                  required
                  type="date"
                  value={form.joinedOn}
                  onChange={(e) => setForm({ ...form, joinedOn: e.target.value })}
                />
              </label>
            </div>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.billing')}
                <select
                  value={form.billingMethod}
                  onChange={(e) => setForm({ ...form, billingMethod: e.target.value })}
                >
                  <option value="JOINING_DATE">{t('billing.JOINING_DATE')}</option>
                  <option value="FIRST_OF_MONTH">{t('billing.FIRST_OF_MONTH')}</option>
                  <option value="CUSTOM_DAY">{t('billing.CUSTOM_DAY')}</option>
                </select>
              </label>
              {form.billingMethod === 'CUSTOM_DAY' && (
                <label>
                  {t('form.cycleDay')}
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
                {t('form.room')}{' '}
                <span className="text-text-ghost font-normal ml-[3px]">
                  {t('form.assignLater')}
                </span>
                <select
                  value={form.roomId}
                  onChange={(e) => pickRoom(e, (roomId, firstBed, rates) => setForm({
                    ...form,
                    roomId,
                    bedId: firstBed,
                    monthlyRent: rates?.monthlyRent ?? form.monthlyRent,
                    dailyRate: rates?.dailyRate ?? form.dailyRate,
                  }))}
                >
                  <option value="">{t('form.noBedYet')}</option>
                  {rooms.map((room) => (
                    <option key={room.roomId} value={room.roomId} disabled={room.free.length === 0}>
                      {room.roomNumber} ·{' '}
                      {room.free.length === 0
                        ? t('form.roomFull')
                        : t('form.roomFree').replace('{count}', room.free.length)}
                    </option>
                  ))}
                </select>
              </label>
              {form.roomId && (
                <label>
                  {t('form.bed')}
                  <select
                    value={form.bedId}
                    onChange={(e) => setForm({ ...form, bedId: e.target.value })}
                  >
                    {(rooms.find((room) => room.roomId === form.roomId)?.free || []).map((bed, index) => (
                      <option key={bed.id} value={bed.id}>
                        {bed.bedLabel}{index === 0 ? ` · ${t('form.firstFree')}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.monthlyRent')}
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
                {t('form.dailyRate')}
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
            <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
              Rent defaults came from this hostel and can be adjusted for this resident.
              The backend creates the initial prorated and cycle rent records at check-in.
            </p>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving}
              >
                {saving ? 'Saving check-in…' : 'Confirm check-in'}
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 min-h-0 max-mobile:min-h-97.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
        <div className="h-15.5 py-0 px-[19px] border-b border-b-[#eef0ed] flex items-center justify-between max-mobile:py-0 max-mobile:px-3 max-narrow:py-0 max-narrow:px-[9px] border-line-faint">
          <div className="h-8 min-w-65 border border-[#e6eae5] rounded-[5px] text-[#9ba29b] flex gap-2 items-center py-0 px-[9px] text-[15px] max-mobile:min-w-0 max-mobile:w-[54%] max-mobile:text-[14px] [&_input]:w-full [&_input]:border-0 [&_input]:[outline:0] [&_input]:[font:inherit] [&_input]:text-[#425044] [&_input]:text-[15px] [&_input]:bg-transparent [&_input::placeholder]:text-[#9ba29b]">
            <Icon name="search" size={17} />
            <input
              aria-label={t('empty.searchResidents')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('res.searchPlaceholder')}
            />
          </div>
          <span className="text-[17px] text-[#435649] font-[650] [&_span]:text-[#b5bdb5] [&_span]:py-0 [&_span]:px-1">
            {t('res.count', { count: residents.length })}
          </span>
        </div>
        {loading ? (
          <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
            {t('empty.loadingResidents')}
          </div>
        ) : visible.length === 0 ? (
          <div className="pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-forest-ink [&_p]:max-w-[395px] [&_p]:text-text-muted [&_p]:text-[15px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-mobile:py-16.5 max-mobile:px-5 text-text-muted">
            <span className="w-[45px] h-[45px] border border-line-faint rounded-[14px] bg-mint-soft text-green-mid grid place-items-center">
              <Icon name="people" size={23} />
            </span>
            <h2>{residents.length ? t('empty.noMatchingResidents') : t('empty.noResidents')}</h2>
            <p>
              {residents.length
                ? 'Try a different name or phone number.'
                : 'Check in your first resident to create their hostel record and initial rent records.'}
            </p>
            {!residents.length && (
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                onClick={() => setShowForm(true)}
              >
                <Icon name="plus" size={17} /> {t('act.checkIn')}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-auto m-0 pt-0 px-[9px] pb-2.5">
            <table className="[border-collapse:collapse] w-full text-left [white-space:normal] [&_th]:h-7.5 [&_th]:bg-[#f7faf7] [&_th]:text-[#819087] [&_th]:text-[14px] [&_th]:font-[750] [&_th]:tracking-[1px] [&_th]:py-[13px] [&_th]:px-3.5 [&_th:first-child]:pl-[17px] [&_td:first-child]:pl-[17px] [&_th:last-child]:pr-[13px] [&_td:last-child]:pr-[13px] [&_td]:h-[59px] [&_td]:border-t [&_td]:border-t-[#f0f2ef] [&_td]:py-[15px] [&_td]:px-3.5 [&_td]:text-[16px] [&_td]:border-line-faint [&_td]:text-[#435147] [&_td]:[vertical-align:middle] [&_tbody_tr]:[transition:background_0.14s_ease] [&_tbody_tr:hover]:bg-[#f8fbf8] [&_td_strong]:text-[#243d2c] max-mobile:whitespace-nowrap">
              <thead>
                <tr>
                  <th>{t('table.resident')}</th>
                  <th>{t('table.bed')}</th>
                  <th>{t('table.rentCycle')}</th>
                  <th>{t('table.monthlyRent')}</th>
                  <th>{t('table.status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((resident) => (
                  <tr key={resident.id}>
                    <td>
                      <div className="flex items-center gap-2 [&_strong]:block [&_small]:block [&_strong]:text-[14px] [&_strong]:font-[650] [&_strong]:text-[#3b463e] [&_small]:text-[14px] [&_small]:text-[#969e96] [&_small]:mt-1">
                        <span className="mint w-[29px] h-[29px] rounded-[50%] grid place-items-center text-[14px] font-bold text-[#536054] flex-none [&.lavender]:bg-[#eeebf5] [&.lavender]:text-[#716486] [&.peach]:bg-[#f7ece5] [&.peach]:text-[#9d7058] [&.mint]:bg-[#e9f2e9] [&.mint]:text-[#56755a]">
                          {resident.fullName
                            .split(' ')
                            .map((x) => x[0])
                            .slice(0, 2)
                            .join('')}
                        </span>
                        <span>
                          <Link
                            to={`/residents/${resident.id}`}
                            className="font-[650] text-forest [text-decoration:none] hover:underline"
                          >
                            {resident.fullName}
                          </Link>
                          <small>{resident.phoneNumber}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      {resident.roomNumber ? (
                        `Room ${resident.roomNumber} · ${resident.bedLabel}`
                      ) : (
                        <span className="text-[#929a93] text-[16px]!">{t('res.unassigned')}</span>
                      )}
                    </td>
                    <td>
                      {resident.billingMethod === 'CUSTOM_DAY'
                        ? `Every ${resident.cycleDay}`
                        : resident.billingMethod === 'FIRST_OF_MONTH'
                          ? '1st of month'
                          : `${t('res.joiningDate')} · ${resident.cycleDay}`}
                    </td>
                    <td className="font-[650] text-[#39453b]">
                      ₹{Number(resident.monthlyRent || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span
                        className={`inline-flex rounded-[999px] py-1.5 px-[9px] text-[14px] bg-mint-tint text-moss whitespace-nowrap [&.checked_out]:bg-danger-soft [&.checked_out]:text-danger [&.overdue]:bg-danger-soft [&.overdue]:text-danger [&.deduction]:bg-danger-soft [&.deduction]:text-danger [&.due]:bg-[#fff6df] [&.due]:text-[#8f6b1f] [&.upcoming]:bg-[#edf2fb] [&.upcoming]:text-[#4d668f] [&.refund]:bg-danger-soft [&.refund]:text-danger [&.paid]:bg-[#eef5ec] [&.paid]:text-[#527453] [&.collection]:bg-mint-tint [&.collection]:text-moss font-bold tracking-[0.1px] ${resident.status.toLowerCase()}`}
                      >
                        {resident.status === 'ACTIVE' ? t('status.active') : t('status.checkedOut')}
                      </span>
                    </td>
                    <td>
                      {resident.status === 'ACTIVE' && (
                        <div className="flex items-center gap-2.5 max-mobile:flex-col max-mobile:items-start">
                          {!resident.roomNumber && (
                            <button
                              className="border-0 bg-transparent text-green-mid text-[16px] py-1 px-0.5 whitespace-nowrap hover:[text-decoration:underline] font-[650]"
                              onClick={() => {
                                setBedResident(resident)
                                setAssignRoomId('')
                                setBedId('')
                                setAllocationDate(today())
                              }}
                            >
                              Assign bed
                            </button>
                          )}
                          <button
                            className="border-0 bg-transparent text-green-mid text-[16px] py-1 px-0.5 whitespace-nowrap hover:[text-decoration:underline] font-[650]"
                            onClick={() => openRentChange(resident)}
                          >
                            {t('act.changeRent')}
                          </button>
                          <button
                            className="border-0 bg-transparent text-green-mid text-[16px] py-1 px-0.5 whitespace-nowrap hover:[text-decoration:underline] font-[650]"
                            onClick={() => {
                              setCheckoutResident(resident)
                              setCheckoutDate(today())
                            }}
                          >
                            {t('act.checkOut')}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          <Pager
            page={residentPage?.page ?? 0}
            totalPages={residentPage?.totalPages ?? 0}
            totalElements={residentPage?.totalElements ?? 0}
            size={PAGE_SIZE}
            onChange={setPage}
          />
          </div>
        )}
      </section>
      {checkoutResident && (
        <div
          className="fixed inset-0 bg-scrim grid place-items-center p-4.5 z-50"
          role="presentation"
        >
          <section
            className="confirm-modal w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-line-faint bg-surface p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] [&_h2]:font-serif [&_h2]:text-[30px] [&_h2]:font-medium [&_h2]:text-forest-ink [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-2 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[16px] [&>label]:text-label [&>label]:mt-[15px] [&>label_input]:min-h-11 [&>label_input]:border [&>label_input]:border-line [&>label_input]:rounded-[9px] [&>label_input]:py-2 [&>label_input]:px-2.5 [&>label_input]:bg-surface [&>label_input]:text-ink [&>label_input]:[font:inherit] [&>label_input]:text-[18px] max-mobile:p-5 [&>label]:font-[650] [&>label_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_input:focus]:border-accent [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
              {t('modal.checkoutTitle')}
            </p>
            <h2 id="checkout-title">Check out {checkoutResident.fullName}?</h2>
            <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[18px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
              The bed will be released and the resident’s rent, payment, and allocation
              history will remain recorded.
            </p>
            <label>
              {t('form.checkoutDate')}
              <input
                type="date"
                value={checkoutDate}
                onChange={(e) => setCheckoutDate(e.target.value)}
              />
            </label>
            <div className="my-4 mx-0 py-3 px-[13px] bg-[#f5f8f3] border border-[#e7eee4] rounded-[11px] [&_span]:block [&_strong]:block [&_small]:block [&_span]:text-[14px] [&_span]:text-[#7f8b80] [&_strong]:text-[19px] [&_strong]:text-[#3a493c] [&_strong]:my-[5px] [&_strong]:mx-0 [&_small]:text-[14px] [&_small]:text-[#8b958b] [&_small]:leading-[1.5]">
              <span>{t('residents.outstandingRecords')}</span>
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
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-line bg-surface text-moss hover:bg-surface-tint hover:border-line-strong"
                onClick={() => setCheckoutResident(null)}
              >
                Cancel
              </button>
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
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
          className="fixed inset-0 bg-scrim grid place-items-center p-4.5 z-50"
          role="presentation"
        >
          <section
            className="confirm-modal w-[min(520px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-line-faint bg-surface p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] [&_h2]:font-serif [&_h2]:text-[30px] [&_h2]:font-medium [&_h2]:text-forest-ink [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-2 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[16px] [&>label]:text-label [&>label]:mt-[15px] [&>label_input]:min-h-11 [&>label_input]:border [&>label_input]:border-line [&>label_input]:rounded-[9px] [&>label_input]:py-2 [&>label_input]:px-2.5 [&>label_input]:bg-surface [&>label_input]:text-ink [&>label_input]:[font:inherit] [&>label_input]:text-[18px] max-mobile:p-5 [&>label]:font-[650] [&>label_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_input:focus]:border-accent [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rent-change-title"
          >
            <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
              {t('modal.rentTermsTitle')}
            </p>
            <h2 id="rent-change-title">Change rent for {rentEditResident.fullName}</h2>
            {!rentPreview ? (
              <form
                className="inline-form"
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
                    <option value="JOINING_DATE">{t('billing.JOINING_DATE')}</option>
                    <option value="FIRST_OF_MONTH">{t('billing.FIRST_OF_MONTH')}</option>
                    <option value="CUSTOM_DAY">{t('billing.CUSTOM_DAY')}</option>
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
                <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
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
                <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
                  The new terms begin at the next rent-cycle boundary. Existing rent
                  records remain unchanged.
                </p>
                <div className="flex justify-end gap-2 mt-4.5">
                  <button
                    type="button"
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-line bg-surface text-moss hover:bg-surface-tint hover:border-line-strong"
                    onClick={() => setRentEditResident(null)}
                  >
                    Cancel
                  </button>
                  <button
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                    disabled={rentSaving}
                  >
                    {rentSaving ? 'Calculating…' : 'Preview change'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="my-4 mx-0 py-3 px-[13px] bg-[#f5f8f3] border border-[#e7eee4] rounded-[11px] [&_span]:block [&_strong]:block [&_small]:block [&_span]:text-[14px] [&_span]:text-[#7f8b80] [&_strong]:text-[19px] [&_strong]:text-[#3a493c] [&_strong]:my-[5px] [&_strong]:mx-0 [&_small]:text-[14px] [&_small]:text-[#8b958b] [&_small]:leading-[1.5]">
                  <span>Effective date</span>
                  <strong>{rentPreview.effectiveFrom}</strong>
                  <small>
                    New cycle begins {rentPreview.transitionEndsOn}. Transition:{' '}
                    {rentPreview.transitionDays} days × daily rate = ₹
                    {Number(rentPreview.transitionProration).toLocaleString('en-IN')}.
                  </small>
                </div>
                <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
                  New monthly rent: ₹
                  {Number(rentPreview.monthlyRent).toLocaleString('en-IN')} · Daily rate:
                  ₹{Number(rentPreview.dailyRate).toLocaleString('en-IN')}
                </p>
                <div className="flex justify-end gap-2 mt-4.5">
                  <button
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-line bg-surface text-moss hover:bg-surface-tint hover:border-line-strong"
                    onClick={() => setRentPreview(null)}
                  >
                    Edit terms
                  </button>
                  <button
                    className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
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
          className="fixed inset-0 bg-scrim grid place-items-center p-4.5 z-50"
          role="presentation"
        >
          <section
            className="confirm-modal w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-line-faint bg-surface p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] [&_h2]:font-serif [&_h2]:text-[30px] [&_h2]:font-medium [&_h2]:text-forest-ink [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-2 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[16px] [&>label]:text-label [&>label]:mt-[15px] [&>label_input]:min-h-11 [&>label_input]:border [&>label_input]:border-line [&>label_input]:rounded-[9px] [&>label_input]:py-2 [&>label_input]:px-2.5 [&>label_input]:bg-surface [&>label_input]:text-ink [&>label_input]:[font:inherit] [&>label_input]:text-[18px] max-mobile:p-5 [&>label]:font-[650] [&>label_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_input:focus]:border-accent [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-bed-title"
          >
            <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
              BED ALLOCATION
            </p>
            <h2 id="assign-bed-title">Assign a bed to {bedResident.fullName}</h2>
            <form
              className="inline-form"
              onSubmit={assignBed}
            >
              <label>
                {t('form.availableRoom')}
                <select
                  required
                  value={assignRoomId}
                  onChange={(e) => pickRoom(e, (roomId, firstBed) => { setAssignRoomId(roomId); setBedId(firstBed) })}
                >
                  <option value="">{t('form.chooseRoom')}</option>
                  {rooms.map((room) => (
                    <option key={room.roomId} value={room.roomId} disabled={room.free.length === 0}>
                      {room.roomNumber} ·{' '}
                      {room.free.length === 0
                        ? t('form.roomFull')
                        : t('form.roomFree').replace('{count}', room.free.length)}
                    </option>
                  ))}
                </select>
              </label>
              {assignRoomId && (
                <label>
                  {t('form.bed')}
                  <select required value={bedId} onChange={(e) => setBedId(e.target.value)}>
                    {(rooms.find((room) => room.roomId === assignRoomId)?.free || []).map((bed, index) => (
                      <option key={bed.id} value={bed.id}>
                        {bed.bedLabel}{index === 0 ? ` · ${t('form.firstFree')}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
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
                  className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-line bg-surface text-moss hover:bg-surface-tint hover:border-line-strong"
                  onClick={() => setBedResident(null)}
                >
                  Cancel
                </button>
                <button
                  className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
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
