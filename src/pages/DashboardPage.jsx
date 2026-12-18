import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../components/Icon.jsx'
import { useHostels } from '../context/HostelContext.jsx'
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
    <div className="section-heading">
      <h2>{title}</h2>
      <Link className="text-action" to={to}>
        {action}
        <Icon name="arrow" size={14} />
      </Link>
    </div>
  )
}

export default function DashboardPage() {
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
        setPayments(recentPayments.slice(0, 4))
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
      label: 'Current residents',
      value: summary?.totalResidents ?? '—',
      detail: 'Currently checked in',
      icon: 'people',
      accent: 'green',
    },
    {
      label: 'Bed occupancy',
      value: summary ? `${summary.occupancyPercent}%` : '—',
      detail: `${summary?.occupiedBeds ?? 0} of ${summary?.totalBeds ?? 0} beds occupied`,
      icon: 'bed',
      accent: 'blue',
    },
    {
      label: 'Rent collected',
      value: summary ? money(summary.rentCollectedThisMonth) : '—',
      detail: 'Received this month',
      icon: 'receipt',
      accent: 'gold',
    },
    {
      label: 'Rent dues',
      value: summary ? money(summary.rentDues) : '—',
      detail: 'Due or overdue',
      icon: 'safe',
      accent: 'rose',
    },
  ]

  return (
    <div className="page-content">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">HOSTEL OVERVIEW</p>
          <h1>Good day, {summary ? 'here is your overview' : 'welcome'}</h1>
          <p className="page-subtitle">
            Live occupancy and rent activity for {selectedHostel.name}.
          </p>
        </div>
        <Link className="button-primary button-link" to="/residents">
          <Icon name="plus" size={17} /> Add resident
        </Link>
      </div>
      {error && (
        <div className="page-error" role="alert">
          {error}
          <button onClick={() => location.reload()}>Retry</button>
        </div>
      )}
      <div className="summary-grid">
        {stats.map((item) => (
          <article className="summary-card" key={item.label}>
            <div className="summary-top">
              <span>{item.label}</span>
              <span className={`stat-icon ${item.accent}`}>
                <Icon name={item.icon} size={18} />
              </span>
            </div>
            <div className="summary-value">{loading ? '…' : item.value}</div>
            <div className="summary-detail">{item.detail}</div>
          </article>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel payments-panel">
          <SectionHeading title="Recent payments" to="/rent" action="View rent records" />
          {loading ? (
            <div className="panel-loading">Loading payments…</div>
          ) : payments.length === 0 ? (
            <div className="panel-empty">Payments you record will appear here.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>RESIDENT</th>
                    <th>METHOD</th>
                    <th>AMOUNT</th>
                    <th>DATE</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <div className="person-cell">
                          <span className="person-avatar mint">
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
                        <span className="method-tag">{payment.method}</span>
                      </td>
                      <td className="amount-cell">{money(payment.amount)}</td>
                      <td className="muted-cell">{formatDate(payment.paymentDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="panel occupancy-panel">
          <SectionHeading title="Bed occupancy" to="/rooms" action="Rooms & beds" />
          <div className="occupancy-body">
            <div
              className="occupancy-chart"
              style={{
                background: `conic-gradient(#537d59 0 ${summary?.occupancyPercent || 0}%, #eaf0e8 ${summary?.occupancyPercent || 0}% 100%)`,
              }}
            >
              <div className="chart-inner">
                <strong>{loading ? '—' : `${summary?.occupancyPercent || 0}%`}</strong>
                <span>occupied</span>
              </div>
            </div>
            <div className="occupancy-legend">
              <div>
                <i className="legend-dot occupied-dot" />
                <span>Occupied</span>
                <strong>{summary?.occupiedBeds ?? '—'}</strong>
              </div>
              <div>
                <i className="legend-dot available-dot" />
                <span>Available</span>
                <strong>{summary?.availableBeds ?? '—'}</strong>
              </div>
              <div>
                <i className="legend-dot maintenance-dot" />
                <span>Total beds</span>
                <strong>{summary?.totalBeds ?? '—'}</strong>
              </div>
            </div>
          </div>
          <div className="occupancy-foot">
            <span>Bed availability by hostel</span>
            <Link to="/rooms">Manage beds</Link>
          </div>
        </section>
        <section className="panel activity-panel">
          <SectionHeading title="Getting started" to="/residents" action="Residents" />
          <div className="getting-started-list">
            <Link to="/rooms">
              <span>01</span>
              <div>
                <strong>Set up rooms and beds</strong>
                <small>Track each bed in your hostel</small>
              </div>
              <Icon name="arrow" size={15} />
            </Link>
            <Link to="/residents">
              <span>02</span>
              <div>
                <strong>Check in a resident</strong>
                <small>Set rent terms and assign a bed</small>
              </div>
              <Icon name="arrow" size={15} />
            </Link>
            <Link to="/rent">
              <span>03</span>
              <div>
                <strong>Record rent payments</strong>
                <small>Payments update each resident’s balance</small>
              </div>
              <Icon name="arrow" size={15} />
            </Link>
          </div>
        </section>
        <section className="dues-card">
          <div className="dues-copy">
            <div className="dues-label">
              <span className="due-indicator" /> RENT DUES
            </div>
            <h2>
              {loading
                ? 'Loading rent dues…'
                : `${money(summary?.rentDues)} due or overdue`}
            </h2>
            <p>
              Rent dues are total rent records minus payments. Any excess is shown as
              resident rent credit.
            </p>
            <Link className="dues-button" to="/rent">
              Review rent dues <Icon name="arrow" size={15} />
            </Link>
          </div>
          <div className="dues-art" aria-hidden="true">
            <span className="art-circle circle-one" />
            <span className="art-circle circle-two" />
            <span className="art-card">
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
