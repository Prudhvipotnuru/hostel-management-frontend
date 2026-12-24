import { fuzzyMatch } from '../utils/search.js'
import { useMemo, useState } from 'react'
import { Icon } from './Icon.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMoney as money } from '../utils/formatters.js'

export default function ResidentPicker({
  residents,
  value,
  onChange,
  balances = [],
  label,
}) {
  const { t } = useLanguage()
  const labelText = label || t('dep.resident')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const selected = residents.find((resident) => resident.id === value)
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return residents.filter(
      (resident) =>
        !query ||
        fuzzyMatch(`${resident.fullName} ${resident.phoneNumber}`, query),
    )
  }, [residents, search])

  function choose(resident) {
    onChange(resident.id)
    setSearch('')
    setOpen(false)
  }

  return (
    <div className="grid gap-2 min-w-0">
      <span className="text-[#58645a] text-[17px] font-[650]">{labelText}</span>
      {selected && !open && (
        <div className="flex items-center gap-[9px] min-h-15 py-[9px] px-2.5 border border-line-faint rounded-[8px] bg-surface [&>div:nth-child(1)]:flex-1 [&>div:nth-child(1)]:min-w-0 [&_strong]:block [&_strong]:wrap-anywhere [&_small]:block [&_small]:wrap-anywhere [&_strong]:text-[18px] [&_strong]:text-ink-soft [&_small]:text-[16px] [&_small]:text-text-muted [&_small]:mt-[3px]">
          <div>
            <strong>{selected.fullName}</strong>
            <small>
              {selected.phoneNumber}
              {selected.status === 'CHECKED_OUT' ? ' · Checked out' : ''}
            </small>
          </div>
          <span className="text-[#9b543f] text-[16px] font-[650] whitespace-nowrap">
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
            className="border-0 bg-transparent text-[#38684a] text-[17px] font-[650] p-2"
            onClick={() => setOpen(true)}
          >
            {t('act.change')}
          </button>
        </div>
      )}
      {(!selected || open) && (
        <>
          <label className="flex items-center gap-[9px] min-h-12 py-0 px-3 border border-line-faint rounded-[10px] bg-surface text-text-muted [&_input]:w-full [&_input]:min-w-0 [&_input]:min-h-10.5 [&_input]:border-0 [&_input]:[outline:0] [&_input]:bg-transparent [&_input]:text-[#26352a] [&_input]:[font:inherit] [&_input]:text-[18px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-[#718074] [&_button]:text-[25px] border-line">
            <Icon name="search" size={18} />
            <input
              autoFocus={open}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('dep.searchPlaceholder')}
              aria-label={`${t("empty.searchResidents")}`}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={t('res.clearSearch')}
              >
                ×
              </button>
            )}
          </label>
          <div
            className="max-h-67.5 [overflow-y:auto] border border-[#e4e9e3] rounded-[8px] bg-surface"
            role="listbox"
            aria-label={t('nav.residents')}
          >
            {filtered.length === 0 ? (
              <p className="m-0 p-[15px] text-text-quiet text-[17px] text-center">
                {t('empty.noSearchMatch')}
              </p>
            ) : (
              filtered.slice(0, 30).map((resident) => {
                const balance = balances.find((item) => item.residentId === resident.id)
                return (
                  <button
                    type="button"
                    className="flex items-center gap-[9px] w-full min-h-15.5 py-2 px-2.5 border-0 border-b border-b-[#eff2ef] bg-surface text-left last:border-b-0 aria-selected:bg-[#f1f6f0] active:bg-[#f1f6f0] hover:bg-[#f4f9f4]"
                    role="option"
                    aria-selected={resident.id === value}
                    key={resident.id}
                    onClick={() => choose(resident)}
                  >
                    <span className="flex-[0_0_34px] w-8.5 h-8.5 grid place-items-center rounded-[50%] bg-[#e9f0e7] text-[#49644b] text-[16px] font-bold">
                      {resident.fullName
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </span>
                    <span className="flex-1 min-w-0 [&_strong]:block [&_strong]:wrap-anywhere [&_small]:block [&_small]:wrap-anywhere [&_strong]:text-[17px] [&_strong]:text-[#344136] [&_small]:text-[15px] [&_small]:text-[#858e86] [&_small]:mt-[3px]">
                      <strong>{resident.fullName}</strong>
                      <small>
                        {resident.phoneNumber}
                        {resident.status === 'CHECKED_OUT' ? ' · Checked out' : ''}
                      </small>
                    </span>
                    {balance && Number(balance.amountDue) > 0 && (
                      <span className="bg-[#fff0eb] text-danger-amount flex-none rounded-[999px] py-[5px] px-[7px] text-[15px] font-[650] whitespace-nowrap">
                        {money(balance.amountDue)} due
                      </span>
                    )}
                    {balance &&
                      Number(balance.amountDue) <= 0 &&
                      Number(balance.rentCredit) > 0 && (
                        <span className="bg-[#eaf4ec] text-[#376945] flex-none rounded-[999px] py-[5px] px-[7px] text-[15px] font-[650] whitespace-nowrap">
                          {t('empty.credit')}
                        </span>
                      )}
                  </button>
                )
              })
            )}
            {filtered.length > 30 && (
              <p className="m-0 p-[15px] text-text-quiet text-[17px] text-center">
                {t('empty.moreMatches')}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
