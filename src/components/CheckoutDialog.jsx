import { useEffect, useRef, useState } from 'react'
import { api } from '../services/apiClient.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { isoDay, shortDay } from '../utils/billing.js'
import { useDialogClose } from '../utils/dialog.js'
import { lastDayOf } from '../utils/formatters.js'

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const round2 = (n) => Math.round(n * 100) / 100
const CARD = 'rounded-[12px] border border-[#dbe7dc] bg-surface p-3'
const ROW = 'flex items-baseline justify-between gap-3'
const FIELD =
  'w-[118px] h-[40px] rounded-[8px] border border-line px-2 text-[16px] font-[650] text-right tabular-nums'
const BTN =
  'min-h-12 rounded-[10px] px-4 text-[16px] font-[650] border border-accent-strong text-white bg-[linear-gradient(135deg,_#347d50,_#236442)] disabled:opacity-50'
const BTN_GHOST =
  'min-h-12 rounded-[10px] px-4 text-[16px] font-[650] border border-line bg-surface text-ink'

/**
 * Check out a resident: the rent for the days he stayed, the rent he already
 * paid for days he will not stay (kept or refunded), and the deposit.
 */
export default function CheckoutDialog({ resident, hostelId, onClose, onDone }) {
  const { t } = useLanguage()
  const today = isoDay(new Date())
  const [date, setDate] = useState(today)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [unusedRent, setUnusedRent] = useState('KEEP')
  const [refundAmount, setRefundAmount] = useState('')
  const [refundMethod, setRefundMethod] = useState('CASH')
  const [useDeposit, setUseDeposit] = useState(false)
  const [deductAmount, setDeductAmount] = useState('')
  const [deductReason, setDeductReason] = useState('')
  // what the owner decides to charge for the stay; '' = the days he stayed
  // null = the calculated amount, '' = the owner cleared the field
  const [charge, setCharge] = useState(null)
  // the box the owner types in, and the value the preview asks for - one
  // request when the typing stops instead of one per keystroke
  const [chargeQuery, setChargeQuery] = useState(null)
  useEffect(() => {
    const timer = setTimeout(() => setChargeQuery(charge), 300)
    return () => clearTimeout(timer)
  }, [charge])
  const depositTouched = useRef(false)
  // a tap outside closes it, unless the checkout is being saved
  const backdrop = useDialogClose(() => {
    if (!saving) onClose()
  })

  useEffect(() => {
    if (!date) return
    let active = true
    setLoading(true)
    setError('')
    api
      .get(
        `/residents/${resident.id}/checkout-preview?on=${date}${
          chargeQuery !== null && chargeQuery !== '' && Number(chargeQuery) >= 0
            ? `&charge=${chargeQuery}`
            : ''
        }`,
        { hostelId },
      )
      .then((rows) => {
        if (!active) return
        setPreview(rows)
        // owes money and has a deposit: clear the dues with it unless the
        // owner says otherwise - a refund while he still owes makes no sense
        if (!depositTouched.current) {
          setUseDeposit(Number(rows.amountDue) > 0 && Number(rows.depositHeld) > 0)
        }
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        // the numbers on screen belong to the date that worked: clear them so
        // the button cannot send a date the server already refused
        setPreview(null)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [resident.id, hostelId, date, chargeQuery])

  const due = Number(preview?.amountDue || 0)
  const unused = Number(preview?.unusedRent || 0)
  const depositHeld = Number(preview?.depositHeld || 0)

  const usedForDues = useDeposit && due > 0 && depositHeld > 0 ? round2(Math.min(due, depositHeld)) : 0
  const remainingDue = round2(due - usedForDues)
  // what the deposit still holds after the dues took their share
  const heldAfterDues = round2(depositHeld - usedForDues)
  const deducted = Math.min(Math.max(Number(deductAmount) || 0, 0), heldAfterDues)
  const depositRefund = round2(heldAfterDues - deducted)
  const unusedRefund =
    unusedRent === 'REFUND'
      ? round2(Math.min(refundAmount === '' ? unused : Math.max(0, Number(refundAmount) || 0), unused))
      : 0
  const totalRefund = round2(depositRefund + unusedRefund)

  // what is left of the deposit after the dues is all that can be deducted
  useEffect(() => {
    if (Number(deductAmount) > heldAfterDues) {
      setDeductAmount(heldAfterDues > 0 ? String(heldAfterDues) : '')
    }
  }, [heldAfterDues, deductAmount])

  async function confirm() {
    setSaving(true)
    setError('')
    try {
      await api.post(
        `/residents/${resident.id}/checkouts`,
        {
          checkedOutOn: date,
          unusedRent: unusedRent === 'REFUND' ? 'REFUND' : 'KEEP',
          refundAmount: unusedRefund,
          refundMethod,
          useDepositForDues: usedForDues > 0,
          deductAmount: deducted,
          deductReason: deductReason.trim() || null,
          chargeAmount: charge === null || charge === '' ? null : Math.max(0, Number(charge)),
        },
        { hostelId },
      )
      onDone()
    } catch (err) {
      setError(err.message || String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-scrim grid place-items-center p-4 z-50"
      role="presentation"
      {...backdrop}
    >
      <section
        className="w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-line-faint bg-surface p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)] max-mobile:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <h2 id="checkout-title" className="font-serif text-[26px] font-medium text-deep-green m-0">
          {t('checkout.title').replace('{name}', resident.fullName)}
        </h2>

        <label className="block mt-3 text-[15px] font-[650] text-[#556256]">
          {t('form.checkoutDate')}
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => {
              setDate(e.target.value)
              setCharge(null)
              // another date is another unused-rent figure: start it over
              setRefundAmount('')
            }}
            className="block w-full mt-[5px] min-h-11 rounded-[9px] border border-line px-2.5 text-[17px]"
          />
        </label>

        {error && <p className="text-[16px] font-[650] text-[#a1442f] mt-3 mb-0">{error}</p>}

        {loading && !preview && <p className="text-[16px] text-text-muted mt-3 mb-0">{t('common.loading')}</p>}

        {preview && (
          <>
            <div className={`${CARD} mt-3`}>
              {(preview.earlierLines || []).length > 0 && (
                <details className="mb-2.5 pb-2.5 border-b border-[#eef2ee] group">
                  <summary className="flex items-baseline justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="text-[14px] text-text-muted">
                      {t('checkout.previousBills').replace('{count}', String(preview.earlierLines.length))}
                    </span>
                    <span className="flex items-center gap-2 text-[15px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                      {money(
                        preview.earlierLines.reduce((sum, line) => sum + Number(line.amount || 0), 0),
                      )}
                      <span className="text-[12px] text-text-muted group-open:hidden">▾</span>
                      <span className="text-[12px] text-text-muted hidden group-open:inline">▴</span>
                    </span>
                  </summary>
                  <div className="grid gap-1.5 mt-2">
                    {preview.earlierLines.map((line, index) => (
                      <div key={`${line.from}-e${index}`} className={ROW}>
                        <span className="text-[13px] text-text-muted">
                          {shortDay(line.from)} → {shortDay(isoDay(lastDayOf(line.to)))}
                          {Number(line.outstanding) > 0 && (
                            <span className="block text-[12px] text-[#a1442f]">
                              {t('checkout.stillOwed').replace('{amount}', money(line.outstanding))}
                            </span>
                          )}
                        </span>
                        <span className="text-[15px] text-[#2b4033] tabular-nums whitespace-nowrap">
                          {money(line.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {(preview.lines || []).map((line, index) => {
                const days = Math.round(
                  (new Date(`${line.to}T00:00:00`) - new Date(`${line.from}T00:00:00`)) / 86400000,
                )
                return (
                  <div
                    key={`${line.from}-${index}`}
                    className={`${ROW} ${index === 0 ? '' : 'mt-1.5'}`}
                  >
                    <span className="text-[14px] text-text-muted">
                      {shortDay(line.from)} → {shortDay(isoDay(lastDayOf(line.to)))}
                      <span className="block text-[13px]">
                        {days} {days === 1 ? t('rooms.day') : t('rooms.days')}
                      </span>
                    </span>
                    {line.settled ? (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={charge === null ? String(preview.nowCharged ?? line.amount) : charge}
                        onChange={(e) => setCharge(e.target.value)}
                        aria-label={t('checkout.rentForStay')}
                        className={FIELD}
                      />
                    ) : (
                      <span className="text-[16px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                        {money(line.amount)}
                      </span>
                    )}
                  </div>
                )
              })}

              {(preview.lines || []).length === 0 && (
                <div className={`${ROW} mt-2`}>
                  <span className="text-[14px] text-text-muted">
                    {t('checkout.rentForStay')}
                    <span className="block text-[13px]">
                      {t('checkout.daysStayed').replace('{days}', String(preview.daysStayed || 0))}
                    </span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={charge === null ? String(preview.nowCharged ?? '') : charge}
                    onChange={(e) => setCharge(e.target.value)}
                    aria-label={t('checkout.rentForStay')}
                    className={FIELD}
                  />
                </div>
              )}

              <p className="text-[13px] text-text-muted mt-1.5 mb-0">{t('checkout.rentForStayHint')}</p>
              {Number(preview.wasCharged || 0) > Number(preview.nowCharged || 0) && (
                <div className={`${ROW} mt-1.5`}>
                  <span className="text-[14px] text-text-muted">{t('checkout.wasBilled')}</span>
                  <span className="text-[15px] text-text-muted tabular-nums line-through whitespace-nowrap">
                    {money(preview.wasCharged)}
                  </span>
                </div>
              )}

            </div>

            <div className={`${CARD} mt-2`}>
              <div className={ROW}>
                <span className="text-[15px] font-[650] text-[#2b4033]">{t('checkout.rentBilled')}</span>
                <span className="text-[17px] font-[650] text-[#2b4033] tabular-nums whitespace-nowrap">
                  {money(preview.rentBilled)}
                </span>
              </div>
              <div className={`${ROW} mt-1.5`}>
                <span className="text-[15px] text-text-muted">{t('checkout.paid')}</span>
                <span className="text-[16px] font-[650] text-[#2b4033] tabular-nums">
                  {money(preview.totalPaid)}
                </span>
              </div>

              {due > 0 && (
                <div className={`${ROW} mt-1.5`}>
                  <span className={`text-[15px] font-[650] ${remainingDue > 0 ? 'text-[#a1442f]' : 'text-[#2b4033]'}`}>
                    {t('checkout.stillOwes')}
                    {usedForDues > 0 && (
                      <span className="block text-[13px] font-normal text-text-muted">
                        {t('checkout.depositCovered')
                          .replace('{amount}', money(usedForDues))
                          .replace('{before}', money(due))}
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-[16px] font-[650] tabular-nums ${
                      remainingDue > 0 ? 'text-[#a1442f]' : 'text-[#2b4033]'
                    }`}
                  >
                    {money(remainingDue)}
                  </span>
                </div>
              )}

              {remainingDue > 0 && (
                <p className="text-[14px] text-text-muted mt-1.5 mb-0">{t('checkout.duesWarning')}</p>
              )}

              {unused > 0 && (
                <div className="mt-3 pt-3 border-t border-[#eef2ee]">
                  <div className={ROW}>
                    <span className="text-[15px] font-[650] text-[#2b4033]">{t('checkout.unusedRent')}</span>
                    <span className="text-[16px] font-[650] text-[#2b4033] tabular-nums">{money(unused)}</span>
                  </div>
                  <div className="grid gap-2 mt-2">
                    {[
                      ['KEEP', t('checkout.keepIt'), t('checkout.keepItHint')],
                      ['REFUND', t('checkout.refundIt'), t('checkout.refundItHint')],
                    ].map(([value, label, hint]) => (
                      <label
                        key={value}
                        className={`flex items-start gap-2.5 rounded-[9px] border p-2.5 cursor-pointer ${
                          unusedRent === value ? 'border-[#9dc7a8] bg-mint-soft' : 'border-[#e0e9df] bg-surface'
                        }`}
                      >
                        <input
                          type="radio"
                          name="unusedRent"
                          className="mt-[3px] flex-none accent-[#2f7a4a]"
                          style={{ width: 18, height: 18 }}
                          checked={unusedRent === value}
                          onChange={() => setUnusedRent(value)}
                        />
                        <span className="text-[16px] font-[650] text-[#2b4033] leading-[1.35]">
                          {label}
                          <span className="block text-[14px] font-normal text-[#7c877c]">{hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {unusedRent === 'REFUND' && (
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-[14px] text-text-muted">{t('checkout.refundAmount')}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        max={unused}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder={unused.toFixed(2)}
                        className={FIELD}
                      />
                    </div>
                  )}
                  {unusedRent === 'REFUND' && (
                    <div className="mt-2">
                      <span className="text-[14px] text-text-muted">{t('checkout.refundMethod')}</span>
                      <div className="flex gap-2 mt-1">
                        {['CASH', 'UPI', 'BANK_TRANSFER'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setRefundMethod(m)}
                            className={`h-[38px] px-3 rounded-[9px] border text-[15px] font-[650] cursor-pointer ${
                              refundMethod === m
                                ? 'border-accent-strong bg-mint-soft text-forest'
                                : 'border-line bg-surface text-text-muted'
                            }`}
                          >
                            {t(`method.${m}`)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {depositHeld > 0 && (
              <div className={`${CARD} mt-2`}>
                <div className={ROW}>
                  <span className="text-[15px] text-text-muted">{t('reports.depositsHeld')}</span>
                  <span className="text-[16px] font-[650] text-[#2b4033] tabular-nums">{money(depositHeld)}</span>
                </div>

                {due > 0 && (
                  <label className="flex items-center justify-between gap-2 mt-2.5 cursor-pointer">
                    <span className="text-[15px] font-[650] text-[#2b4033]">
                      {t('checkout.useDeposit')}
                      {usedForDues > 0 && (
                        <span className="block text-[13px] font-normal text-text-muted">
                          −{money(usedForDues)}
                        </span>
                      )}
                    </span>
                    <input
                      type="checkbox"
                      checked={useDeposit}
                      onChange={(e) => {
                        depositTouched.current = true
                        setUseDeposit(e.target.checked)
                      }}
                      className="h-[20px] w-[20px] accent-[#2f7a4a]"
                    />
                  </label>
                )}

                <label className="flex items-center justify-between gap-2 mt-2">
                  <span className="text-[15px] text-text-muted">
                    {t('checkout.deductFromDeposit')}
                    <span className="block text-[13px]">
                      {heldAfterDues > 0
                        ? t('checkout.deductUpTo').replace('{amount}', money(heldAfterDues))
                        : t('checkout.nothingLeftAfterDues')}
                    </span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    max={heldAfterDues}
                    disabled={heldAfterDues <= 0}
                    value={deductAmount}
                    onChange={(e) => {
                      const typed = Number(e.target.value) || 0
                      setDeductAmount(
                        heldAfterDues > 0 ? String(Math.min(typed, heldAfterDues)) : '',
                      )
                    }}
                    placeholder="0"
                    className={`${FIELD} disabled:opacity-45`}
                  />
                </label>
                {Number(deductAmount) > 0 && (
                  <input
                    value={deductReason}
                    onChange={(e) => setDeductReason(e.target.value)}
                    placeholder={t('checkout.deductReason')}
                    maxLength={60}
                    className="mt-2 w-full h-[40px] rounded-[8px] border border-line px-2.5 text-[15px]"
                  />
                )}
              </div>
            )}

            <div className={`${CARD} mt-2 bg-[#f3f8f2]`}>
              <div className={ROW}>
                <span className="text-[15px] font-[650] text-[#2b4033]">{t('checkout.refundTotal')}</span>
                <span className="text-[20px] font-[650] text-deep-green tabular-nums whitespace-nowrap">
                  {money(totalRefund)}
                </span>
              </div>
              {totalRefund > 0 && (
                <p className="text-[13px] text-text-muted mt-1 mb-0">
                  {t('checkout.refundBreakup')
                    .replace('{unused}', money(unusedRefund))
                    .replace('{deposit}', money(depositRefund))}
                </p>
              )}
            </div>
          </>
        )}

        <div className="mt-5 flex gap-2">
          <button type="button" className={`${BTN_GHOST} flex-1`} onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className={`${BTN} flex-1`}
            onClick={confirm}
            disabled={saving || !preview}
          >
            {saving ? t('checkout.saving') : t('checkout.confirm')}
          </button>
        </div>
      </section>
    </div>
  )
}
