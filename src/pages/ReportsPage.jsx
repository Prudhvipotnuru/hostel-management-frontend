import { useEffect, useState } from 'react'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const money = (value) => '₹' + Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

/** 2026-12 → Dec */
const monthLabel = (iso) =>
  new Date(`${iso}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' })

function Tile({ label, value, note }) {
  return (
    <div className="rounded-[14px] border border-line-soft bg-surface p-4 shadow-[0_4px_16px_rgba(29,_55,_39,_0.05)]">
      <p className="text-[14px] text-text-muted m-0">{label}</p>
      <p className="text-[26px] font-[650] text-deep-green mt-1 mb-0">{value}</p>
      {note && <p className="text-[14px] text-text-muted mt-1 mb-0">{note}</p>}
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

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5">
      <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2">
        {t('reports.eyebrow')}
      </p>
      <h1 className="font-serif text-[length:clamp(30px,_3vw,_38px)] tracking-[-1.1px] font-medium leading-[1.2] m-0 text-deep-green">
        {t('reports.title')}
      </h1>
      <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-6 leading-[1.55] max-w-162.5">
        {t('reports.subtitle')}
      </p>

      <div className="grid gap-3 grid-cols-[repeat(auto-fit,_minmax(190px,_1fr))] mb-6">
        <Tile label={t('reports.collected')} value={money(data.collectedThisMonth)} note={t('reports.thisMonth')} />
        <Tile label={t('reports.billed')} value={money(data.billedThisMonth)} note={t('reports.thisMonth')} />
        <Tile label={t('reports.outstanding')} value={money(data.outstanding)} note={t('reports.allTime')} />
        <Tile
          label={t('reports.occupancy')}
          value={`${occupancy.occupied} / ${occupancy.total}`}
          note={t('reports.bedsFilled')}
        />
        <Tile label={t('reports.depositsHeld')} value={money(data.depositsHeld)} note={t('reports.depositsHeldNote')} />
      </div>

      <section className="rounded-[15px] border border-line-soft bg-surface p-5 mb-5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)]">
        <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0 mb-1">{t('reports.sixMonths')}</h2>
        <p className="text-[15px] text-text-muted mt-0 mb-4">{t('reports.sixMonthsHint')}</p>
        <div className="flex items-end gap-3 h-[180px]">
          {monthly.map((m) => (
            <div key={m.month} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
              <div className="flex items-end gap-1 h-full w-full justify-center">
                <div
                  title={`${t('reports.billed')} ${money(m.billed)}`}
                  className="w-1/3 max-w-[22px] rounded-t-[4px] bg-[#cfe3d3]"
                  style={{ height: `${(Number(m.billed) / peak) * 100}%` }}
                />
                <div
                  title={`${t('reports.collected')} ${money(m.collected)}`}
                  className="w-1/3 max-w-[22px] rounded-t-[4px] bg-[#2f7a4a]"
                  style={{ height: `${(Number(m.collected) / peak) * 100}%` }}
                />
              </div>
              <span className="text-[13px] text-text-muted">{monthLabel(m.month)}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-3 text-[14px] text-text-muted">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[3px] bg-[#cfe3d3]" /> {t('reports.billed')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[3px] bg-[#2f7a4a]" /> {t('reports.collected')}
          </span>
        </div>
      </section>

      <section className="rounded-[15px] border border-line-soft bg-surface p-5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)]">
        <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0 mb-1">{t('reports.aging')}</h2>
        <p className="text-[15px] text-text-muted mt-0 mb-4">
          {t('reports.agingHint')} {money(agingTotal)}
        </p>
        <div className="grid gap-2">
          {aging.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 rounded-[10px] border border-line-soft px-3.5 py-2.5"
            >
              <span className="text-[16px] text-[#2b4033] font-[650]">{t('reports.bucket.' + row.label.replace(/\W+/g, '').toLowerCase())}</span>
              <span className="text-[16px] text-text-muted">
                {row.count} {t('reports.records')}
              </span>
              <span className="text-[16px] font-[650] tabular-nums">{money(row.amount)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
