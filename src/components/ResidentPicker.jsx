import { useMemo, useState } from 'react'
import { Icon } from './Icon.jsx'

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

export default function ResidentPicker({
  residents,
  value,
  onChange,
  balances = [],
  label = 'Resident',
}) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const selected = residents.find((resident) => resident.id === value)
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return residents.filter(
      (resident) =>
        !query ||
        `${resident.fullName} ${resident.phoneNumber}`.toLowerCase().includes(query),
    )
  }, [residents, search])

  function choose(resident) {
    onChange(resident.id)
    setSearch('')
    setOpen(false)
  }

  return (
    <div className="resident-picker">
      <span className="resident-picker-label">{label}</span>
      {selected && !open && (
        <div className="resident-picker-selected">
          <div>
            <strong>{selected.fullName}</strong>
            <small>
              {selected.phoneNumber}
              {selected.status === 'CHECKED_OUT' ? ' · Checked out' : ''}
            </small>
          </div>
          <span className="resident-picker-balance">
            {(() => {
              const balance = balances.find((item) => item.residentId === selected.id)
              return balance && Number(balance.amountDue) > 0
                ? `${money(balance.amountDue)} due`
                : balance && Number(balance.rentCredit) > 0
                  ? `${money(balance.rentCredit)} credit`
                  : ''
            })()}
          </span>
          <button
            type="button"
            className="resident-picker-change"
            onClick={() => setOpen(true)}
          >
            Change
          </button>
        </div>
      )}
      {(!selected || open) && (
        <>
          <label className="resident-picker-search">
            <Icon name="search" size={18} />
            <input
              autoFocus={open}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or phone number"
              aria-label={`Search ${label.toLowerCase()} by name or phone number`}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear resident search"
              >
                ×
              </button>
            )}
          </label>
          <div className="resident-picker-results" role="listbox" aria-label="Residents">
            {filtered.length === 0 ? (
              <p className="resident-picker-empty">No residents match that search.</p>
            ) : (
              filtered.slice(0, 30).map((resident) => {
                const balance = balances.find((item) => item.residentId === resident.id)
                return (
                  <button
                    type="button"
                    className="resident-picker-option"
                    role="option"
                    aria-selected={resident.id === value}
                    key={resident.id}
                    onClick={() => choose(resident)}
                  >
                    <span className="resident-picker-avatar">
                      {resident.fullName
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </span>
                    <span className="resident-picker-copy">
                      <strong>{resident.fullName}</strong>
                      <small>
                        {resident.phoneNumber}
                        {resident.status === 'CHECKED_OUT' ? ' · Checked out' : ''}
                      </small>
                    </span>
                    {balance && Number(balance.amountDue) > 0 && (
                      <span className="resident-picker-due">
                        {money(balance.amountDue)} due
                      </span>
                    )}
                    {balance &&
                      Number(balance.amountDue) <= 0 &&
                      Number(balance.rentCredit) > 0 && (
                        <span className="resident-picker-credit">Credit</span>
                      )}
                  </button>
                )
              })
            )}
            {filtered.length > 30 && (
              <p className="resident-picker-empty">
                Showing 30 matches. Type more to narrow the list.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
