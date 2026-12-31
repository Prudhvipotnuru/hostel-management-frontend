import { formatDate, formatMoney as money, formatPeriod } from '../utils/formatters.js'
import { waLink } from '../utils/whatsapp.js'
import { Icon } from './Icon.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { useFeatures } from '../hooks/useFeatures.js'

export function BalanceCard({ balance, hostelName, onPay }) {
  const { t, translateCode } = useLanguage()
  const due = Number(balance.amountDue)
  const credit = Number(balance.rentCredit)
  const state = due > 0 ? 'due' : credit > 0 ? 'credit' : 'clear'
  const CHIP = `flex-none rounded-[9px] py-[7px] px-[9px] text-[16px] font-bold whitespace-nowrap [&.due]:bg-danger-soft [&.due]:text-[#a34430] [&.credit]:bg-[#e9f5eb] [&.credit]:text-[#286b3b] [&.clear]:bg-[#f0f2ef] [&.clear]:text-[#6d786f] ${state}`
  const chipText =
    state === 'due'
      ? t('rent.amountDue', { amount: money(due) })
      : state === 'credit'
        ? `${money(credit)} credit`
        : t('rent.filterSettled')
  return (
    <article className="min-w-0 border border-line-faint rounded-[12px] bg-surface p-[13px] hover:-translate-y-[2px] hover:shadow-[0_13px_30px_rgba(29,_55,_39,_0.09)] border-line-faint shadow-[0_3px_12px_rgba(31,_60,_41,_0.025)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease]">
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="flex-[0_0_34px] w-8.5 h-8.5 grid place-items-center rounded-[50%] bg-[#e9f0e7] text-[#49644b] text-[16px] font-bold">
          {balance.residentName
            .split(' ')
            .map((part) => part[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()}
        </div>
        <div className="balance-resident flex-1 min-w-0 [&_strong]:block [&_strong]:wrap-anywhere [&_small]:block [&_small]:wrap-anywhere [&_strong]:text-[18px] [&_strong]:text-ink-soft [&_small]:text-text-muted [&_small]:text-[16px] [&_small]:leading-[1.45] [&_small]:mt-[3px]">
          <strong>{balance.residentName}</strong>
          <small>
            {balance.phoneNumber} ·{' '}
            {balance.status === 'ACTIVE' ? t('status.active') : t('status.checkedOut')}
          </small>
          {due > 0 && (
            <small className="[.balance-resident_&]:text-danger-amount [.balance-resident_&]:font-[650]">
              {Number(balance.totalPayments) === 0
                ? t('rent.noPaymentsRecorded')
                : t('rent.paymentReceived')}
            </small>
          )}
        </div>
        <div className="flex items-center gap-2 flex-none max-mobile:basis-full max-mobile:justify-end max-mobile:mt-1">
        {onPay && state === 'due' ? (
          // the red amount is the one thing the owner wants to act on: a tap
          // opens the payment form already filled with it
          <button
            type="button"
            title={t('act.recordPayment')}
            aria-label={`${t('act.recordPayment')} — ${balance.residentName}`}
            className={`${CHIP} cursor-pointer border-0 hover:brightness-95`}
            // the card sits inside a Link: without this the router swallows the
            // tap and opens the resident instead of the payment form
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onPay(balance)
            }}
          >
            {chipText}
          </button>
        ) : (
          <span className={CHIP}>{chipText}</span>
        )}
        <WhatsAppReminder balance={balance} hostelName={hostelName} />
        </div>
      </div>
      <div className="flex justify-between gap-2 border-t border-t-[#f0f2ef] mt-3 pt-2.5 text-text-muted text-[16px] [&_span]:grid [&_span]:gap-[3px] [&_strong]:text-[17px] [&_strong]:text-[#405044]">
        {(balance.nextDueDate || balance.nextCycleDate) && (
          <span>
            {balance.amountDue > 0 ? t('rent.dueDate') : t('rent.nextPayment')}{' '}
            <strong>{formatDate(balance.nextDueDate || balance.nextCycleDate)}</strong>
          </span>
        )}
      </div>
    </article>
  )
}

export function RentDueCard({ record }) {
  const { t, translateCode } = useLanguage()
  return (
    <article className="min-w-0 border border-line-faint rounded-[12px] bg-surface p-[13px] [&_strong]:text-[18px] [&_strong]:text-ink-soft [&_small]:block [&_small]:text-text-muted [&_small]:text-[16px] [&_small]:leading-[1.45] [&_small]:mt-[3px] border-line-faint shadow-[0_3px_12px_rgba(31,_60,_41,_0.025)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease]">
      <div className="flex items-center justify-between gap-3 [&>div]:min-w-0">
        <div>
          <strong>{record.residentName}</strong>
          <small>
            {formatPeriod(record.periodStart, record.periodEnd)}
          </small>
        </div>
        <span
          className={`inline-flex rounded-[999px] py-1.5 px-[9px] text-[14px] bg-mint-tint text-moss whitespace-nowrap [&.checked_out]:bg-danger-soft [&.checked_out]:text-danger [&.overdue]:bg-danger-soft [&.overdue]:text-danger [&.deduction]:bg-danger-soft [&.deduction]:text-danger [&.due]:bg-[#fff6df] [&.due]:text-[#8f6b1f] [&.upcoming]:bg-[#edf2fb] [&.upcoming]:text-[#4d668f] [&.refund]:bg-danger-soft [&.refund]:text-danger [&.paid]:bg-[#eef5ec] [&.paid]:text-[#527453] [&.collection]:bg-mint-tint [&.collection]:text-moss font-bold tracking-[0.1px] ${record.status.toLowerCase()}`}
        >
          {translateCode(record.status)}
        </span>
      </div>
      <div className="flex items-start justify-start gap-3 flex-wrap border-t border-t-[#eff2ee] mt-2.5 pt-2.5 [&_span]:grid [&_span]:gap-1 [&_span]:text-[#818a82] [&_span]:text-[15px] [&_strong]:text-[16px]">
        <span>
          {t('rent.dueDate')} <strong>{formatDate(record.dueDate)}</strong>
        </span>
        <span>
          {t('rent.rentDues')} <strong>{money(record.amount)}</strong>
        </span>
        <span>
          {t('rent.paidOldestFirst')} <strong>{money(record.amountPaid)}</strong>
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-t-[#eff2ee] mt-2.5 pt-[9px] text-text-quiet text-[16px] [&_strong]:text-danger-amount! [&_strong]:text-[18px]">
        <span>{t('rent.remaining')}</span>
        <strong>{money(record.outstanding)}</strong>
      </div>
    </article>
  )
}

export function PaymentCard({ payment }) {
  const { t, translateCode } = useLanguage()
  return (
    <article className="flex items-center justify-between gap-3 min-w-0 border border-line-faint rounded-[12px] bg-surface p-[13px] [&_strong]:text-[18px] [&_strong]:text-ink-soft [&_small]:block [&_small]:text-text-muted [&_small]:text-[16px] [&_small]:leading-[1.45] [&_small]:mt-[3px] [&>div]:min-w-0 [&>strong]:flex-none [&>strong]:text-[18px] border-line-faint shadow-[0_3px_12px_rgba(31,_60,_41,_0.025)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease]">
      <div className="min-w-0">
        <strong>{payment.residentName}</strong>
        <small>
          {Number(payment.amount) < 0 ? `${t('res.refund')} · ` : ''}
          {formatDate(payment.paymentDate)} · {t(`method.${payment.method}`)}
        </small>
      </div>
      <strong>{money(payment.amount)}</strong>
    </article>
  )
}

/**
 * A reminder the owner sends himself, with the message already written. Short
 * on purpose: a reminder that reads like a demand gets ignored.
 */
function WhatsAppReminder({ balance, hostelName }) {
  const { t } = useLanguage()
  const { has } = useFeatures()
  // not in this owner's deal - the button is not part of the product for him
  if (!has('WHATSAPP_REMINDER')) return null
  const due = Number(balance.amountDue)
  const when = balance.nextDueDate || balance.nextCycleDate
  const message =
    due > 0
      ? t('rent.remindOverdue', {
          name: balance.residentName,
          amount: money(due),
          period: formatDate(balance.nextDueDate || balance.nextCycleDate),
          hostel: hostelName || '',
        })
      : t('rent.remindSoon', {
          name: balance.residentName,
          date: formatDate(when),
          hostel: hostelName || '',
        })
  const href = waLink(balance.phoneNumber, message)

  if (!href) {
    return (
      <span
        title={t('rent.noPhone')}
        className="flex-none grid place-items-center w-9 h-9 rounded-[9px] bg-[#f0f2ef] text-[#b3bcb4]"
        aria-label={t('rent.noPhone')}
      >
        <Icon name="whatsapp" size={17} />
      </span>
    )
  }
  // A button, not a link: the card itself is wrapped in a <Link>, and an anchor
  // inside an anchor is invalid HTML - the router swallowed the click and opened
  // the resident instead of WhatsApp.
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        window.open(href, '_blank', 'noopener,noreferrer')
      }}
      title={t('rent.remindOnWhatsApp')}
      aria-label={t('rent.remindOnWhatsApp')}
      className="flex-none grid place-items-center w-9 h-9 rounded-[9px] border-0 bg-[#e9f5eb] text-[#286b3b] cursor-pointer hover:bg-[#d8ecdc]"
    >
      <Icon name="whatsapp" size={17} />
    </button>
  )
}
