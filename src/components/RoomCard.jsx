import { BedDouble, Plus } from 'lucide-react'

export default function RoomCard({
  room,
  beds,
  editingRoomId,
  setEditingRoomId,
  editBedCount,
  bedCountDraft,
  setBedCountDraft,
  saveBedCount,
  updatingBeds,
}) {
  const roomBeds = beds.filter((bed) => bed.roomId === room.id)
  const protectedCount = roomBeds.filter(
    (bed) => bed.residentId || bed.status === 'MAINTENANCE',
  ).length
  const minimum = Math.max(1, protectedCount)
  return (
    <article className="room-group room-group-mobile-first">
      <div className="room-group-heading">
        <div>
          <strong>Room {room.roomNumber}</strong>
          <span>
            {room.floorLabel ? `Floor ${room.floorLabel} · ` : ''}
            {room.bedCount} beds · {room.occupiedBeds} occupied
          </span>
        </div>
        <button
          type="button"
          className="room-adjust-button"
          onClick={() =>
            editingRoomId === room.id ? setEditingRoomId('') : editBedCount(room)
          }
        >
          <Plus size={15} strokeWidth={1.7} aria-hidden="true" />
          {editingRoomId === room.id ? 'Cancel' : 'Adjust beds'}
        </button>
      </div>
      {editingRoomId === room.id && (
        <form className="bed-count-form" onSubmit={(event) => saveBedCount(event, room)}>
          <label>
            Total beds
            <input
              type="number"
              min={minimum}
              max="40"
              required
              value={bedCountDraft}
              onChange={(event) => setBedCountDraft(event.target.value)}
            />
          </label>
          <p>
            Occupied and maintenance beds can’t be removed. Available beds can be
            deactivated and restored later.
          </p>
          <button className="button-primary" disabled={updatingBeds}>
            {updatingBeds ? 'Saving…' : 'Save bed count'}
          </button>
        </form>
      )}
      <div className="bed-grid bed-grid-mobile-first">
        {roomBeds.map((bed) => {
          const state = bed.residentId
            ? 'occupied'
            : bed.status === 'MAINTENANCE'
              ? 'maintenance'
              : 'available'
          return (
            <div className={`bed-tile bed-tile-mobile-first bed-${state}`} key={bed.id}>
              <span className="bed-tile-icon">
                <BedDouble size={18} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div>
                <strong>{bed.bedLabel}</strong>
                <small>
                  {bed.residentName ||
                    (state === 'maintenance'
                      ? 'Under maintenance'
                      : 'Ready for a resident')}
                </small>
              </div>
              <span className={`bed-status ${state}`}>
                {state === 'occupied'
                  ? 'Occupied'
                  : state === 'maintenance'
                    ? 'Maintenance'
                    : 'Available'}
              </span>
            </div>
          )
        })}
      </div>
    </article>
  )
}
