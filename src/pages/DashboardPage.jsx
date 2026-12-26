import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../components/Icon.jsx'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { api } from '../services/apiClient.js'
import { formatDate } from '../utils/formatters.js'

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

function SectionHeading({ title, to, action }) {
  return (
    <div className="section-heading flex items-center justify-between mb-3.5 [&_h2]:font-serif [&_h2]:font-medium [&_h2]:text-[23px] [&_h2]:tracking-[-0.2px] [&_h2]:m-0 [&_h2]:text-[#203c2c]">
      <h2>{title}</h2>
      <Link
        className="flex items-center gap-1.5 text-[#547458] bg-transparent border-0 py-[3px] px-0 text-[14px] font-semibold [.section-heading_&]:text-[#39744d]"
        to={to}
      >
        {action}
        <Icon name="arrow" size={14} />
      </Link>
    </div>
  )
}

export default function DashboardPage() {
  const { t } = useLanguage()
  const { selectedHostel } = useHostels()
  const [summary, setSummary] = useState(null)
  const [payments, setPayments] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      api.get('/dashboard', { hostelId: selectedHostel.id }),
      api.get('/payments', { hostelId: selectedHostel.id }),
    ])
      .then(([dashboard, recentPayments]) => {
        if (!active) return
        setSummary(dashboard)
        setPayments((recentPayments?.content || []).slice(0, 4))
        setError('')
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedHostel])

  const stats = [
    {
      label: t('dash.currentResidents'),
      value: summary?.totalResidents ?? '—',
      detail: t('dash.checkedIn'),
      icon: 'people',
      accent: 'green',
    },
    {
      label: t('dash.bedOccupancy'),
      value: summary ? `${summary.occupancyPercent}%` : '—',
      detail: t('dash.bedsOccupied', { occupied: summary?.occupiedBeds ?? 0, total: summary?.totalBeds ?? 0 }),
      icon: 'bed',
      accent: 'blue',
    },
    {
      label: t('dash.rentCollected'),
      value: summary ? money(summary.rentCollectedThisMonth) : '—',
      detail: t('dash.receivedThisMonth'),
      icon: 'receipt',
      accent: 'gold',
    },
    {
      label: t('dash.rentDues'),
      value: summary ? money(summary.rentDues) : '—',
      detail: t('dash.dueOrOverdue'),
      icon: 'safe',
      accent: 'rose',
    },
  ]

  return (
    <div className="page-content w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-tablet:pl-[25px] max-tablet:pr-[25px] max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5 wide:pl-14 wide:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-deep-green [.feature-page_&]:mb-[23px] max-mobile:items-start max-mobile:gap-3 max-mobile:[&_h1]:text-[34px] max-narrow:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[31px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 compact:[.mobile-first-page_&]:flex compact:[.mobile-first-page_&]:items-end compact:[.mobile-first-page_&]:justify-between compact:[.mobile-first-page_&]:gap-5 gap-4.5 max-mobile:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
            {t('dash.eyebrow')}
          </p>
          <h1>{t('dash.greeting')}</h1>
          <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[18px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            {t('dash.subtitle', { name: selectedHostel.name })}
          </p>
        </div>
        <div className="flex items-center gap-2 max-mobile:flex-col max-mobile:items-stretch">
          <Link
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-line bg-surface text-moss [text-decoration:none] hover:bg-surface-tint"
            to="/reports"
          >
            <Icon name="chart" size={17} /> {t('nav.reports')}
          </Link>
          <Link
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [text-decoration:none] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
            to="/residents"
          >
            <Icon name="plus" size={17} /> {t('dash.addResident')}
          </Link>
        </div>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-danger-line-alt [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => location.reload()}>{t('common.retry')}</button>
        </div>
      )}
      <div className="grid grid-cols-[repeat(4,_minmax(0,_1fr))] gap-3.5 mb-4.5 max-tablet:grid-cols-[repeat(2,_minmax(0,_1fr))] max-mobile:gap-[9px]">
        {stats.map((item) => (
          <article
            className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] py-[19px] px-5 min-h-32.5 max-mobile:p-3 max-mobile:min-h-26 max-narrow:p-2.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] [transition:transform_0.18s_ease,_box-shadow_0.18s_ease] hover:-translate-y-[2px] hover:shadow-[0_13px_30px_rgba(29,_55,_39,_0.09)] max-mobile:rounded-[13px]"
            key={item.label}
          >
            <div className="flex items-center justify-between text-[#68786d] text-[16px] max-narrow:text-[14px] font-semibold">
              <span>{item.label}</span>
              <span
                className={`h-8.5 w-8.5 rounded-[11px] grid place-items-center [&.green]:text-[#59825d] [&.green]:bg-[#edf4eb] [&.blue]:text-[#65869a] [&.blue]:bg-[#eff4f7] [&.gold]:text-[#a88949] [&.gold]:bg-[#f7f4e9] [&.rose]:text-[#b67668] [&.rose]:bg-[#f8efec] max-narrow:w-[25px] max-narrow:h-[25px] ${item.accent}`}
              >
                <Icon name={item.icon} size={18} />
              </span>
            </div>
            <div className="font-serif text-[33px] leading-[1.2] text-[#173b29] mt-[9px] tracking-[-0.6px] max-mobile:text-[25px] max-narrow:text-[23px]">
              {loading ? '…' : item.value}
            </div>
            <div className="text-[15px] text-[#869188] mt-[5px] max-narrow:text-[14px]">
              {item.detail}
            </div>
          </article>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,_1.55fr)_minmax(260px,_0.95fr)] gap-4 max-tablet:grid-cols-[minmax(0,_1.3fr)_minmax(240px,_0.9fr)] max-mobile:grid-cols-[1fr] max-mobile:gap-[11px]">
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 pt-[17px] px-[17px] pb-0 max-mobile:pt-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] pt-4.5 overflow-hidden max-mobile:rounded-[13px]">
          <SectionHeading title={t('dash.bedOccupancy')} to="/rooms" action={t('nav.rooms')} />
          <div className="flex items-center justify-center gap-[21px] pt-3 px-0 pb-4.5 max-tablet:gap-3 max-mobile:justify-start max-mobile:pl-[15%] max-mobile:gap-7 max-narrow:pl-[7%] max-narrow:gap-[19px]">
            <div
              className="w-[121px] h-[121px] rounded-[50%] grid place-items-center [background:conic-gradient(#537d59_0_78%,_#eaf0e8_78%_100%)] relative flex-none [&:before]:content-[''] [&:before]:absolute [&:before]:[inset:10px] [&:before]:[background:white] [&:before]:rounded-[50%] max-tablet:w-[105px] max-tablet:h-[105px] shadow-[0_7px_18px_rgba(35,_100,_66,_0.12)]"
              style={{
                background: `conic-gradient(#537d59 0 ${summary?.occupancyPercent || 0}%, #eaf0e8 ${summary?.occupancyPercent || 0}% 100%)`,
              }}
            >
              <div className="z-1 text-center [&_strong]:block [&_span]:block [&_strong]:font-serif [&_strong]:text-[28px] [&_strong]:font-medium [&_strong]:text-[#304334] [&_span]:text-[14px] [&_span]:text-[#8f9890] [&_span]:mt-0.5">
                <strong>{loading ? '—' : `${summary?.occupancyPercent || 0}%`}</strong>
                <span>{t('dash.occupied').toLowerCase()}</span>
              </div>
            </div>
            <div className="grid gap-3 min-w-[103px] [&>div]:grid [&>div]:grid-cols-[7px_1fr_auto] [&>div]:items-center [&>div]:gap-1.5 [&>div]:text-[14px] [&>div]:text-[#8b948b] [&_strong]:text-[#505b51] [&_strong]:text-[14px] [&_strong]:font-semibold">
              <div>
                <i className="w-1.5 h-1.5 rounded-[50%] bg-[#537d59] [.room-summary_&:not(:first-child)]:ml-2" />
                <span>{t('dash.occupied')}</span>
                <strong>{summary?.occupiedBeds ?? '—'}</strong>
              </div>
              <div>
                <i className="w-1.5 h-1.5 rounded-[50%] bg-[#c6d9c2] [.room-summary_&:not(:first-child)]:ml-2" />
                <span>{t('dash.available')}</span>
                <strong>{summary?.availableBeds ?? '—'}</strong>
              </div>
              <div>
                <i className="w-1.5 h-1.5 rounded-[50%] bg-[#e7c890] [.room-summary_&:not(:first-child)]:ml-2" />
                <span>{t('dash.totalBeds')}</span>
                <strong>{summary?.totalBeds ?? '—'}</strong>
              </div>
            </div>
          </div>
          <div className="border-t border-t-[#eff1ee] my-0 mx-[-17px] py-[11px] px-[17px] flex justify-between text-[#8a938b] text-[14px] [&_a]:text-[#56765a] [&_a]:[text-decoration:none] [&_a]:text-[14px]">
            <span>{t('dash.bedAvailability')}</span>
            <Link to="/rooms">{t('dash.manageBeds')}</Link>
          </div>
        </section>
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 pt-[17px] px-[17px] pb-0 [grid-column:1/2] pb-[1px] max-mobile:[grid-column:auto] shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] pt-4.5 overflow-hidden max-mobile:rounded-[13px]">
          <SectionHeading title={t('dash.gettingStarted')} to="/residents" action={t('nav.residents')} />
          <div className="grid [&_a]:flex [&_a]:items-center [&_a]:gap-2.5 [&_a]:py-3 [&_a]:px-0 [&_a]:border-t [&_a]:border-t-[#eff1ee] [&_a]:text-[#5f6e61] [&_a]:[text-decoration:none] [&_a>span]:text-[#94a092] [&_a>span]:text-[14px] [&_a>div]:flex-1 [&_strong]:block [&_small]:block [&_strong]:text-[14px] [&_strong]:text-[#465448] [&_small]:text-[14px] [&_small]:text-[#929b93] [&_small]:mt-[3px] [&_svg]:text-[#728174]">
            <Link to="/rooms">
              <span>01</span>
              <div>
                <strong>{t('dash.step1Title')}</strong>
                <small>{t('dash.step1Desc')}</small>
              </div>
              <Icon name="arrow" size={15} />
            </Link>
            <Link to="/residents">
              <span>02</span>
              <div>
                <strong>{t('dash.step2Title')}</strong>
                <small>{t('dash.step2Desc')}</small>
              </div>
              <Icon name="arrow" size={15} />
            </Link>
            <Link to="/rent">
              <span>03</span>
              <div>
                <strong>{t('dash.step3Title')}</strong>
                <small>{t('dash.step3Desc')}</small>
              </div>
              <Icon name="arrow" size={15} />
            </Link>
          </div>
        </section>
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 pt-[17px] px-[17px] pb-0 max-mobile:pt-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] pt-4.5 overflow-hidden max-mobile:rounded-[13px]">
          <SectionHeading title={t('dash.recentPayments')} to="/rent" action={t('dash.viewRentRecords')} />
          {loading ? (
            <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
              {t('empty.loadingPayments')}
            </div>
          ) : payments.length === 0 ? (
            <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
              {t('empty.paymentsAppear')}
            </div>
          ) : (
            <div className="overflow-auto m-0 pt-0 px-[9px] pb-2.5">
              <table className="[border-collapse:collapse] w-full text-left [white-space:normal] [&_th]:h-7.5 [&_th]:bg-[#f7faf7] [&_th]:text-[#819087] [&_th]:text-[14px] [&_th]:font-[750] [&_th]:tracking-[1px] [&_th]:py-[13px] [&_th]:px-3.5 [&_th:first-child]:pl-[17px] [&_td:first-child]:pl-[17px] [&_th:last-child]:pr-[13px] [&_td:last-child]:pr-[13px] [&_td]:h-[59px] [&_td]:border-t [&_td]:border-t-[#f0f2ef] [&_td]:py-[15px] [&_td]:px-3.5 [&_td]:text-[16px] [&_td]:border-line-faint [&_td]:text-[#435147] [&_td]:[vertical-align:middle] [&_tbody_tr]:[transition:background_0.14s_ease] [&_tbody_tr:hover]:bg-[#f8fbf8] [&_td_strong]:text-[#243d2c] max-mobile:whitespace-nowrap">
                <thead>
                  <tr>
                    <th>{t('table.resident')}</th>
                    <th>{t('table.method')}</th>
                    <th>{t('table.amount')}</th>
                    <th>{t('table.date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <div className="flex items-center gap-2 [&_strong]:block [&_small]:block [&_strong]:text-[14px] [&_strong]:font-[650] [&_strong]:text-[#3b463e] [&_small]:text-[14px] [&_small]:text-[#969e96] [&_small]:mt-1">
                          <span className="mint w-[29px] h-[29px] rounded-[50%] grid place-items-center text-[14px] font-bold text-[#536054] flex-none [&.lavender]:bg-[#eeebf5] [&.lavender]:text-[#716486] [&.peach]:bg-[#f7ece5] [&.peach]:text-[#9d7058] [&.mint]:bg-[#e9f2e9] [&.mint]:text-[#56755a]">
                            {payment.residentName
                              ?.split(' ')
                              .map((x) => x[0])
                              .slice(0, 2)
                              .join('')}
                          </span>
                          <span>
                            <strong>{payment.residentName}</strong>
                            <small>{payment.referenceNumber || 'Rent payment'}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="border border-[#e9ede8] rounded-[4px] text-[#737c74] py-1 px-1.5 text-[14px]">
                          {payment.method}
                        </span>
                      </td>
                      <td className="font-[650] text-[#39453b]">
                        {money(payment.amount)}
                      </td>
                      <td className="text-[#929a93] text-[14px]!">
                        {formatDate(payment.paymentDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="bg-[linear-gradient(120deg,_#1a4b32,_#2c7049)] rounded-[16px] min-h-48 py-5.5 px-[23px] flex justify-between relative overflow-hidden text-on-accent [&_h2]:font-serif [&_h2]:font-medium [&_h2]:text-[23px] [&_h2]:tracking-[-0.2px] [&_h2]:mt-3 [&_h2]:mx-0 [&_h2]:mb-1.5 [&_p]:text-[14px] [&_p]:text-[#ccdbcd] [&_p]:m-0 [&_p]:max-w-52.5 [&_p]:leading-[1.5] max-mobile:min-h-43.5 max-narrow:py-[19px] max-narrow:px-[17px] shadow-[0_14px_30px_rgba(27,_91,_53,_0.17)]">
          <div className="z-1">
            <div className="flex items-center gap-[7px] text-[14px] tracking-[1px] text-[#c8d7c8] font-bold">
              <span className="w-1.5 h-1.5 bg-[#e0b56f] rounded-[50%]" /> {t('dash.rentDues').toUpperCase()}
            </div>
            <h2>
              {loading
                ? 'Loading rent dues…'
                : t('rent.amountDue', { amount: money(summary?.rentDues) })}
            </h2>
            <p>
              {t('dash.duesNote')}
            </p>
            <Link
              className="mt-4 bg-[#f3fbf3] text-[#225738] border-0 rounded-[9px] h-7.5 py-0 px-2.5 flex gap-[7px] items-center text-[14px] font-[650]"
              to="/rent"
            >
              {t('dash.reviewRentDues')} <Icon name="arrow" size={15} />
            </Link>
          </div>
          <div
            className="dues-art w-23.5 absolute [right:3px] [top:0] [bottom:0] opacity-[0.9] max-narrow:[right:-15px] max-narrow:opacity-[0.55]"
            aria-hidden="true"
          >
            <span className="absolute border border-[#83a18a] rounded-[50%] h-30 w-30 [right:-40px] [top:22px] [.dues-art_&]:bg-[rgba(199,_232,_200,_0.13)]" />
            <span className="absolute border border-[#83a18a] rounded-[50%] h-[87px] w-[87px] [right:-23px] [top:39px] [.dues-art_&]:bg-[rgba(199,_232,_200,_0.13)]" />
            <span className="absolute [right:29px] [top:63px] w-[45px] h-[61px] bg-[#d8e3d5] rounded-[4px] [transform:rotate(11deg)] py-3 px-2 grid [align-content:start] gap-1.5 [&_i]:block [&_i]:h-0.5 [&_i]:bg-[#8eab92] [&_i]:rounded-[2px] [&_i:first-child]:w-5 [&_i:first-child]:h-[3px] [&_i:first-child]:bg-[#5b8061] [&_i:first-child]:mb-[1px]">
              <i />
              <i />
              <i />
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
