import { useEffect, useState } from 'react'
import { BedDouble, Clock, ReceiptText, ShieldCheck, TrendingUp, Wallet } from 'lucide-react'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const money = (value) => '₹' + Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

/** 2026-12 → Dec */
const monthLabel = (iso) =>
  new Date(`${iso}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' })

const pct = (part, whole) => (whole > 0 ? Math.round((Number(part) / Number(whole)) * 100) : 0)

const CARD =
  'rounded-[15px] border border-line-soft bg-[rgba(255,_255,_255,0.94)] shadow-[0_8px_26px_rgba(29,_55,_39,0.055)]'

function Kpi({ icon: Icon, label, value, note, tone = 'green', children }) {
  const tones = {
    green: 'text-[#3d7a52] bg-[#edf4eb]',
    blue: 'text-[#5b7f95] bg-[#eff4f7]',
    gold: 'text-[#a2823f] bg-[#f7f4e9]',
    rose: 'text-[#b06252] bg-[#f8efec]',
  }
  return (
    <div className={`${CARD} p-4 max-mobile:p-3.5`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[14px] font-[600] text-text-muted m-0">{label}</p>
        <span className={`h-8 w-8 flex-none grid place-items-center rounded-[10px] ${tones[tone]}`}>
          <Icon size={17} strokeWidth={2.1} />
        </span>
      </div>
      <p className="text-[length:clamp(22px,_2.4vw,_28px)] font-[650] text-deep-green mt-1.5 mb-0 tabular-nums leading-[1.15]">
        {value}
      </p>
      {note && <p className="text-[13.5px] text-text-muted mt-1 mb-0">{note}</p>}
      {children}
    </div>
  )
}

export default function ReportsPage() {
  const { t } = useLanguage()
  const { selectedHostel } = useHostels()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!selectedHostel?.id) return
    let active = true
    setData(null)
    setError('')
    api
      .get('/reports/overview', { hostelId: selectedHostel.id })
      .then((rows) => active && setData(rows))
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [selectedHostel?.id])

  if (error) return <p className="p-6 text-[17px] text-[#a34430]">{error}</p>
  if (!data) return <p className="p-6 text-[17px] text-text-muted">{t('common.loading')}</p>

  const monthly = data.monthly || []
  const peak = Math.max(1, ...monthly.map((m) => Math.max(Number(m.billed), Number(m.collected))))
  const occupancy = data.occupancy || { occupied: 0, total: 0 }
  const aging = data.aging || []
  const agingTotal = aging.reduce((sum, row) => sum + Number(row.amount), 0)
  const sixCollected = monthly.reduce((sum, m) => sum + Number(m.collected), 0)
  const sixBilled = monthly.reduce((sum, m) => sum + Number(m.billed), 0)
  const thisMonthRate = pct(data.collectedThisMonth, data.billedThisMonth)
  const sixRate = pct(sixCollected, sixBilled)
  // a month's takings can exceed that month's bill - a resident clears an old
  // due, or pays the next month ahead - so never claim "123% of what was billed"
  const collectedAheadOfBill =
    Number(data.billedThisMonth) > 0
      ? Number(data.collectedThisMonth) > Number(data.billedThisMonth)
      : Number(data.collectedThisMonth) > 0
  const thisMonthKey = monthly.length ? monthly[monthly.length - 1].month : ''
  const bedsPct = pct(occupancy.occupied, occupancy.total)

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5">
      <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2">
        {t('reports.eyebrow')}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[length:clamp(30px,_3vw,_38px)] tracking-[-1.1px] font-medium leading-[1.2] m-0 text-deep-green">
            {t('reports.title')}
          </h1>
          <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 leading-[1.55] max-w-162.5">
            {t('reports.subtitle')}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line-soft bg-surface px-3.5 py-1.5 text-[14px] font-[650] text-[#4d6b55] whitespace-nowrap">
          <Clock size={14} strokeWidth={2.2} />
          {t('reports.thisMonth')}
        </span>
      </div>

      <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,_minmax(200px,_1fr))] mt-6 mb-5 max-mobile:gap-2.5">
        <Kpi
          icon={ReceiptText}
          label={t('reports.collected')}
          value={money(data.collectedThisMonth)}
          note={t('reports.thisMonth')}
          tone="green"
        >
          <div className="mt-2.5 h-[6px] rounded-full bg-[#e9f0e8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3d8a57]"
              style={{ width: `${Math.min(100, thisMonthRate)}%` }}
            />
          </div>
          <p className="text-[13px] text-text-muted mt-1 mb-0">
            {collectedAheadOfBill
              ? t('reports.includesEarlierDues')
              : `${thisMonthRate}% ${t('reports.ofBilled')}`}
          </p>
        </Kpi>
        <Kpi
          icon={TrendingUp}
          label={t('reports.billed')}
          value={money(data.billedThisMonth)}
          note={t('reports.thisMonth')}
          tone="blue"
        />
        <Kpi
          icon={Wallet}
          label={t('reports.outstanding')}
          value={money(data.outstanding)}
          note={t('reports.allTime')}
          tone={Number(data.outstanding) > 0 ? 'rose' : 'green'}
        />
        <Kpi
          icon={BedDouble}
          label={t('reports.occupancy')}
          value={`${occupancy.occupied} / ${occupancy.total}`}
          note={t('reports.bedsFilled')}
          tone="blue"
        >
          <div className="mt-2.5 h-[6px] rounded-full bg-[#e9eef2] overflow-hidden">
            <div className="h-full rounded-full bg-[#5b8aa6]" style={{ width: `${Math.min(100, bedsPct)}%` }} />
          </div>
          <p className="text-[13px] text-text-muted mt-1 mb-0">{bedsPct}% {t('reports.full')}</p>
        </Kpi>
        <Kpi
          icon={ShieldCheck}
          label={t('reports.depositsHeld')}
          value={money(data.depositsHeld)}
          note={t('reports.depositsHeldNote')}
          tone="gold"
        />
      </div>

      <div className="grid gap-4 grid-cols-[minmax(0,_1.55fr)_minmax(270px,_1fr)] max-tablet:grid-cols-[1fr] max-mobile:gap-3">
        <section className={`${CARD} p-5 max-mobile:p-4`}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">
                {t('reports.sixMonths')}
              </h2>
              <p className="text-[15px] text-text-muted mt-1 mb-0">{t('reports.sixMonthsHint')}</p>
            </div>
            <div className="flex gap-4 text-[14px] text-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-[#cfe3d3]" /> {t('reports.billed')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-[#2f7a4a]" /> {t('reports.collected')}
              </span>
            </div>
          </div>

          <div className="relative mt-5 h-[190px] max-mobile:h-[160px]">
            {[0, 25, 50, 75, 100].map((line) => (
              <div
                key={line}
                className="absolute left-0 right-0 border-t border-[#eef2ee]"
                style={{ bottom: `${line}%` }}
              />
            ))}
            <div className="relative flex items-end gap-2 h-full">
              {monthly.map((m) => (
                <div
                  key={m.month}
                  className="group flex-1 flex flex-col items-center justify-end gap-1.5 h-full min-w-0"
                >
                  <div className="flex items-end justify-center gap-[3px] h-full w-full">
                    <div
                      title={`${t('reports.billed')} ${money(m.billed)}`}
                      className="w-[30%] max-w-[20px] rounded-t-[5px] bg-[#cfe3d3] [transition:height_0.35s_ease] group-hover:bg-[#bcd9c2]"
                      style={{ height: `${(Number(m.billed) / peak) * 100}%` }}
                    />
                    <div
                      title={`${t('reports.collected')} ${money(m.collected)}`}
                      className="w-[30%] max-w-[20px] rounded-t-[5px] bg-[linear-gradient(180deg,_#3d8a57,_#2f7a4a)] [transition:height_0.35s_ease] group-hover:bg-[linear-gradient(180deg,_#348050,_#286c42)]"
                      style={{ height: `${(Number(m.collected) / peak) * 100}%` }}
                    />
                  </div>
                  <span
                    className={`text-[13px] ${
                      m.month === thisMonthKey ? 'font-[750] text-[#2b4033]' : 'text-text-muted'
                    }`}
                  >
                    {monthLabel(m.month)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-[#eef2ee] max-mobile:grid-cols-1 max-mobile:gap-2">
            <div>
              <p className="text-[13px] text-text-muted m-0">{t('reports.collected')}</p>
              <p className="text-[18px] font-[650] text-deep-green mt-0.5 mb-0 tabular-nums">
                {money(sixCollected)}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-text-muted m-0">{t('reports.billed')}</p>
              <p className="text-[18px] font-[650] text-deep-green mt-0.5 mb-0 tabular-nums">
                {money(sixBilled)}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-text-muted m-0">{t('reports.collectionRate')}</p>
              <p className="text-[18px] font-[650] text-deep-green mt-0.5 mb-0 tabular-nums">
                {Math.min(100, sixRate)}%
              </p>
              {sixRate > 100 && (
                <p className="text-[12px] text-text-muted mt-0.5 mb-0">
                  {t('reports.includesEarlierDues')}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className={`${CARD} p-5 max-mobile:p-4`}>
          <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">{t('reports.aging')}</h2>
          <p className="text-[15px] text-text-muted mt-1 mb-0">{t('reports.agingHint')}</p>
          <p className="text-[length:clamp(22px,_2.2vw,_26px)] font-[650] text-deep-green mt-2 mb-4 tabular-nums">
            {money(agingTotal)}
          </p>

          <div className="grid gap-3">
            {aging.map((row) => {
              const share = pct(row.amount, agingTotal)
              const overdue = row.label === 'Over 60 days'
              return (
                <div key={row.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[15px] font-[650] text-[#2b4033]">
                      {t('reports.bucket.' + row.label.replace(/\W+/g, '').toLowerCase())}
                    </span>
                    <span className="text-[16px] font-[650] text-[#2b4033] tabular-nums">
                      {money(row.amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-[7px] rounded-full bg-[#eef2ee] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${overdue ? 'bg-[#c07a63]' : 'bg-[#6ba27c]'}`}
                      style={{ width: `${Math.max(share, Number(row.amount) > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                  <p className="text-[13px] text-text-muted mt-1 mb-0">
                    {row.count} {t('reports.records')} · {share}%
                  </p>
                </div>
              )
            })}
            {aging.length === 0 && (
              <p className="text-[15px] text-text-muted m-0">{t('reports.nothingOwed')}</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
