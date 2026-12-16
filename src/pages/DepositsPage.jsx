import { Icon } from '../layouts/AppLayout.jsx'

export default function DepositsPage() {
  return <div className="page-content feature-page"><div className="page-heading-row"><div><p className="eyebrow">SEPARATE FROM RENT</p><h1>Security deposits</h1><p className="page-subtitle">Track deposit collections, deductions, and refunds for each resident.</p></div><button className="button-primary"><Icon name="plus" size={17} /> Record deposit</button></div><div className="panel feature-panel"><div className="empty-state"><span className="empty-icon"><Icon name="safe" size={23}/></span><h2>Deposit history will appear here</h2><p>Security deposits are tracked separately from rent and kept as a clear transaction history.</p><button className="button-secondary">View deposit workflow</button></div></div></div>
}
