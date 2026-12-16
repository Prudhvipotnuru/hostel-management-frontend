import { Icon } from '../layouts/AppLayout.jsx'

const stats = [
  { label: 'Residents', value: '86', detail: '4 checked in this month', icon: 'people', accent: 'green' },
  { label: 'Bed occupancy', value: '78%', detail: '86 of 110 beds occupied', icon: 'bed', accent: 'blue' },
  { label: 'Rent collected', value: '₹ 3,42,500', detail: 'For December 2026', icon: 'receipt', accent: 'gold' },
  { label: 'Rent dues', value: '₹ 28,000', detail: 'Across 7 residents', icon: 'safe', accent: 'rose' },
]

const payments = [
  { initials: 'SP', name: 'Sanjay Patil', room: 'Room 204 · Bed B', method: 'UPI', amount: '₹ 8,000', time: '10:42 AM', color: 'lavender' },
  { initials: 'NK', name: 'Neha Kulkarni', room: 'Room 108 · Bed A', method: 'Cash', amount: '₹ 6,500', time: '9:18 AM', color: 'peach' },
  { initials: 'RM', name: 'Rahul Menon', room: 'Room 301 · Bed C', method: 'Bank transfer', amount: '₹ 8,000', time: 'Yesterday', color: 'mint' },
]

const activity = [
  { initials: 'AD', name: 'Aditi Deshmukh', action: 'checked in', note: 'Room 106 · Bed B', time: 'Today, 10:30 AM', type: 'in' },
  { initials: 'VK', name: 'Vikram Kumar', action: 'checked out', note: 'Room 203 · Bed A', time: 'Today, 9:15 AM', type: 'out' },
  { initials: 'SP', name: 'Sanjay Patil', action: 'payment received', note: '₹ 8,000 via UPI', time: 'Today, 10:42 AM', type: 'paid' },
]

function SectionHeading({ title, action }) {
  return <div className="section-heading"><h2>{title}</h2><button className="text-action">{action}<Icon name="arrow" size={14} /></button></div>
}

export default function DashboardPage() {
  return (
    <div className="page-content">
      <div className="page-heading-row">
        <div><p className="eyebrow">TUESDAY, 15 DECEMBER 2026</p><h1>Good morning, Arjun <span className="wave">✳</span></h1><p className="page-subtitle">Here’s what’s happening at Greenview today.</p></div>
        <button className="button-primary"><Icon name="plus" size={17} /> Add resident</button>
      </div>

      <div className="summary-grid">
        {stats.map((item) => <article className="summary-card" key={item.label}>
          <div className="summary-top"><span>{item.label}</span><span className={`stat-icon ${item.accent}`}><Icon name={item.icon} size={18} /></span></div>
          <div className="summary-value">{item.value}</div><div className="summary-detail">{item.detail}</div>
        </article>)}
      </div>

      <div className="dashboard-grid">
        <section className="panel payments-panel">
          <SectionHeading title="Recent payments" action="View rent dues" />
          <div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>METHOD</th><th>AMOUNT</th><th>RECEIVED</th><th /></tr></thead>
            <tbody>{payments.map((payment) => <tr key={payment.name}><td><div className="person-cell"><span className={`person-avatar ${payment.color}`}>{payment.initials}</span><span><strong>{payment.name}</strong><small>{payment.room}</small></span></div></td><td><span className="method-tag">{payment.method}</span></td><td className="amount-cell">{payment.amount}</td><td className="muted-cell">{payment.time}</td><td><button className="row-more" aria-label={`More options for ${payment.name}`}><Icon name="dots" /></button></td></tr>)}</tbody>
          </table></div>
        </section>

        <section className="panel occupancy-panel">
          <SectionHeading title="Bed occupancy" action="Rooms & beds" />
          <div className="occupancy-body"><div className="occupancy-chart"><div className="chart-inner"><strong>78%</strong><span>occupied</span></div></div><div className="occupancy-legend"><div><i className="legend-dot occupied-dot"/><span>Occupied</span><strong>86 beds</strong></div><div><i className="legend-dot available-dot"/><span>Available</span><strong>24 beds</strong></div><div><i className="legend-dot maintenance-dot"/><span>Maintenance</span><strong>0 beds</strong></div></div></div>
          <div className="occupancy-foot"><span>Across 4 floors</span><span>110 total beds</span></div>
        </section>

        <section className="panel activity-panel">
          <SectionHeading title="Today at Greenview" action="View residents" />
          <div className="activity-list">{activity.map((item) => <div className="activity-row" key={`${item.name}-${item.action}`}><span className={`person-avatar activity-avatar ${item.type === 'out' ? 'peach' : item.type === 'paid' ? 'lavender' : 'mint'}`}>{item.initials}</span><div className="activity-copy"><p><strong>{item.name}</strong> {item.action}</p><span>{item.note}</span></div><time>{item.time}</time></div>)}</div>
        </section>

        <section className="dues-card"><div className="dues-copy"><div className="dues-label"><span className="due-indicator"/> RENT DUES</div><h2>7 residents have rent due</h2><p>₹ 28,000 in outstanding rent records across your hostel.</p><button className="dues-button">Review rent dues <Icon name="arrow" size={15} /></button></div><div className="dues-art" aria-hidden="true"><span className="art-circle circle-one"/><span className="art-circle circle-two"/><span className="art-card"><i/><i/><i/></span></div></section>
      </div>
    </div>
  )
}
