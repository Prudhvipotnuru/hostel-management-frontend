import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'

export default function RoomsPage() {
  const { selectedHostel } = useHostels()
  const [rooms, setRooms] = useState([])
  const [beds, setBeds] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ roomNumber: '', floorLabel: '', bedCount: 1 })
  const [editingRoomId, setEditingRoomId] = useState('')
  const [bedCountDraft, setBedCountDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingBeds, setUpdatingBeds] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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
    setError('')
    load().catch((err) => { if (active) setError(err.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [load])

  async function createRoom(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await api.post('/rooms', { ...form, bedCount: Number(form.bedCount) }, { hostelId: selectedHostel.id })
      setForm({ roomNumber: '', floorLabel: '', bedCount: 1 })
      setShowForm(false)
      setSuccess('Room and beds created.')
      await load()
    } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  function editBedCount(room) {
    setEditingRoomId(room.id)
    setBedCountDraft(String(room.bedCount))
    setError('')
  }

  async function saveBedCount(event, room) {
    event.preventDefault()
    setUpdatingBeds(true)
    setError('')
    setSuccess('')
    try {
      await api.patch(`/rooms/${room.id}/beds`, { bedCount: Number(bedCountDraft) }, { hostelId: selectedHostel.id })
      setEditingRoomId('')
      setSuccess(`Room ${room.roomNumber} now has ${bedCountDraft} beds.`)
      await load()
    } catch (err) { setError(err.message) } finally { setUpdatingBeds(false) }
  }

  const occupiedBeds = beds.filter((bed) => bed.residentId).length
  const availableBeds = beds.filter((bed) => !bed.residentId && bed.status === 'AVAILABLE').length

  return <div className="page-content feature-page mobile-first-page">
    <div className="page-heading-row"><div><p className="eyebrow">HOSTEL SETUP</p><h1>Rooms & beds</h1><p className="page-subtitle">See bed availability and adjust a room’s bed count as your hostel changes.</p></div><button className="button-primary" onClick={() => setShowForm((current) => !current)}><Icon name="plus" size={17}/>{showForm ? 'Close' : 'Add room'}</button></div>
    {error && <div className="page-error" role="alert">{error}<button onClick={() => load().catch((err) => setError(err.message))}>Retry</button></div>}
    {success && <div className="page-success" role="status">{success}<button onClick={() => setSuccess('')}>Dismiss</button></div>}
    {showForm && <section className="panel inline-form-panel"><form className="form-stack" onSubmit={createRoom}><h2>Add a room</h2><div className="form-two-col"><label>Room number/name<input required value={form.roomNumber} onChange={(event) => setForm({ ...form, roomNumber: event.target.value })} placeholder="e.g. 101"/></label><label>Floor <span className="optional-label">Optional</span><input value={form.floorLabel} onChange={(event) => setForm({ ...form, floorLabel: event.target.value })} placeholder="e.g. 1"/></label></div><label>Number of beds<input required type="number" min="1" max="40" value={form.bedCount} onChange={(event) => setForm({ ...form, bedCount: event.target.value })}/></label><p className="field-help">Each bed is tracked separately and can be assigned to a resident.</p><div className="form-actions"><button className="button-primary" disabled={saving}>{saving ? 'Saving…' : 'Create room and beds'}</button></div></form></section>}
    <div className="room-overview-strip"><span>{rooms.length} rooms</span><span>{beds.length} beds</span><span>{occupiedBeds} occupied</span><span>{availableBeds} available</span></div>
    {loading ? <section className="panel"><div className="panel-loading">Loading rooms and beds…</div></section> : rooms.length === 0 ? <section className="panel empty-state"><span className="empty-icon"><Icon name="bed" size={23}/></span><h2>Your room and bed list starts here</h2><p>Create a room and set how many individual beds it contains.</p><button className="button-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={17}/> Add first room</button></section> : <div className="room-groups room-groups-mobile-first">{rooms.map((room) => {
      const roomBeds = beds.filter((bed) => bed.roomId === room.id)
      const protectedCount = roomBeds.filter((bed) => bed.residentId || bed.status === 'MAINTENANCE').length
      const minimum = Math.max(1, protectedCount)
      return <article className="room-group room-group-mobile-first" key={room.id}>
        <div className="room-group-heading"><div><strong>Room {room.roomNumber}</strong><span>{room.floorLabel ? `Floor ${room.floorLabel} · ` : ''}{room.bedCount} beds · {room.occupiedBeds} occupied</span></div><button type="button" className="room-adjust-button" onClick={() => editingRoomId === room.id ? setEditingRoomId('') : editBedCount(room)}><Icon name="plus" size={15}/>{editingRoomId === room.id ? 'Cancel' : 'Adjust beds'}</button></div>
        {editingRoomId === room.id && <form className="bed-count-form" onSubmit={(event) => saveBedCount(event, room)}><label>Total beds<input type="number" min={minimum} max="40" required value={bedCountDraft} onChange={(event) => setBedCountDraft(event.target.value)}/></label><p>Occupied and maintenance beds can’t be removed. Available beds can be deactivated and restored later.</p><button className="button-primary" disabled={updatingBeds}>{updatingBeds ? 'Saving…' : 'Save bed count'}</button></form>}
        <div className="bed-grid bed-grid-mobile-first">{roomBeds.map((bed) => {
          const state = bed.residentId ? 'occupied' : bed.status === 'MAINTENANCE' ? 'maintenance' : 'available'
          return <div className={`bed-tile bed-tile-mobile-first bed-${state}`} key={bed.id}><span className="bed-tile-icon"><Icon name="bed" size={18}/></span><div><strong>{bed.bedLabel}</strong><small>{bed.residentName || (state === 'maintenance' ? 'Under maintenance' : 'Ready for a resident')}</small></div><span className={`bed-status ${state}`}>{state === 'occupied' ? 'Occupied' : state === 'maintenance' ? 'Maintenance' : 'Available'}</span></div>
        })}</div>
      </article>
    })}</div>}
  </div>
}
