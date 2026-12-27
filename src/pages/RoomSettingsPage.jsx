import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Trash2 } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Toast from '../components/Toast.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { isoDay, shortDay } from '../utils/billing.js'

const daysInCycleMonth = (cycleDay, onIso) => {
  const day = Number(cycleDay) || 0
  if (!day) return 30
  const on = new Date(onIso + 'T00:00:00')
  const dim = (y, m) => new Date(y, m + 1, 0).getDate()
  let y = on.getFullYear()
  let m = on.getMonth()
  let boundary = new Date(y, m, Math.min(day, dim(y, m)))
  if (boundary > on) {
    m -= 1
    if (m < 0) {
      m = 11
      y -= 1
    }
    boundary = new Date(y, m, Math.min(day, dim(y, m)))
  }
  const ny = m === 11 ? y + 1 : y
  const nm = m === 11 ? 0 : m + 1
  const next = new Date(ny, nm, Math.min(day, dim(ny, nm)))
  return Math.round((next - boundary) / 86400000)
}

const roundTo = (value, step, up) =>
  up ? Math.ceil(value / step) * step : Math.floor(value / step) * step

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const round2 = (n) => Math.round(n * 100) / 100
// a period runs up to, not including, its end date - show the last day it covers
const lastDayOf = (iso) => {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const daysBetween = (from, to) => Math.round((new Date(to + 'T00:00:00') - new Date(from + 'T00:00:00')) / 86400000)

const CARD =
  'rounded-[15px] border border-line-soft bg-[rgba(255,_255,_255,_0.94)] p-6 mb-[15px] shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] max-mobile:p-[17px]'
const H2 = 'font-serif text-[24px] font-medium text-heading-strong m-0 mb-1'
const FIELD =
  'block w-full mt-[5px] min-h-11 py-2 px-2.5 border border-[#dce5da] rounded-[7px] text-[19px] font-normal'

export default function RoomSettingsPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { id } = useParams()
  const { selectedHostel } = useHostels()

  const [room, setRoom] = useState(null)
  const [beds, setBeds] = useState([])
  const [records, setRecords] = useState([])
  const [residents, setResidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  const [bedCountDraft, setBedCountDraft] = useState('')
  const [noteDraft, setNoteDraft] = useState('')
  const [rentDraft, setRentDraft] = useState('')
  const [rateDraft, setRateDraft] = useState('')
  const [applyRent, setApplyRent] = useState(false)
  const [rentChange, setRentChange] = useState('NEXT_CYCLE')
  const [prorationRate, setProrationRate] = useState('')
  const [oldRates, setOldRates] = useState({})
  const [showPreview, setShowPreview] = useState(false)
  const [confirmRent, setConfirmRent] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [toast, setToast] = useState('')
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    const [one, bedList, recs, resList] = await Promise.all([
      api.get(`/rooms/${id}`, { hostelId: selectedHostel.id }),
      api.get('/beds', { hostelId: selectedHostel.id }),
      api.get('/rent-records', { hostelId: selectedHostel.id }),
      api.get('/residents?size=200', { hostelId: selectedHostel.id }),
    ])
    setRoom(one)
    setResidents(resList?.content || resList || [])
    setBeds(bedList.filter((b) => String(b.roomId) === String(id)))
    setRecords(recs || [])
    setBedCountDraft(String(one.bedCount ?? ''))
    setNoteDraft(one.note ?? '')
    setRentDraft(one.monthlyRent == null ? '' : String(one.monthlyRent))
    setRateDraft(one.dailyRate == null ? '' : String(one.dailyRate))
  }, [id, selectedHostel.id])

  useEffect(() => {
    let active = true
    setLoading(true)
    load()
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [load])

  // changing the rent, the timing or the checkbox hides the preview - the owner
  // clicks Preview bill again to see the new numbers
  useEffect(() => {
    setShowPreview(false)
  }, [rentDraft, rateDraft, rentChange, applyRent])

  const today = isoDay(new Date())
  const occupied = beds.filter((b) => b.residentId)

  // what the split would do to each resident's current cycle
  const preview = useMemo(() => {
    if (!room) return []
    const newMonthly = Number(rentDraft || 0)
    const newDailyFromRoom = Number(rateDraft || 0)

    return occupied
      .map((bed) => {
        const resident = residents.find((r) => String(r.id) === String(bed.residentId))
        const isDaily = (resident?.billingMode || 'MONTHLY') === 'DAILY'
        const cycle = records
          .filter(
            (r) =>
              String(r.residentId) === String(bed.residentId) &&
              (r.recordType === 'CYCLE_RENT' || r.recordType === 'PRORATION') &&
              r.periodStart <= today &&
              today < r.periodEnd,
          )
          .sort((a, b) => String(b.periodStart).localeCompare(String(a.periodStart)))[0]
        if (!cycle) return null

        const oldDays = daysBetween(cycle.periodStart, today)
        const newDays = daysBetween(today, cycle.periodEnd)
        const periodDays = daysBetween(cycle.periodStart, cycle.periodEnd)
        const billed = Number(cycle.amount) || 0
        // a full cycle is a whole month and is divided over the days that month
        // actually has; a prorated first bill is part of a month at its own rate
        const isProration = cycle.recordType === 'PRORATION'
        const monthDays = isProration ? periodDays : daysInCycleMonth(resident?.cycleDay, cycle.periodStart)
        const derivedOldRate = periodDays > 0 ? billed / (isProration ? periodDays : monthDays) : 0
        const derivedNewRate = isDaily
          ? newDailyFromRoom
          : isProration
            ? newMonthly / 30
            : monthDays > 0
              ? newMonthly / monthDays
              : newMonthly / 30
        const oldRate = Number(oldRates[bed.residentId] ?? '') > 0
          ? Number(oldRates[bed.residentId])
          : derivedOldRate
        const newRate = Number(prorationRate || 0) > 0 ? Number(prorationRate) : derivedNewRate
        // round each half the way the backend stores it, so the totals agree
        const oldAmount = round2(oldRate * oldDays)
        const newAmount = round2(newRate * newDays)
        return {
          id: bed.residentId,
          name: bed.residentName || bed.bedLabel,
          isDaily,
          oldDays,
          newDays,
          oldRate,
          newRate,
          billed,
          oldAmount,
          newAmount,
          total: oldAmount + newAmount,
          cycleFrom: cycle.periodStart,
          cycleTo: cycle.periodEnd,
        }
      })
      .filter(Boolean)
  }, [room, rentDraft, rateDraft, prorationRate, oldRates, records, residents, occupied, today])

  // the rate the round buttons work from - the first monthly resident's own
  // per-day rate (monthly rent / the days in their month), or monthly / 30
  const sampleNewRate =
    preview.find((row) => !row.isDaily)?.newRate ?? Number(rentDraft || 0) / 30

  const billedBefore = preview.reduce((sum, row) => sum + row.billed, 0)
  const billedAfter = preview.reduce((sum, row) => sum + row.total, 0)
  async function persist() {
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await api.patch(`/rooms/${id}/beds`, { bedCount: Number(bedCountDraft) }, { hostelId: selectedHostel.id })
      await api.patch(`/rooms/${id}/note`, { note: noteDraft.trim() || null }, { hostelId: selectedHostel.id })
      const payload = {
        monthlyRent: rentDraft === '' ? null : Number(rentDraft),
        dailyRate: rateDraft === '' ? null : Number(rateDraft),
        applyToResidents: applyRent,
        rentChange,
      }
      if (applyRent && rentChange === 'SPLIT') {
        if (Number(prorationRate) > 0) payload.prorationRate = Number(prorationRate)
        const edited = Object.fromEntries(
          Object.entries(oldRates).filter(([, value]) => Number(value) > 0).map(([id, value]) => [id, Number(value)]),
        )
        if (Object.keys(edited).length) payload.oldRates = edited
      }
      await api.patch(`/rooms/${id}/rates`, payload, { hostelId: selectedHostel.id })
      setConfirmRent(false)
      setApplyRent(false)
      setRentChange('NEXT_CYCLE')
      setProrationRate('')
      setOldRates({})
      setToast(t('rooms.settingsSaved').replace('{room}', room.roomNumber))
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function onSave(event) {
    event.preventDefault()
    if (applyRent && Number(rentDraft) > 0 && occupied.length > 0) {
      setConfirmRent(true)
      return
    }
    persist()
  }

  async function removeRoom() {
    setDeleting(true)
    setError('')
    try {
      await api.delete(`/rooms/${id}`, { hostelId: selectedHostel.id })
      navigate('/rooms', {
        state: { flash: room.hadResidents ? t('rooms.archived') : t('rooms.deleted') },
      })
    } catch (err) {
      setError(err.message)
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <p className="p-6 text-[17px] text-text-muted">{t('common.loading')}</p>
  if (error && !room) return <p className="p-6 text-[17px] text-[#a34430]">{error}</p>
  if (!room) return null

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5">
      <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2">
        {t('rooms.settingsEyebrow')}
      </p>
      <h1 className="font-serif text-[length:clamp(30px,_3vw,_38px)] tracking-[-1.1px] font-medium leading-[1.2] m-0 text-deep-green">
        {t('rooms.room')} {room.roomNumber}
      </h1>
      <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-6 leading-[1.55]">
        <Link to="/rooms" className="text-forest font-[650] [text-decoration:none] hover:underline">
          {t('rooms.backToRooms')}
        </Link>
      </p>

      {error && <p className="text-[16px] font-[650] text-[#a1442f] mb-4">{error}</p>}
      {success && <p className="text-[16px] font-[650] text-[#2f7a4a] mb-4">{success}</p>}

      <form onSubmit={onSave} className="grid gap-0">
        <section className={CARD}>
          <h2 className={H2}>{t('rooms.sectionRoom')}</h2>
          <div className="grid gap-3 max-w-[460px]">
            <label className="text-[17px] font-[650] text-[#556256]">
              {t('rooms.bedsLabel')}
              <input
                type="number"
                min="1"
                max="40"
                value={bedCountDraft}
                onChange={(e) => setBedCountDraft(e.target.value)}
                className={FIELD}
              />
            </label>
            <label className="text-[17px] font-[650] text-[#556256]">
              {t('form.roomNote')}
              <input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} className={FIELD} />
            </label>
          </div>
        </section>

        <section className={CARD}>
          <h2 className={H2}>{t('rooms.sectionRent')}</h2>
          <div className="grid gap-3 max-w-[460px]">
            <label className="text-[17px] font-[650] text-[#556256]">
              {t('form.monthlyRent')}
              <input
                type="number"
                min="0"
                step="0.01"
                value={rentDraft}
                onChange={(e) => {
                  setRentDraft(e.target.value)
                  setProrationRate('')
                }}
                className={FIELD}
              />
            </label>
            <label className="text-[17px] font-[650] text-[#556256]">
              {t('form.dailyRate')}
              <input
                type="number"
                min="0"
                step="0.01"
                value={rateDraft}
                onChange={(e) => setRateDraft(e.target.value)}
                className={FIELD}
              />
            </label>
          </div>

          <div
            className={`flex items-start gap-3 rounded-[10px] border p-3 mt-4 max-w-[560px] ${
              applyRent ? 'border-[#9dc7a8] bg-mint-soft' : 'border-[#e0e9df] bg-surface'
            }`}
          >
            <input
              id="apply-rent"
              type="checkbox"
              disabled={occupied.length === 0}
              className={`mt-[2px] flex-none accent-[#2f7a4a] ${occupied.length === 0 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
              style={{ width: 20, height: 20 }}
              checked={applyRent && occupied.length > 0}
              onChange={(e) => setApplyRent(e.target.checked)}
            />
            <label
              htmlFor="apply-rent"
              className={`!grid gap-0 ${occupied.length === 0 ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className={`text-[16px] font-[650] leading-[1.4] ${occupied.length === 0 ? 'text-[#8d998e]' : 'text-[#2b4033]'}`}>
                {t('rooms.applyToResidents')}
              </span>
              <span className="text-[15px] font-normal text-[#7c877c] mt-[2px]">
                {occupied.length === 0 ? t('rooms.applyNoResidents') : t('rooms.applyToResidentsHint')}
              </span>
            </label>
          </div>

          {applyRent && occupied.length > 0 && (
            <div className="grid gap-2 mt-3 max-w-[560px]">
              <span className="text-[15px] font-[650] text-[#556256]">{t('res.rentChangeWhen')}</span>
              {[
                ['NEXT_CYCLE', t('res.rentChangeNextCycle'), t('res.rentChangeNextCycleHint')],
                ['SPLIT', t('res.rentChangeSplit'), t('res.rentChangeSplitHint')],
              ].map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`flex items-start gap-2.5 rounded-[9px] border p-2.5 cursor-pointer !grid !grid-cols-[auto_1fr] ${
                    rentChange === value ? 'border-[#9dc7a8] bg-mint-soft' : 'border-[#e0e9df] bg-surface'
                  }`}
                >
                  <input
                    type="radio"
                    name="rent-change"
                    className="mt-[3px] flex-none accent-[#2f7a4a]"
                    style={{ width: 18, height: 18 }}
                    checked={rentChange === value}
                    onChange={() => setRentChange(value)}
                  />
                  <span className="text-[16px] font-[650] text-[#2b4033] leading-[1.35]">
                    {label}
                    <span className="block text-[14px] font-normal text-[#7c877c]">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          )}

          {applyRent && occupied.length > 0 && (rentChange === 'SPLIT' || preview.some((r) => r.isDaily)) && (
            <div className="mt-3 max-w-[560px]">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="h-[38px] px-4 rounded-[9px] border border-[#caddcc] bg-[#f6faf6] text-[#2a6940] text-[16px] font-[650] cursor-pointer"
              >
                {showPreview ? t('form.hidePreview') : t('form.previewBill')}
              </button>
              {showPreview && (
                <div className="mt-3 rounded-[14px] border border-[#dbe7dc] bg-[#f8fbf8] overflow-hidden">
                  <p className="m-0 px-4 py-2.5 text-[15px] text-text-muted bg-[#f1f7f1] border-b border-[#e6eee5]">
                    {t('rooms.previewSplitHint')}
                  </p>
                  <div className="px-4 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[17px] font-[650] text-[#2b4033]">
                        {t('rooms.newPerDay')}
                        <span className="block text-[14px] font-normal text-text-muted mt-[2px]">
                          {t('rooms.newPerDayHint')}
                        </span>
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={prorationRate}
                        placeholder={sampleNewRate.toFixed(2)}
                        onChange={(e) => setProrationRate(e.target.value)}
                        className="w-[132px] h-[44px] rounded-[9px] border border-line px-2.5 text-[18px] font-[650] text-right tabular-nums"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      <button
                        type="button"
                        onClick={() => setProrationRate(roundTo(sampleNewRate, 10, false))}
                        className="h-[40px] whitespace-nowrap px-3.5 rounded-[9px] border border-[#caddcc] bg-[#eef7ef] text-[16px] font-[650] text-[#2a6940] cursor-pointer"
                      >
                        {t('form.roundDown')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setProrationRate(roundTo(sampleNewRate, 10, true))}
                        className="h-[40px] whitespace-nowrap px-3.5 rounded-[9px] border border-[#caddcc] bg-[#eef7ef] text-[16px] font-[650] text-[#2a6940] cursor-pointer"
                      >
                        {t('form.roundUp')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setProrationRate('')}
                        className="h-[40px] whitespace-nowrap px-3.5 rounded-[9px] border border-line bg-surface text-[16px] text-text-muted cursor-pointer"
                      >
                        {t('form.roundExact')}
                      </button>
                    </div>

                    {preview.length === 0 ? (
                      <p className="text-[15px] text-text-muted mt-3 mb-0">{t('rooms.noCyclesToSplit')}</p>
                    ) : (
                      <div className="grid gap-2 mt-3">
                        {preview.map((row) => (
                          <div key={row.id} className="rounded-[10px] border border-[#dbe7dc] bg-surface p-3">
                            <strong className="block text-[16px] text-[#2b4033]">
                              {row.name}
                              {row.isDaily && (
                                <span className="ml-2 text-[13px] font-[650] text-[#7c877c]">
                                  {t('rooms.dailyStayTag')}
                                </span>
                              )}
                            </strong>

                            <label className="flex items-center justify-between gap-2 mt-1.5">
                              <span className="text-[14px] text-text-muted">{t('rooms.oldPerDay')}</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                aria-label={t('rooms.oldPerDay')}
                                value={oldRates[row.id] ?? row.oldRate.toFixed(2)}
                                onChange={(e) => setOldRates({ ...oldRates, [row.id]: e.target.value })}
                                className="w-[104px] h-[38px] rounded-[8px] border border-line px-2 text-[16px] font-[650] text-right tabular-nums"
                              />
                            </label>

                            {/* the days before today, at the rate that was billed */}
                            <div className="flex items-baseline justify-between gap-3 mt-2">
                              <span className="text-[15px] text-text-muted">
                                {shortDay(row.cycleFrom)} → {shortDay(lastDayOf(today))}
                                <span className="block text-[13px]">
                                  {row.oldDays} {row.oldDays === 1 ? t('rooms.day') : t('rooms.days')} × {inr(row.oldRate)}
                                </span>
                              </span>
                              <span className="text-[17px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                                {inr(row.oldAmount)}
                              </span>
                            </div>

                            {/* today onwards, at the new rate */}
                            <div className="flex items-baseline justify-between gap-3 mt-3 pt-3 border-t border-[#eef2ee]">
                              <span className="text-[15px] text-text-muted">
                                {shortDay(today)} → {shortDay(lastDayOf(row.cycleTo))}
                                <span className="block text-[13px]">
                                  {row.newDays} {row.newDays === 1 ? t('rooms.day') : t('rooms.days')} × {inr(row.newRate)}
                                </span>
                              </span>
                              <span className="text-[17px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                                {inr(row.newAmount)}
                              </span>
                            </div>

                            <div className="flex items-baseline justify-between gap-3 mt-2 pt-2 border-t border-[#e6eee5] text-[15px] text-[#2b4033] font-[650]">
                              <span>
                                {t('rooms.residentTotal')}
                                <span className="block text-[13px] font-normal text-text-muted">
                                  {t('rooms.wasBilled')} {inr(row.billed)}
                                </span>
                              </span>
                              <span className="tabular-nums whitespace-nowrap">{inr(row.total)}</span>
                            </div>
                          </div>
                        ))}

                        <div className="flex flex-col gap-1 max-mobile:items-start max-mobile:gap-0.5 rounded-[10px] bg-[#eef7ef] border border-[#cfe3d3] px-3 py-2.5 text-[15px] text-[#2b4033] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                          <span className="font-[650] whitespace-nowrap">
                            {t('rooms.billedBefore')} {inr(billedBefore)}
                          </span>
                          <span className="font-[650] tabular-nums whitespace-nowrap">
                            → {inr(billedAfter)}
                            {billedAfter !== billedBefore && (
                              <span className="ml-1">
                                ({billedAfter > billedBefore ? '+' : '−'}
                                {inr(Math.abs(billedAfter - billedBefore))})
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="rounded-[15px] border border-[#f0d9d2] bg-[#fffaf8] p-6 mb-[15px] max-mobile:p-[17px]">
          <div className="flex flex-col items-start gap-[6px]">
            {occupied.length > 0 ? (
              <>
                <button
                  type="button"
                  disabled
                  className="h-[42px] rounded-[10px] py-0 px-4 inline-flex items-center justify-center gap-[8px] text-[16px] font-[650] border border-[#e6dcd8] bg-[#f6f1ef] text-[#b3a39d] cursor-not-allowed"
                >
                  <Trash2 size={17} strokeWidth={2.2} />
                  {t('rooms.deleteRoom')}
                </button>
                <p className="text-[15px] text-[#7c877c] max-w-[460px] m-0">
                  {t('rooms.deleteBlocked')}
                </p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="h-[42px] rounded-[10px] py-0 px-4 inline-flex items-center justify-center gap-[8px] text-[16px] font-[650] border border-[#e3c2b8] bg-[#fdf1ee] text-[#a34430] cursor-pointer hover:bg-[#fbe6e0]"
                >
                  <Trash2 size={17} strokeWidth={2.2} />
                  {room.hadResidents ? t('rooms.deactivateRoom') : t('rooms.deleteRoom')}
                </button>
                <p className="text-[15px] text-[#7c877c] max-w-[460px] m-0">
                  {room.hadResidents ? t('rooms.deactivateHint') : t('rooms.deleteRoomHint')}
                </p>
              </>
            )}
          </div>
        </section>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] disabled:opacity-[0.58] disabled:[cursor:not-allowed]"
          >
            {saving ? t('common.saving') : t('rooms.saveSettings')}
          </button>
          <Link
            to="/rooms"
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-line bg-surface text-moss [text-decoration:none] hover:bg-surface-tint"
          >
            {t('common.cancel')}
          </Link>
        </div>
      </form>

      <Toast message={toast} onDone={() => setToast('')} />

      <ConfirmDialog
        open={confirmRent}
        title={t('rooms.confirmRentTitle').replace('{room}', room.roomNumber)}
        message={
          <div className="text-[16px] leading-[1.55] text-text-subtle">
            {(Number(room.monthlyRent) > 0
              ? t('rooms.confirmRentBodyFrom').replace('{from}', inr(room.monthlyRent))
              : t('rooms.confirmRentBodyTo')
            ).replace('{to}', inr(rentDraft))}
            <span className="block mt-2 text-[#2b4033] font-[650]">
              {rentChange === 'SPLIT' ? t('rooms.confirmRentSplit') : t('rooms.confirmRentNextCycle')}
            </span>
          </div>
        }
        confirmLabel={t('rooms.confirmRentButton')}
        cancelLabel={t('common.cancel')}
        busy={saving}
        onConfirm={persist}
        onCancel={() => setConfirmRent(false)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title={room.hadResidents ? t('rooms.deactivateTitle') : t('rooms.deleteTitle')}
        message={room.hadResidents ? t('rooms.deactivateHint') : t('rooms.deleteRoomHint')}
        confirmLabel={room.hadResidents ? t('rooms.deactivateRoom') : t('rooms.deleteRoom')}
        cancelLabel={t('common.cancel')}
        tone="danger"
        busy={deleting}
        onConfirm={removeRoom}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  )
}
