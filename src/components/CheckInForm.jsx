import { useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext.jsx'

/**
 * The check-in form, extracted from ResidentsPage.
 *
 * Presentational: the page owns the form state and the submit handler, so
 * moving this out cannot change behaviour.
 */

/** Days from the billing start to the next cycle boundary - what gets prorated. */
function proratedDays(form) {
  const start = form.billingStartOn || form.joinedOn
  if (!start) return 0
  const s = new Date(`${start}T00:00:00`)
  const dayOf = (y, m) => Math.min(cycleDayOf(form, s), new Date(y, m + 1, 0).getDate())
  let y = s.getFullYear()
  let m = s.getMonth()
  let boundary = new Date(y, m, dayOf(y, m))
  if (boundary < s) {
    m += 1
    if (m > 11) { m = 0; y += 1 }
    boundary = new Date(y, m, dayOf(y, m))
  }
  return Math.round((boundary - s) / 86400000)
}

function cycleDayOf(form, start) {
  if (form.billingMethod === 'FIRST_OF_MONTH') return 1
  if (form.billingMethod === 'CUSTOM_DAY') return Number(form.cycleDay) || 1
  return start.getDate()
}


/** The first bill under one billing approach - proration, then the first full month. */
export function billFor(form, method, cycleDay) {
  const start = form.billingStartOn || form.joinedOn
  const monthly = Number(form.monthlyRent) || 0
  const rate = Number(form.dailyRate) || 0
  if (!start || !monthly) return null

  const s = new Date(`${start}T00:00:00`)
  const day = method === 'FIRST_OF_MONTH' ? 1 : method === 'CUSTOM_DAY' ? cycleDay : s.getDate()
  const dayOf = (y, m) => Math.min(day, new Date(y, m + 1, 0).getDate())
  let y = s.getFullYear()
  let m = s.getMonth()
  let boundary = new Date(y, m, dayOf(y, m))
  if (boundary < s) {
    m += 1
    if (m > 11) { m = 0; y += 1 }
    boundary = new Date(y, m, dayOf(y, m))
  }
  const days = Math.round((boundary - s) / 86400000)
  // the first full cycle starts where the proration ends and runs one month
  const monthEnd = new Date(boundary.getFullYear(), boundary.getMonth() + 1,
    dayOf(boundary.getFullYear(), boundary.getMonth() + 1))
  return {
    method,
    days,
    boundary: isoDay(boundary),
    from: start,
    to: isoDay(boundary),
    monthFrom: isoDay(boundary),
    monthTo: isoDay(monthEnd),
    proration: days > 0 ? +(days * rate).toFixed(2) : 0,
    monthly,
  }
}

/** A date as YYYY-MM-DD in the owner's own timezone. toISOString() would use
 *  UTC and shift every date back a day in IST. */
function isoDay(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 25 Dec - 31 Dec, the way the ledger writes periods. */
function shortDay(iso) {
  if (!iso) return ''
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function periodRange(from, to) {
  if (!from || !to) return ''
  // `to` is the day the next period starts, so the last day billed is the day before
  const last = new Date(`${to}T00:00:00`)
  last.setDate(last.getDate() - 1)
  return `${shortDay(from)} – ${shortDay(isoDay(last))}`
}

export default function CheckInForm({ form, setForm, rooms, pickRoom, saving, onSubmit, hostelDailyRate }) {
  const { t } = useLanguage()
  const [showPreview, setShowPreview] = useState(false)
  // the rate follows the monthly fee until the owner types his own
  const [rateTouched, setRateTouched] = useState(false)
  const isMonthly = (form.billingMode || 'MONTHLY') !== 'DAILY'
  const cycleDayValue = Number(form.cycleDay)
  const cycleDayInvalid =
    isMonthly &&
    form.billingMethod === 'CUSTOM_DAY' &&
    (!Number.isInteger(cycleDayValue) || cycleDayValue < 1 || cycleDayValue > 31)

  const previewKey = JSON.stringify([form.joinedOn, form.billingStartOn, form.billingMethod,
    form.cycleDay, form.monthlyRent, form.dailyRate])
  const [shownKey, setShownKey] = useState(null)
  const previewVisible = showPreview && shownKey === previewKey
  const derivedRate =
    Number(form.monthlyRent) > 0 ? (Number(form.monthlyRent) / 30).toFixed(2) : null
  const days = proratedDays(form)
  const rate = Number(form.dailyRate) || 0
  const selectedBill = cycleDayInvalid
    ? null
    : billFor(form, form.billingMethod, Number(form.cycleDay) || 1)
  const approachLabel =
    form.billingMethod === 'FIRST_OF_MONTH'
      ? t('form.approachFirstOfMonth')
      : form.billingMethod === 'CUSTOM_DAY'
        ? `${t('form.approachCustom')} (${form.cycleDay})`
        : t('form.approachJoining')
  const calcProration = selectedBill?.proration ?? 0
  const prorationValue =
    form.prorationAmount === undefined || form.prorationAmount === null || form.prorationAmount === ''
      ? calcProration
      : Number(form.prorationAmount)
  const totalBill = prorationValue + (selectedBill?.monthly ?? 0)
  const roundTo = (value, step, up) =>
    up ? Math.ceil(value / step) * step : Math.floor(value / step) * step
  return (
    <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium max-mobile:rounded-[13px] max-mobile:p-[17px]">
      <form
        className="inline-form"
        onSubmit={onSubmit}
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
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  joinedOn: e.target.value,
                  // follow the joining date until the owner picks a billing date
                  // of their own, so a back-dated resident needs one change
                  billingStartOn: prev.billingStartTouched
                    ? prev.billingStartOn
                    : e.target.value,
                }))
              }
            />
          </label>
          <label>
            {t('form.openingBalance')}
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={form.openingBalance || ''}
              onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
            />
          </label>
          <label>
            {t('form.billingStart')}
            <input
              type="date"
              value={form.billingStartOn || ''}
              min={form.joinedOn}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  billingStartOn: e.target.value,
                  billingStartTouched: true,
                }))
              }
            />
          </label>
        </div>
        <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr]">
          <label>
            {t('form.billingMode')}
            <select
              value={form.billingMode || 'MONTHLY'}
              onChange={(e) => {
                const mode = e.target.value
                setForm({
                  ...form,
                  billingMode: mode,
                  ...(mode === 'DAILY' && hostelDailyRate
                    ? { dailyRate: String(hostelDailyRate) }
                    : {}),
                })
              }}
            >
              <option value="MONTHLY">{t('form.modeMonthly')}</option>
              <option value="DAILY">{t('form.modeDaily')}</option>
            </select>
          </label>
          {(form.billingMode || 'MONTHLY') === 'DAILY' && (
            <label>
              {t('form.stayDays')}
              <input
                type="number"
                min="1"
                required
                value={form.stayDays || ''}
                onChange={(e) => setForm({ ...form, stayDays: e.target.value })}
              />
            </label>
          )}
        </div>
        <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
          {isMonthly && (
            <>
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
                    aria-invalid={cycleDayInvalid}
                  />
                  {cycleDayInvalid && (
                    <span className="text-[15px] font-[650] text-[#a34430] mt-[4px]">
                      {t('form.cycleDayInvalid')}
                    </span>
                  )}
                </label>
              )}
            </>
          )}
          <label>
            {t('form.room')}{' '}
            <span className="text-text-ghost font-normal ml-[3px]">
              {t('form.assignLater')}
            </span>
            <select
              value={form.roomId}
              onChange={(e) => pickRoom(e, (roomId, firstBed, rates) => {
                // a room that names its own proration rate is the owner's choice
                setRateTouched(Boolean(rates?.prorationRate))
                setForm({
                ...form,
                roomId,
                bedId: firstBed,
                monthlyRent: rates?.monthlyRent ?? form.monthlyRent,
                dailyRate:
                  form.billingMode === 'DAILY'
                    ? rates?.dailyRate ?? form.dailyRate
                    : rates?.prorationRate ??
                      (Number(rates?.monthlyRent) > 0
                        ? (Number(rates.monthlyRent) / 30).toFixed(2)
                        : rates?.dailyRate) ??
                      form.dailyRate,
                })
              })}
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
          {isMonthly && (
            <label>
              {t('form.monthlyRent')}
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.monthlyRent}
                onChange={(e) => {
                  const value = e.target.value
                  const derived = Number(value) > 0 ? (Number(value) / 30).toFixed(2) : ''
                  setForm({
                    ...form,
                    monthlyRent: value,
                    ...(rateTouched ? {} : { dailyRate: derived }),
                  })
                }}
              />
            </label>
          )}
          <label>
            {t('form.dailyRate')}
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.dailyRate}
              onChange={(e) => {
                setRateTouched(true)
                setForm({ ...form, dailyRate: e.target.value })
              }}
            />
            {isMonthly && derivedRate !== null && (
              <span className="block text-[15px] text-text-dim mt-[4px]">
                {t('form.dailyRateHint').replace('{amount}', derivedRate)}
                {String(form.dailyRate) !== derivedRate && (
                  <button
                    type="button"
                    className="ml-[8px] underline text-[15px] bg-transparent border-0 p-0 cursor-pointer text-[#2f7a4a]"
                    onClick={() => {
                      setRateTouched(false)
                      setForm({ ...form, dailyRate: derivedRate })
                    }}
                  >
                    {t('form.useDerivedRate')}
                  </button>
                )}
              </span>
            )}
          </label>
        </div>
        {(form.billingMode || 'MONTHLY') !== 'DAILY' && (
        <>
        <div className="mt-[-2px]">
          <button
            type="button"
            disabled={cycleDayInvalid}
            onClick={() => {
              setShowPreview((v) => !v)
              setShownKey(previewKey)
              setForm({ ...form, prorationAmount: null, previewed: true })
            }}
            className="h-[38px] px-4 rounded-[9px] border border-[#caddcc] bg-[#f6faf6] text-[#2a6940] text-[16px] font-[650] cursor-pointer"
          >
            {previewVisible ? t('form.hidePreview') : t('form.previewBill')}
          </button>
          {previewVisible && selectedBill && (
            <div className="mt-3 rounded-[14px] border border-[#dbe7dc] bg-[#f8fbf8] overflow-hidden">
              <p className="m-0 px-4 py-2.5 text-[15px] text-text-muted bg-[#f1f7f1] border-b border-[#e6eee5]">
                {approachLabel} · {selectedBill.days} {t('form.prorationDays').toLowerCase()}
              </p>

              {selectedBill.proration > 0 && (
                <div className="px-4 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[17px] font-[650] text-[#2b4033]">
                      {t('form.prorationAmount')}
                      <span className="block text-[14px] font-normal text-text-muted mt-[2px]">
                        {periodRange(selectedBill.from, selectedBill.to)}
                      </span>
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={prorationValue}
                      onChange={(e) => setForm({ ...form, prorationAmount: e.target.value })}
                      className="w-[132px] h-[44px] rounded-[9px] border border-line px-2.5 text-[18px] font-[650] text-right tabular-nums"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, prorationAmount: roundTo(calcProration, 10, false) })}
                      className="h-[40px] whitespace-nowrap px-3.5 rounded-[9px] border border-[#caddcc] bg-[#eef7ef] text-[16px] font-[650] text-[#2a6940] cursor-pointer"
                    >
                      {t('form.roundDown')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, prorationAmount: roundTo(calcProration, 10, true) })}
                      className="h-[40px] whitespace-nowrap px-3.5 rounded-[9px] border border-[#caddcc] bg-[#eef7ef] text-[16px] font-[650] text-[#2a6940] cursor-pointer"
                    >
                      {t('form.roundUp')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, prorationAmount: null })}
                      className="h-[40px] whitespace-nowrap px-3.5 rounded-[9px] border border-line bg-surface text-[16px] text-text-muted cursor-pointer"
                    >
                      {t('form.roundExact')}
                    </button>
                  </div>
                  <p className="text-[14px] text-text-muted mt-2.5 mb-0">
                    {t('form.prorationFormula')
                      .replace('{days}', String(selectedBill.days))
                      .replace('{amount}', calcProration.toFixed(2))}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-[#e6eee5] text-[17px] text-[#2b4033]">
                <span>
                  {t('form.firstMonth')}
                  <span className="block text-[14px] font-normal text-text-muted mt-[2px]">
                    {periodRange(selectedBill.monthFrom, selectedBill.monthTo)}
                  </span>
                </span>
                <span className="font-[650] tabular-nums">₹{selectedBill.monthly.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[#eef7ef] border-t border-[#dbe7dc] text-[18px] font-[650] text-[#1f4d33]">
                <span>{t('form.totalFirstBill')}</span>
                <span className="tabular-nums">₹{totalBill.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>
        </>
        )}
        <div className="form-actions flex justify-end pt-[3px]">
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
            disabled={saving || cycleDayInvalid}
          >
            {saving ? 'Saving check-in…' : 'Confirm check-in'}
          </button>
        </div>
      </form>
    </section>
  )
}
