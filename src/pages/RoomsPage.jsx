import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../layouts/AppLayout.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'

export default function RoomsPage() {
  const { selectedHostel } = useHostels()
  const [rooms, setRooms] = useState([])
  const [beds, setBeds] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ roomNumber: '', floorLabel: '', bedCount: 1 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [roomList, bedList] = await Promise.all([
      api.get('/rooms', { hostelId: selectedHostel.id }),
      api.get('/beds', { hostelId: selectedHostel.id }),
    ])
    setRooms(roomList)
    setBeds(bedList)
  }, [selectedHostel])

  useEffect(() => {
    let active = true
    setLoading(true)
    load().catch((err) => { if (active) setError(err.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [load])

  async function createRoom(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post('/rooms', { ...form, bedCount: Number(form.bedCount) }, { hostelId: selectedHostel.id })
      setForm({ roomNumber: '', floorLabel: '', bedCount: 1 })
      setShowForm(false)
      await load()
    } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  return <div className="page-content feature-page"><div className="page-heading-row"><div><p className="eyebrow">HOSTEL SETUP</p><h1>Rooms & beds</h1><p className="page-subtitle">See every bed’s availability and who’s staying in it.</p></div><button className="button-primary" onClick={() => setShowForm((current) => !current)}><Icon name="plus" size={17} /> {showForm ? 'Close form' : 'Add room'}</button></div>
    {error && <div className="page-error" role="alert">{error}<button onClick={() => load().catch((err) => setError(err.message))}>Retry</button></div>}
    {showForm && <section className="panel inline-form-panel"><form className="form-stack" onSubmit={createRoom}><h2>Add a room</h2><div className="form-three-col"><label>Room number/name<input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} placeholder="e.g. 101"/></label><label>Floor <span className="optional-label">Optional</span><input value={form.floorLabel} onChange={(e) => setForm({ ...form, floorLabel: e.target.value })} placeholder="e.g. 1"/></label><label>Number of beds<input required type="number" min="1" max="40" value={form.bedCount} onChange={(e) => setForm({ ...form, bedCount: e.target.value })}/></label></div><p className="field-help">Beds are created individually as Bed 1, Bed 2, and so on. You can assign residents to each bed.</p><div className="form-actions"><button className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Create room and beds'}</button></div></form></section>}
    <section className="panel feature-panel room-list-panel"><div className="feature-toolbar"><strong className="toolbar-title">{rooms.length} rooms <span>·</span> {beds.length} beds</strong><span className="room-summary"><i className="legend-dot occupied-dot"/> {beds.filter((bed) => bed.residentId).length} occupied <i className="legend-dot available-dot"/> {beds.filter((bed) => !bed.residentId && bed.status === 'AVAILABLE').length} available</span></div>
      {loading ? <div className="panel-loading">Loading rooms and beds…</div> : rooms.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="bed" size={23}/></span><h2>Your room and bed list starts here</h2><p>Create a room and set how many individual beds it contains.</p><button className="button-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={17}/> Add first room</button></div> : <div className="room-groups">{rooms.map((room) => <article className="room-group" key={room.id}><div className="room-group-heading"><div><strong>Room {room.roomNumber}</strong><span>{room.floorLabel ? `Floor ${room.floorLabel} · ` : ''}{room.bedCount} beds</span></div><span className="occupancy-pill">{room.occupiedBeds}/{room.bedCount} occupied</span></div><div className="bed-grid">{beds.filter((bed) => bed.roomId === room.id).map((bed) => <div className={`bed-tile ${bed.residentId ? 'bed-occupied' : ''}`} key={bed.id}><span className="bed-tile-icon"><Icon name="bed" size={18}/></span><div><strong>{bed.bedLabel}</strong><small>{bed.residentName || bed.status.toLowerCase()}</small></div><span className={`bed-status ${bed.residentId ? 'occupied' : 'available'}`}>{bed.residentId ? 'Occupied' : 'Available'}</span></div>)}</div></article>)}</div>}
    </section>
  </div>
}
