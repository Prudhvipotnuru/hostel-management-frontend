import { formatDate, formatMoney as money } from '../utils/formatters.js'

export function BalanceCard({ balance }) {
  const due = Number(balance.amountDue)
  const credit = Number(balance.rentCredit)
  const state = due > 0 ? 'due' : credit > 0 ? 'credit' : 'clear'
  return (
    <article className="balance-card">
      <div className="balance-card-heading">
        <div className="resident-picker-avatar">
          {balance.residentName
            .split(' ')
            .map((part) => part[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()}
        </div>
        <div className="balance-resident">
          <strong>{balance.residentName}</strong>
          <small>
            {balance.phoneNumber} ·{' '}
            {balance.status === 'ACTIVE' ? 'Active' : 'Checked out'}
          </small>
          {due > 0 && (
            <small className="balance-payment-note">
              {Number(balance.totalPayments) === 0
                ? 'No rent payments recorded'
                : 'Payment received · balance still due'}
            </small>
          )}
        </div>
        <span className={`balance-pill ${state}`}>
          {state === 'due'
            ? `${money(due)} due`
            : state === 'credit'
              ? `${money(credit)} credit`
              : 'Settled'}
        </span>
      </div>
      <div className="balance-card-totals">
        <span>
          Rent <strong>{money(balance.totalRent)}</strong>
        </span>
        <span>
          Payments <strong>{money(balance.totalPayments)}</strong>
        </span>
      </div>
    </article>
  )
}

export function RentDueCard({ record }) {
  return (
    <article className="rent-due-card">
      <div className="rent-due-card-heading">
        <div>
          <strong>{record.residentName}</strong>
          <small>
            {formatDate(record.periodStart)} – {formatDate(record.periodEnd)}
          </small>
        </div>
        <span className={`resident-status ${record.status.toLowerCase()}`}>
          {record.status}
        </span>
      </div>
      <div className="rent-due-card-details">
        <span>
          Due date <strong>{formatDate(record.dueDate)}</strong>
        </span>
        <span>
          Rent <strong>{money(record.amount)}</strong>
        </span>
        <span>
          Paid oldest first <strong>{money(record.amountPaid)}</strong>
        </span>
      </div>
      <div className="rent-due-card-balance">
        <span>Remaining</span>
        <strong>{money(record.outstanding)}</strong>
      </div>
    </article>
  )
}

export function PaymentCard({ payment }) {
  return (
    <article className="payment-card flex items-center justify-between gap-3">
      <div className="min-w-0">
        <strong>{payment.residentName}</strong>
        <small>
          {formatDate(payment.paymentDate)} · {payment.method}
        </small>
      </div>
      <strong>{money(payment.amount)}</strong>
    </article>
  )
}
