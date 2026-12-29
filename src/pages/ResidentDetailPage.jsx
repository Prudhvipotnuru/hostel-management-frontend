import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Link, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatDate, formatMoney as money, formatPeriod } from '../utils/formatters.js'
import { isoDay, shortDay } from '../utils/billing.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import CheckoutDialog from '../components/CheckoutDialog.jsx'
import { useDialogClose } from '../utils/dialog.js'

const CARD =
  'rounded-[15px] border border-line-soft bg-[rgba(255,_255,_255,0.94)] p-4 shadow-[0_3px_12px_rgba(31,_60,_41,0.04)]'
const LABEL = 'block text-[14px] font-[600] text-text-muted'
const VALUE = 'block text-[18px] font-[650] text-[#22362a] mt-0.5'
const INPUT =
  'w-full min-h-12 rounded-[9px] border border-line px-3 text-[17px] text-ink outline-none focus:border-accent focus:shadow-[0_0_0_3px_rgba(89,_151,_105,0.13)]'
const BTN =
  'min-h-12 rounded-[10px] px-4 text-[16px] font-[650] border border-accent-strong text-white bg-[linear-gradient(135deg,_#347d50,_#236442)] disabled:opacity-50'
const BTN_GHOST =
  'min-h-12 rounded-[10px] px-4 text-[16px] font-[650] border border-line bg-surface text-ink'

function Field({ label, children }) {
  return (
    <div>
      <span className={LABEL}>{label}</span>
      <span className={VALUE}>{children}</span>
    </div>
  )
}

/** Every room with its free beds, so a full room can be shown rather than hidden. */
const round2 = (n) => Math.round(n * 100) / 100
const roundTo10 = (value, up) => (up ? Math.ceil(value / 10) * 10 : Math.floor(value / 10) * 10)
const daysBetween = (from, to) => Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000)
const dayBefore = (iso) => {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() - 1)
  return isoDay(d)
}

function roomsFrom(beds) {
  const byRoom = new Map()
  for (const bed of beds) {
    if (bed.status === 'MAINTENANCE') continue
    if (!byRoom.has(bed.roomId)) {
      byRoom.set(bed.roomId, {
        roomId: bed.roomId,
        roomNumber: bed.roomNumber,
        note: bed.note,
        monthlyRent: bed.monthlyRent,
        dailyRate: bed.dailyRate,
        free: [],
      })
    }
    if (!bed.residentId && bed.status === 'AVAILABLE') byRoom.get(bed.roomId).free.push(bed)
  }
  return [...byRoom.values()].sort((a, b) =>
    a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }),
  )
}

export default function ResidentDetailPage() {
  const { residentId } = useParams()
  const [searchParams] = useSearchParams()
  const cameFrom = searchParams.get('from')
  const { selectedHostel } = useHostels()
  const { t } = useLanguage()

  const [detail, setDetail] = useState(null)
  const hasMoney = detail
    ? Number(detail.totalPaid) > 0 || Number(detail.depositBalance) > 0
    : false
  const [payments, setPayments] = useState([])
  const [statement, setStatement] = useState([])
  const [allLedger, setAllLedger] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [editProfile, setEditProfile] = useState(false)
  const [profile, setProfile] = useState({ fullName: '', phoneNumber: '', email: '' })
  const [editTerms, setEditTerms] = useState(false)
  const [terms, setTerms] = useState({ billingMethod: 'JOINING_DATE', cycleDay: 1, monthlyRent: '', dailyRate: '' })
  const [saving, setSaving] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const moveBackdrop = useDialogClose(() => setMoveOpen(false))
  const [freeRooms, setFreeRooms] = useState([])
  const [pickedRoom, setPickedRoom] = useState('')
  const [moveRent, setMoveRent] = useState('')
  const [moveRentChange, setMoveRentChange] = useState('NEXT_CYCLE')
  const [moveStep, setMoveStep] = useState(1)
  const [roomQuery, setRoomQuery] = useState('')
  const [showFullRooms, setShowFullRooms] = useState(false)
  const [moveOldRate, setMoveOldRate] = useState('')
  const [moveNewRate, setMoveNewRate] = useState('')
  const [moving, setMoving] = useState(false)
  const [moveError, setMoveError] = useState('')
  const [movedTo, setMovedTo] = useState('')

  // One chronological list of debits and credits with a running balance, the
  // way a bank statement reads. Charges and receipts are the same ledger seen
  // from two sides; splitting them into separate cards is what made "where did
  // my payment go?" a question.
  // The two endpoints serialise their timestamps differently - one with a
  // +05:30 offset, the other as UTC - so comparing them as strings puts a later
  // event before an earlier one. Parse to a number, and tolerate either an ISO
  // string or an epoch value.
  const timestamp = (value, fallback) => {
    if (value === null || value === undefined || value === '') {
      const parsed = Date.parse(fallback)
      return Number.isFinite(parsed) ? parsed : 0
    }
    const parsed = typeof value === 'number' ? value : Date.parse(value)
    if (Number.isFinite(parsed)) return parsed
    const fromFallback = Date.parse(fallback)
    return Number.isFinite(fromFallback) ? fromFallback : 0
  }

  // Payments come back as a timestamp ("2026-12-16T18:30:00.000Z" = 17 Dec in
  // IST) while records come back as a plain date. Compared as strings the
  // timestamp sorts a day early, which put a payment above the charges it paid.
  const day = (value) => (value ? String(value).slice(0, 10) : '')

  const ledger = useMemo(() => {
    const rows = [
      ...statement.map((record) => ({
        key: `charge-${record.id}`,
        kind: 'charge',
        date: day(record.dueDate || record.periodStart),
        // two charges can share a due date; the period tells them apart
        seq: record.periodStart,
        at: timestamp(record.createdAt, record.periodStart),
        label:
          record.recordType === 'OPENING_BALANCE'
            ? t('res.openingBalanceRow')
            : record.kind === 'UNUSED_RENT_RETAINED'
              ? t('res.unusedRentRetained')
              : formatPeriod(record.periodStart, record.periodEnd),
        amount: Number(record.amount),
      })),
      ...payments.map((payment) => ({
        key: `payment-${payment.id}`,
        kind: 'payment',
        date: day(payment.paymentDate),
        seq: payment.paymentDate,
        at: timestamp(payment.createdAt, payment.paymentDate),
        // a refund is a payment with a negative amount
        label: `${
          Number(payment.amount) < 0 ? t('res.refund') : t('res.payment')
        } · ${t(`method.${payment.method}`)}`,
        amount: Number(payment.amount),
      })),
    ]
    // oldest first while accumulating, so each balance is the state after that row
    rows.sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1
      // Same day: order by the moment each row was written, so a receipt lands
      // after the bill it settles and a charge lands when it was raised.
      if (a.at !== b.at) return a.at - b.at
      if (a.kind !== b.kind) return a.kind === 'charge' ? -1 : 1
      return 0
    })
    let running = 0
    for (const row of rows) {
      running += row.kind === 'charge' ? row.amount : -row.amount
      row.balance = running
    }
    return rows.reverse()   // newest first for reading
  }, [statement, payments, t])

  // When everything is settled there is no unpaid charge, but the owner still
  // wants to know when the next one lands: the end of the last billed period.
  const nextCycleDate = useMemo(() => {
    const periods = statement.filter((record) => record.recordType !== 'OPENING_BALANCE')
    if (periods.length === 0) return null
    return periods.reduce((latest, record) => (record.periodEnd > latest ? record.periodEnd : latest), periods[0].periodEnd)
  }, [statement])

  const navigate = useNavigate()
  async function removeResident() {
    setDeleting(true)
    try {
      await api.delete(`/residents/${residentId}`, { hostelId: selectedHostel.id })
      navigate('/residents')
    } catch (error) {
      setNotice(error.message || String(error))
      setDeleteOpen(false)
    } finally {
      setDeleting(false)
    }
  }
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteName, setDeleteName] = useState('')
  const [deleting, setDeleting] = useState(false)
  const hostelId = selectedHostel?.id

  // Switching hostel changes whose resident this is. The id in the URL belongs
  // to the hostel we just left, so the page would show "Resident not found"
  // above that resident's profile. Go back to the list instead.
  const lastHostel = useRef(hostelId)
  useEffect(() => {
    if (lastHostel.current !== hostelId) {
      lastHostel.current = hostelId
      navigate('/residents')
    }
  }, [hostelId, navigate])

  const load = useCallback(async () => {
    const [resident, paymentPage, recordPage] = await Promise.all([
      api.get(`/residents/${residentId}`, { hostelId: selectedHostel.id }),
      api.get(`/payments?residentId=${residentId}&size=200`, { hostelId: selectedHostel.id }),
      api.get('/rent-records', { hostelId: selectedHostel.id }),
    ])
    setDetail(resident)
    setPayments(paymentPage.content || [])
    setStatement(
      (recordPage || []).filter((record) => record.residentId === residentId),
    )
    setProfile({
      fullName: resident.fullName || '',
      phoneNumber: resident.phoneNumber || '',
      email: resident.email || '',
    })
    setTerms({
      billingMethod: resident.billingMethod || 'JOINING_DATE',
      cycleDay: resident.cycleDay || 1,
      monthlyRent: resident.monthlyRent ?? '',
      dailyRate: resident.dailyRate ?? '',
    })
  }, [residentId, selectedHostel])

  useEffect(() => {
    let active = true
    setLoading(true)
    load()
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setDetail(null)
        setStatement([])
        setPayments([])
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [load])

  async function openMove() {
    setMoveError('')
    setPickedRoom('')
    setMoveRent('')
    setMoveRentChange('NEXT_CYCLE')
    setMoveStep(1)
    setMoveOldRate('')
    setMoveNewRate('')
    setRoomQuery('')
    setShowFullRooms(false)
    try {
      const rows = await api.get('/beds', { hostelId: selectedHostel.id })
      // "Move to another room": the room he is in now is not a destination
      const myBed = (rows || []).find((bed) => String(bed.id) === String(detail?.bedId))
      setFreeRooms(
        roomsFrom(rows || []).filter((room) => String(room.roomId) !== String(myBed?.roomId)),
      )
      setMoveOpen(true)
    } catch (error) {
      setMoveError(error.message || String(error))
    }
  }

  function pickMoveRoom(room) {
    setPickedRoom(room.roomId)
    const rent = detail?.billingMode === 'DAILY' ? room.dailyRate : room.monthlyRent
    setMoveRent(rent == null ? '' : String(rent))
    setMoveStep(1)
    setMoveOldRate('')
    setMoveNewRate('')
  }

  // what the split would do to this resident's current cycle
  const movePreview = useMemo(() => {
    const today = isoDay(new Date())
    const record = (statement || [])
      .filter(
        (r) =>
          (r.recordType === 'CYCLE_RENT' || r.recordType === 'PRORATION') &&
          r.periodStart <= today &&
          today < r.periodEnd,
      )
      .sort((a, b) => String(b.periodStart).localeCompare(String(a.periodStart)))[0]
    if (!record) return null
    const oldDays = daysBetween(record.periodStart, today)
    const newDays = daysBetween(today, record.periodEnd)
    const periodDays = daysBetween(record.periodStart, record.periodEnd)
    const billed = Number(record.amount) || 0
    const isProration = record.recordType === 'PRORATION'
    const isDaily = detail?.billingMode === 'DAILY'
    const derivedOldRate = isProration && periodDays > 0 ? billed / periodDays : billed / 30
    const derivedNewRate = isDaily ? Number(moveRent) || 0 : (Number(moveRent) || 0) / 30
    const oldRate = Number(moveOldRate) > 0 ? Number(moveOldRate) : derivedOldRate
    const newRate = Number(moveNewRate) > 0 ? Number(moveNewRate) : derivedNewRate
    const oldAmount = round2(oldRate * oldDays)
    const newAmount = round2(newRate * newDays)
    return {
      today,
      from: record.periodStart,
      to: record.periodEnd,
      oldDays,
      newDays,
      billed,
      derivedOldRate,
      derivedNewRate,
      oldRate,
      newRate,
      oldAmount,
      newAmount,
      total: oldAmount + newAmount,
      canSplit: oldDays > 0,
    }
  }, [statement, detail, moveRent, moveOldRate, moveNewRate])

  const needsReview =
    Number(moveRent) > 0 &&
    (detail?.billingMode === 'DAILY' || moveRentChange === 'SPLIT') &&
    !!movePreview &&
    movePreview.canSplit &&
    (detail?.billingMode === 'DAILY'
      ? Number(moveRent) !== Number(detail?.dailyRate || 0)
      : Number(moveRent) !== Number(terms.monthlyRent || 0))

  const moveRentChanged =
    Number(moveRent) > 0 &&
    (detail?.billingMode === 'DAILY'
      ? Number(moveRent) !== Number(detail?.dailyRate || 0)
      : Number(moveRent) !== Number(terms.monthlyRent || 0))

  async function confirmMove() {
    if (!pickedRoom) return
    const room = freeRooms.find((row) => row.roomId === pickedRoom)
    const bed = room?.free[0]
    if (!bed) return
    setMoving(true)
    setMoveError('')
    try {
      const payload = { bedId: bed.id }
      if (Number(moveRent) > 0) {
        // a daily stay moves on a daily rate - the backend refuses a monthly rent for it
        if (detail.billingMode === 'DAILY') payload.newDailyRate = Number(moveRent)
        else payload.newMonthlyRent = Number(moveRent)
        payload.rentChange = moveRentChange
        if (moveRentChange === 'SPLIT' || detail.billingMode === 'DAILY') {
          if (Number(moveNewRate) > 0) payload.prorationRate = Number(moveNewRate)
          if (Number(moveOldRate) > 0) payload.oldRate = Number(moveOldRate)
        }
      }
      await api.post(`/residents/${residentId}/room-changes`, payload, {
        hostelId: selectedHostel.id,
      })
      setMoveOpen(false)
      setMovedTo(`${room.roomNumber} · ${bed.bedLabel}`)
      await load()
    } catch (error) {
      setMoveError(error.message || String(error))
    } finally {
      setMoving(false)
    }
  }

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.patch(`/residents/${residentId}`, profile, { hostelId: selectedHostel.id })
      await load()
      setEditProfile(false)
      setNotice(t('res.saved'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveTerms(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.patch(
        `/residents/${residentId}/rent-terms`,
        {
          billingMethod: terms.billingMethod,
          cycleDay: Number(terms.cycleDay) || 1,
          monthlyRent: Number(terms.monthlyRent) || 0,
          dailyRate: Number(terms.dailyRate) || 0,
        },
        { hostelId: selectedHostel.id },
      )
      await load()
      setEditTerms(false)
      setNotice(t('res.termsSaved'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const stayText = detail
    ? detail.stayMonths >= 1
      ? t('res.months', { count: detail.stayMonths })
      : t('res.days', { count: detail.stayDays ?? 0 })
    : ''

  return (
    <div className="px-[clamp(20px,_4vw,_54px)] py-6 max-mobile:px-[15px]">
      <Link
        to={cameFrom === 'rent' ? '/rent' : cameFrom === 'rooms' ? '/rooms' : '/residents'}
        className="inline-flex items-center gap-2 text-[16px] font-[650] text-[#4b6b52] [text-decoration:none] hover:underline"
      >
        <ArrowLeft size={18} />{' '}
        {cameFrom === 'rent'
          ? t('res.backRent')
          : cameFrom === 'rooms'
            ? t('res.backRooms')
            : t('res.back')}
      </Link>

      {loading && <p className="mt-6 text-[17px] text-text-subtle">{t('empty.loadingResidents')}</p>}
      {error && (
        <div className="mt-5 rounded-[10px] border border-danger-line bg-danger-soft-alt px-4 py-3 text-[16px] text-danger-strong">
          {error}
        </div>
      )}

      {detail && (
        <>
          <header className="mt-4 mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow m-0 mb-2">
                {t('res.profile')}
              </p>
              <h1 className="font-serif text-[34px] font-medium leading-[1.15] text-deep-green m-0">
                {detail.fullName}
              </h1>
              <p className="mt-1.5 text-[16px] text-text-subtle m-0">
                {detail.roomNumber ? (
                  <>
                    {t('rooms.room')} {detail.roomNumber} · {detail.bedLabel}
                    {detail.roomNote && (
                      <span className="ml-2 inline-block rounded-[6px] bg-[#eef4ee] px-[7px] py-[2px] align-[1px] text-[13px] font-[650] text-[#4c6b52]">
                        {detail.roomNote}
                      </span>
                    )}
                  </>
                ) : (
                  t('res.unassigned')
                )}
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`rounded-full px-3 py-1.5 text-[15px] font-[700] ${
                  detail.status === 'ACTIVE'
                    ? 'bg-mint-soft text-leaf'
                    : 'bg-[#f0f2ef] text-[#6d786f]'
                }`}
              >
                {detail.status === 'ACTIVE' ? t('status.active') : t('status.checkedOut')}
              </span>
              {detail.status === 'ACTIVE' && (
                <button type="button" className={BTN} onClick={() => setCheckoutOpen(true)}>
                  {t('act.checkOut')}
                </button>
              )}
            </div>
          </header>

          {checkoutOpen && (
            <CheckoutDialog
              resident={detail}
              hostelId={selectedHostel.id}
              onClose={() => setCheckoutOpen(false)}
              onDone={async () => {
                setCheckoutOpen(false)
                await load()
              }}
            />
          )}

          {notice && (
            <div className="mb-4 rounded-[10px] border border-[#cfe6d4] bg-mint-soft px-4 py-3 text-[16px] text-leaf">
              {notice}
            </div>
          )}

          <div className="grid gap-3.5 compact:grid-cols-2">
            {/* Contact */}
            <section className={CARD}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-serif text-[22px] font-medium text-deep-green m-0">{t('res.contact')}</h2>
                <button type="button" className={BTN_GHOST} onClick={() => setEditProfile((v) => !v)}>
                  {editProfile ? t('common.cancel') : t('res.editProfile')}
                </button>
              </div>
              {editProfile ? (
                <form className="grid gap-3" onSubmit={saveProfile}>
                  <label className="grid gap-1">
                    <span className={LABEL}>{t('form.fullName')}</span>
                    <input className={INPUT} value={profile.fullName}
                      onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} required />
                  </label>
                  <label className="grid gap-1">
                    <span className={LABEL}>{t('form.phone')}</span>
                    <input className={INPUT} value={profile.phoneNumber}
                      onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })} required />
                  </label>
                  <label className="grid gap-1">
                    <span className={LABEL}>{t('form.email')}</span>
                    <input className={INPUT} type="email" value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                  </label>
                  <button className={BTN} disabled={saving}>
                    {saving ? t('common.loading') : t('res.saveProfile')}
                  </button>
                </form>
              ) : (
                <div className="grid gap-3">
                  <Field label={t('form.phone')}>{detail.phoneNumber}</Field>
                  <Field label={t('form.email')}>{detail.email || '—'}</Field>
                </div>
              )}
            </section>

            {/* Stay */}
            <section className={CARD}>
              <h2 className="mb-3 font-serif text-[22px] font-medium text-deep-green m-0">{t('res.stay')}</h2>
              <div className="grid gap-3">
                <Field label={t('res.joined')}>{formatDate(detail.joinedOn)}</Field>
                <Field label={t('res.stayDuration')}>{stayText}</Field>
                <Field label={t('res.roomBed')}>
                  {detail.roomNumber ? (
                    <>
                      {detail.roomNumber} · {detail.bedLabel}
                      {detail.roomNote && (
                        <span className="ml-2 inline-block rounded-[6px] bg-[#eef4ee] px-[7px] py-[2px] align-[1px] text-[13px] font-[650] text-[#4c6b52]">
                          {detail.roomNote}
                        </span>
                      )}
                    </>
                  ) : (
                    t('res.unassigned')
                  )}
                </Field>
                {detail.roomNumber && (
                  <button type="button" className={`${BTN_GHOST} w-full`} onClick={openMove}>
                    {t('res.changeRoom')}
                  </button>
                )}
                {movedTo && (
                  <p className="text-[16px] font-[650] text-[#3a7148] m-0">
                    {t('res.movedTo').replace('{place}', movedTo)}
                  </p>
                )}
              </div>
            </section>

            {/* Money */}
            <section className={CARD}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-serif text-[22px] font-medium text-deep-green m-0">{t('res.money')}</h2>
                <button type="button" className={BTN_GHOST} onClick={() => setEditTerms((v) => !v)}>
                  {editTerms ? t('common.cancel') : t('res.editTerms')}
                </button>
              </div>
              {editTerms ? (
                <form className="grid gap-3" onSubmit={saveTerms}>
                  <label className="grid gap-1">
                    <span className={LABEL}>{t('form.billing')}</span>
                    <select className={INPUT} value={terms.billingMethod}
                      onChange={(e) => setTerms({ ...terms, billingMethod: e.target.value })}>
                      <option value="JOINING_DATE">{t('billing.JOINING_DATE')}</option>
                      <option value="FIRST_OF_MONTH">{t('billing.FIRST_OF_MONTH')}</option>
                      <option value="CUSTOM_DAY">{t('billing.CUSTOM_DAY')}</option>
                    </select>
                  </label>
                  {terms.billingMethod === 'CUSTOM_DAY' && (
                    <label className="grid gap-1">
                      <span className={LABEL}>{t('form.cycleDay')}</span>
                      <input className={INPUT} type="number" min="1" max="31" value={terms.cycleDay}
                        onChange={(e) => setTerms({ ...terms, cycleDay: e.target.value })} />
                    </label>
                  )}
                  {detail.billingMode !== 'DAILY' && (
                    <label className="grid gap-1">
                      <span className={LABEL}>{t('form.monthlyRent')}</span>
                      <input className={INPUT} type="number" min="0" step="0.01" value={terms.monthlyRent}
                        onChange={(e) => setTerms({ ...terms, monthlyRent: e.target.value })} />
                    </label>
                  )}
                  <label className="grid gap-1">
                    <span className={LABEL}>{t('form.dailyRate')}</span>
                    <input className={INPUT} type="number" min="0" step="0.01" value={terms.dailyRate}
                      onChange={(e) => setTerms({ ...terms, dailyRate: e.target.value })} />
                  </label>
                  <button className={BTN} disabled={saving}>
                    {saving ? t('common.loading') : t('res.saveTerms')}
                  </button>
                </form>
              ) : (
                <div className="grid gap-3 compact:grid-cols-2">
                  <Field label={t('res.nextDue')}>
                    {Number(detail.amountDue) > 0
                      ? formatDate(detail.nextDueDate)
                      : nextCycleDate
                        ? formatDate(nextCycleDate)
                        : t('res.noDue')}
                  </Field>
                  <Field label={t('res.amountDue')}>{money(detail.amountDue)}</Field>
                  {detail.billingMode === 'DAILY' ? (
                    <Field label={t('res.dailyRateLabel')}>
                      {money(detail.dailyRate)} / {t('res.perDay')}
                    </Field>
                  ) : (
                    <Field label={t('form.monthlyRent')}>{money(detail.monthlyRent)}</Field>
                  )}
                  <Field label={t('res.rentCreditLabel')}>{money(detail.rentCredit)}</Field>
                  <Field label={t('res.totalRent')}>{money(detail.totalRent)}</Field>
                  <Field label={t('res.totalPaid')}>{money(detail.totalPaid)}</Field>
                </div>
              )}
            </section>

            {/* History */}
            <section className={CARD}>
              <h2 className="mb-3 font-serif text-[22px] font-medium text-deep-green m-0">{t('res.deposits')}</h2>
              <div className="grid gap-3 compact:grid-cols-2">
                <Field label={t('res.deposit')}>{money(detail.depositBalance)}</Field>
              </div>
            </section>

            {/* Deleting a resident created by mistake */}
            <section className={CARD}>
              <h2 className="mb-2 font-serif text-[22px] font-medium text-deep-green m-0">
                {t('res.deleteHeading')}
              </h2>
              <p className="text-[16px] text-text-subtle leading-[1.55] mt-0 mb-3">
                {hasMoney
                  ? t('res.deleteBlocked').replace('{name}', detail.fullName)
                  : t('res.deleteExplain').replace('{name}', detail.fullName)}
              </p>
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={hasMoney}
                  onClick={() => {
                    setDeleteName('')
                    setDeleteOpen(true)
                  }}
                  className="h-[44px] rounded-[10px] py-0 px-4 inline-flex items-center justify-center gap-[8px] text-[16px] font-[650] border border-[#e3c2b8] bg-[#fdf1ee] text-[#a34430] cursor-pointer hover:bg-[#fbe6e0] disabled:opacity-[0.5] disabled:[cursor:not-allowed]"
                >
                  <Trash2 size={17} strokeWidth={2.2} />
                  {t('res.deleteButton')}
                </button>
              </div>
            </section>

            <ConfirmDialog
              open={deleteOpen}
              title={t('res.deleteTitle').replace('{name}', detail.fullName)}
              message={
                <div>
                  <p className="text-[16px] leading-[1.55] text-text-subtle mt-0 mb-3">
                    {t('res.deleteConfirmBody').replace('{name}', detail.fullName)}
                  </p>
                  <input
                    value={deleteName}
                    onChange={(event) => setDeleteName(event.target.value)}
                    placeholder={detail.fullName}
                    className="w-full h-[44px] rounded-[9px] border border-line px-3 text-[17px]"
                    autoFocus
                  />
                </div>
              }
              confirmLabel={t('res.deleteButton')}
              cancelLabel={t('common.cancel')}
              tone="danger"
              busy={deleting}
              confirmDisabled={deleteName.trim().toLowerCase() !== String(detail.fullName || '').trim().toLowerCase()}
              onConfirm={removeResident}
              onCancel={() => setDeleteOpen(false)}
            />

            {/* Ledger */}
            <section className={CARD}>
              <h2 className="mb-3 font-serif text-[22px] font-medium text-deep-green m-0">
                {t('res.ledger')}
                {ledger.length > 0 && (
                  <span className="ml-2 text-[16px] font-[600] text-text-muted">
                    {t('res.nRecords').replace('{count}', ledger.length)}
                  </span>
                )}
              </h2>
              {ledger.length === 0 ? (
                <p className="m-0 text-[17px] text-[#6d7a70]">{t('res.statementEmpty')}</p>
              ) : (
                <div className="grid gap-2">
                  {(allLedger ? ledger : ledger.slice(0, 12)).map((row) => (
                    <div key={row.key} className="grid gap-1 rounded-[10px] border border-line-faint p-3 text-[16px]">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="min-w-0 text-[17px] text-ink-soft">{row.label}</strong>
                        <span
                          className={`flex-none whitespace-nowrap text-[16px] font-[650] ${
                            row.kind === 'charge' || row.amount < 0 ? 'text-[#a1442f]' : 'text-[#3a7148]'
                          }`}
                        >
                          {row.kind === 'charge'
                            ? `\u2212${money(row.amount)}`
                            : row.amount < 0
                              ? `\u2212${money(Math.abs(row.amount))}`
                              : `+${money(row.amount)}`}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-x-4 text-[#818a82]">
                        <span>{formatDate(row.date)}</span>
                        <span>
                          {t('res.balanceAfter')}{' '}
                          <strong className="text-[16px] text-ink-soft">
                            {row.balance < 0 ? `${money(Math.abs(row.balance))} ${t('res.credit')}` : money(row.balance)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  ))}
                  {ledger.length > 12 && (
                    <button type="button" className={BTN_GHOST} onClick={() => setAllLedger((v) => !v)}>
                      {allLedger ? t('common.showLess') : t('common.showAll').replace('{count}', ledger.length)}
                    </button>
                  )}
                </div>
              )}
            </section>

          </div>
        </>
      )}

      {moveOpen && (
        <div
          className="fixed inset-0 bg-scrim grid place-items-center p-4 z-50"
          role="presentation"
          {...moveBackdrop}
        >
          <section
            className="w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-line-faint bg-surface p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="move-title"
          >
            {moveStep === 1 ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 id="move-title" className="font-serif text-[26px] font-medium text-deep-green m-0">
                    {t('res.changeRoomTitle')}
                  </h2>
                  {needsReview && <span className="text-[14px] font-[650] text-text-muted">1 / 2</span>}
                </div>
                <p className="text-[16px] text-[#6d7a70] mt-1 mb-4">{t('res.pickBed')}</p>

            {freeRooms.every((room) => room.free.length === 0) ? (
              <p className="text-[17px] text-[#6d7a70]">{t('res.noFreeBeds')}</p>
            ) : pickedRoom ? (
              <div className="flex min-h-12 items-center justify-between gap-2 rounded-[10px] border border-accent-strong bg-mint-soft px-4">
                <span className="flex min-w-0 items-center gap-2 text-[17px] font-[650] text-forest">
                  <span className="truncate">
                    {freeRooms.find((room) => room.roomId === pickedRoom)?.roomNumber}
                  </span>
                  {freeRooms.find((room) => room.roomId === pickedRoom)?.note && (
                    <span className="flex-none rounded-[6px] bg-surface px-[7px] py-[2px] text-[13px] font-[650] text-[#4c6b52]">
                      {freeRooms.find((room) => room.roomId === pickedRoom)?.note}
                    </span>
                  )}
                  <span className="ml-2 text-[15px] font-[600] text-text-muted">
                    {t('form.roomFree').replace(
                      '{count}',
                      freeRooms.find((room) => room.roomId === pickedRoom)?.free.length ?? 0,
                    )}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPickedRoom('')
                    setMoveRent('')
                    setMoveStep(1)
                    setMoveOldRate('')
                    setMoveNewRate('')
                  }}
                  className="text-[15px] font-[650] text-[#2a6940] underline cursor-pointer"
                >
                  {t('res.change')}
                </button>
              </div>
            ) : (
              <>
                {freeRooms.length > 6 && (
                  <input
                    value={roomQuery}
                    onChange={(event) => setRoomQuery(event.target.value)}
                    placeholder={t('res.searchRoom')}
                    aria-label={t('res.searchRoom')}
                    className="w-full min-h-12 rounded-[10px] border border-line px-4 text-[17px] mb-2"
                  />
                )}
                <div className="grid gap-2 max-h-[38vh] overflow-auto">
                  {freeRooms
                    .filter((room) => room.free.length > 0 || showFullRooms)
                    .filter(
                      (room) =>
                        !roomQuery.trim() ||
                        room.roomNumber.toLowerCase().includes(roomQuery.trim().toLowerCase()),
                    )
                    .map((room) => (
                      <button
                        key={room.roomId}
                        type="button"
                        disabled={room.free.length === 0}
                        onClick={() => pickMoveRoom(room)}
                        className="flex min-h-12 items-center justify-between rounded-[10px] border border-line bg-surface px-4 text-left text-[17px] font-[650] text-ink disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate">{room.roomNumber}</span>
                          {room.note && (
                            <span className="flex-none rounded-[6px] bg-[#eef4ee] px-[7px] py-[2px] text-[13px] font-[650] text-[#4c6b52]">
                              {room.note}
                            </span>
                          )}
                        </span>
                        <span className="text-[15px] font-[600] text-text-muted">
                          {room.free.length === 0
                            ? t('form.roomFull')
                            : t('form.roomFree').replace('{count}', room.free.length)}
                        </span>
                      </button>
                    ))}
                </div>
                {freeRooms.some((room) => room.free.length === 0) && (
                  <button
                    type="button"
                    onClick={() => setShowFullRooms((value) => !value)}
                    className="mt-2 text-[15px] font-[650] text-text-muted underline cursor-pointer"
                  >
                    {showFullRooms
                      ? t('res.hideFullRooms')
                      : t('res.showFullRooms').replace(
                          '{count}',
                          freeRooms.filter((room) => room.free.length === 0).length,
                        )}
                  </button>
                )}
              </>
            )}

            <label className="block mt-4 text-[16px] font-[650] text-[#556256]">
              {detail.billingMode === 'DAILY' ? t('res.newDailyRateOptional') : t('res.newRentOptional')}
              <input
                type="number"
                min="0"
                step="0.01"
                value={moveRent}
                onChange={(event) => setMoveRent(event.target.value)}
                placeholder={String((detail.billingMode === 'DAILY' ? detail.dailyRate : terms.monthlyRent) || '')}
                className="block w-full mt-[5px] min-h-11 py-2 px-2.5 border border-[#dce5da] rounded-[7px] text-[18px] font-normal"
              />
              <span className="block text-[15px] font-normal text-[#7c877c] mt-[4px]">
                {(() => {
                  const room = freeRooms.find((row) => row.roomId === pickedRoom)
                  const roomRent =
                    detail.billingMode === 'DAILY' ? room?.dailyRate : room?.monthlyRent
                  if (room && roomRent != null) {
                    return t(detail.billingMode === 'DAILY' ? 'res.roomChargesPerDay' : 'res.roomChargesPerMonth')
                      .replace('{room}', room.roomNumber)
                      .replace('{amount}', money(roomRent))
                  }
                  return t('res.newRentHint')
                })()}
              </span>
            </label>

            {Number(moveRent) > 0 && (
              <div className="mt-3 grid gap-2">
                <span className="text-[15px] font-[650] text-[#556256]">
                  {t('res.rentChangeWhen')}
                </span>
                {[
                  ['NEXT_CYCLE', t('res.rentChangeNextCycle'), t('res.rentChangeNextCycleHint')],
                  ['SPLIT', t('res.rentChangeSplit'), t('res.rentChangeSplitHint')],
                ].map(([value, label, hint]) => (
                  <label
                    key={value}
                    className={`flex items-start gap-2.5 rounded-[9px] border p-2.5 cursor-pointer ${
                      moveRentChange === value ? 'border-[#9dc7a8] bg-mint-soft' : 'border-[#e0e9df] bg-surface'
                    }`}
                  >
                    <input
                      type="radio"
                      name="rentChange"
                      className="mt-[3px] flex-none accent-[#2f7a4a]"
                      style={{ width: 18, height: 18 }}
                      checked={moveRentChange === value}
                      onChange={() => setMoveRentChange(value)}
                    />
                    <span className="text-[16px] font-[650] text-[#2b4033] leading-[1.35]">
                      {label}
                      <span className="block text-[14px] font-normal text-[#7c877c]">{hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            {moveError && (
              <p className="text-[16px] font-[650] text-[#a1442f] mt-3 mb-0">{moveError}</p>
            )}

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    className={`${BTN_GHOST} flex-1`}
                    onClick={() => setMoveOpen(false)}
                    disabled={moving}
                  >
                    {t('common.cancel')}
                  </button>
                  {needsReview ? (
                    <button
                      type="button"
                      className={`${BTN} flex-1`}
                      onClick={() => setMoveStep(2)}
                      disabled={!pickedRoom || moving}
                    >
                      {t('res.reviewBill')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`${BTN} flex-1`}
                      onClick={confirmMove}
                      disabled={!pickedRoom || moving}
                    >
                      {t('res.confirmMove')}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 id="move-title" className="font-serif text-[26px] font-medium text-deep-green m-0">
                    {t('res.reviewBillTitle')}
                  </h2>
                  <span className="text-[14px] font-[650] text-text-muted">2 / 2</span>
                </div>
                <p className="flex items-center justify-between gap-2 text-[16px] text-[#6d7a70] mt-1 mb-2">
                  <span>
                    {t('res.movingTo')
                      .replace('{room}', freeRooms.find((room) => room.roomId === pickedRoom)?.roomNumber ?? '')
                      .replace(
                        '{count}',
                        String(freeRooms.find((room) => room.roomId === pickedRoom)?.free.length ?? 0),
                      )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMoveStep(1)
                      setPickedRoom('')
                      setMoveRent('')
                      setMoveOldRate('')
                      setMoveNewRate('')
                    }}
                    className="text-[15px] font-[650] text-[#2a6940] underline cursor-pointer whitespace-nowrap"
                  >
                    {t('res.change')}
                  </button>
                </p>
            <div className="mt-3 rounded-[12px] border border-[#dbe7dc] bg-surface p-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] text-text-muted">
                  {shortDay(movePreview.from)} → {shortDay(dayBefore(movePreview.today))}
                  <span className="block text-[13px]">
                    {movePreview.oldDays} {movePreview.oldDays === 1 ? t('rooms.day') : t('rooms.days')}
                  </span>
                </span>
                <span className="text-[17px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                  {money(movePreview.oldAmount)}
                </span>
              </div>
              <label className="flex items-center justify-between gap-2 mt-1.5">
                <span className="text-[14px] text-text-muted">{t('rooms.oldPerDay')}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  aria-label={t('rooms.oldPerDay')}
                  value={moveOldRate || movePreview.derivedOldRate.toFixed(2)}
                  onChange={(event) => setMoveOldRate(event.target.value)}
                  className="w-[104px] h-[38px] rounded-[8px] border border-line px-2 text-[16px] font-[650] text-right tabular-nums"
                />
              </label>

              <div className="flex items-baseline justify-between gap-3 mt-3 pt-3 border-t border-[#eef2ee]">
                <span className="text-[15px] text-text-muted">
                  {shortDay(movePreview.today)} → {shortDay(dayBefore(movePreview.to))}
                  <span className="block text-[13px]">
                    {movePreview.newDays} {movePreview.newDays === 1 ? t('rooms.day') : t('rooms.days')}
                  </span>
                </span>
                <span className="text-[17px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                  {money(movePreview.newAmount)}
                </span>
              </div>
              <label className="flex items-center justify-between gap-2 mt-1.5">
                <span className="text-[14px] text-text-muted">{t('rooms.newPerDay')}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  aria-label={t('rooms.newPerDay')}
                  value={moveNewRate || movePreview.derivedNewRate.toFixed(2)}
                  onChange={(event) => setMoveNewRate(event.target.value)}
                  className="w-[104px] h-[38px] rounded-[8px] border border-line px-2 text-[16px] font-[650] text-right tabular-nums"
                />
              </label>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setMoveNewRate(String(roundTo10(movePreview.derivedNewRate, false)))}
                  className="h-[38px] whitespace-nowrap px-3 rounded-[9px] border border-[#caddcc] bg-[#f6faf6] text-[15px] font-[650] text-[#2a6940] cursor-pointer"
                >
                  {t('form.roundDown')}
                </button>
                <button
                  type="button"
                  onClick={() => setMoveNewRate(String(roundTo10(movePreview.derivedNewRate, true)))}
                  className="h-[38px] whitespace-nowrap px-3 rounded-[9px] border border-[#caddcc] bg-[#f6faf6] text-[15px] font-[650] text-[#2a6940] cursor-pointer"
                >
                  {t('form.roundUp')}
                </button>
                <button
                  type="button"
                  onClick={() => setMoveNewRate('')}
                  className="h-[38px] whitespace-nowrap px-3 rounded-[9px] border border-line bg-surface text-[15px] text-text-muted cursor-pointer"
                >
                  {t('form.roundExact')}
                </button>
              </div>

              <div className="flex items-baseline justify-between gap-3 mt-2 pt-2 border-t border-[#e6eee5] text-[15px] text-[#2b4033] font-[650]">
                <span>
                  {t('rooms.residentTotal')}
                  <span className="block text-[13px] font-normal text-text-muted">
                    {t('rooms.wasBilled')} {money(movePreview.billed)}
                  </span>
                </span>
                <span className="tabular-nums whitespace-nowrap">{money(movePreview.total)}</span>
              </div>
            </div>
            {moveError && (
              <p className="text-[16px] font-[650] text-[#a1442f] mt-3 mb-0">{moveError}</p>
            )}

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    className={`${BTN_GHOST} flex-1`}
                    onClick={() => setMoveStep(1)}
                    disabled={moving}
                  >
                    {t('res.backStep')}
                  </button>
                  <button
                    type="button"
                    className={`${BTN} flex-1`}
                    onClick={confirmMove}
                    disabled={!pickedRoom || moving}
                  >
                    {t('res.confirmMove')}
                  </button>
                </div>
              </>
            )}

          </section>
        </div>
      )}
    </div>
  )
}
