import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import RoomCard from '../components/RoomCard.jsx'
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
    load()
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [load])

  async function createRoom(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await api.post(
        '/rooms',
        { ...form, bedCount: Number(form.bedCount) },
        { hostelId: selectedHostel.id },
      )
      setForm({ roomNumber: '', floorLabel: '', bedCount: 1 })
      setShowForm(false)
      setSuccess('Room and beds created.')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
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
      await api.patch(
        `/rooms/${room.id}/beds`,
        { bedCount: Number(bedCountDraft) },
        { hostelId: selectedHostel.id },
      )
      setEditingRoomId('')
      setSuccess(`Room ${room.roomNumber} now has ${bedCountDraft} beds.`)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingBeds(false)
    }
  }

  const occupiedBeds = beds.filter((bed) => bed.residentId).length
  const availableBeds = beds.filter(
    (bed) => !bed.residentId && bed.status === 'AVAILABLE',
  ).length

  return (
    <div className="page-content feature-page mobile-first-page w-[min(1320px,_100%)] my-0 mx-auto pt-[38px] px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-[1100px]:pl-[25px] max-[1100px]:pr-[25px] max-[760px]:pt-[23px] max-[760px]:px-[15px] max-[760px]:pb-8.5 min-[700px]:pt-7.5 min-[700px]:px-7 min-[700px]:pb-10.5 min-[1200px]:pl-14 min-[1200px]:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-[#183725] [.feature-page_&]:mb-[23px] max-[760px]:items-start max-[760px]:gap-3 max-[760px]:[&_h1]:text-[30px] max-[430px]:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[27px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 min-[700px]:[.mobile-first-page_&]:flex min-[700px]:[.mobile-first-page_&]:items-end min-[700px]:[.mobile-first-page_&]:justify-between min-[700px]:[.mobile-first-page_&]:gap-5 gap-4.5 max-[760px]:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
            HOSTEL SETUP
          </p>
          <h1>Rooms & beds</h1>
          <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            See bed availability and adjust a room’s bed count as your hostel changes.
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} />
          {showForm ? 'Close' : 'Add room'}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#fff6f2] text-[#a34531] rounded-[10px] py-2.5 px-3 text-[12px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[10px] [&_button]:[text-decoration:underline] border-[#f0d5cc] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => load().catch((err) => setError(err.message))}>
            Retry
          </button>
        </div>
      )}
      {success && (
        <div
          className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#f2faf3] text-[#357246] rounded-[10px] py-2.5 px-3 text-[12px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[10px] [&_button]:[text-decoration:underline] border-[#d5ead8] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="status"
        >
          {success}
          <button onClick={() => setSuccess('')}>Dismiss</button>
        </div>
      )}
      {showForm && (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[var(--shadow)] overflow-hidden [&_h2]:m-0 [&_h2]:text-[#203d2c] [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium max-[760px]:rounded-[13px] max-[760px]:p-[17px]">
          <form
            className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
            onSubmit={createRoom}
          >
            <h2>Add a room</h2>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                Room number/name
                <input
                  required
                  value={form.roomNumber}
                  onChange={(event) =>
                    setForm({ ...form, roomNumber: event.target.value })
                  }
                  placeholder="e.g. 101"
                />
              </label>
              <label>
                Floor{' '}
                <span className="text-[#a2aaa2] font-normal ml-[3px]">Optional</span>
                <input
                  value={form.floorLabel}
                  onChange={(event) =>
                    setForm({ ...form, floorLabel: event.target.value })
                  }
                  placeholder="e.g. 1"
                />
              </label>
            </div>
            <label>
              Number of beds
              <input
                required
                type="number"
                min="1"
                max="40"
                value={form.bedCount}
                onChange={(event) => setForm({ ...form, bedCount: event.target.value })}
              />
            </label>
            <p className="text-[11px] text-[#7e8c81] leading-[1.6] mt-[-7px] mx-0 mb-0">
              Each bed is tracked separately and can be assigned to a resident.
            </p>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Create room and beds'}
              </button>
            </div>
          </form>
        </section>
      )}
      <div className="flex gap-2 overflow-x-auto mt-0 mx-[-14px] mb-3.5 pt-0 px-3.5 pb-[5px] [&_span]:flex-none [&_span]:py-[9px] [&_span]:px-[11px] [&_span]:border [&_span]:border-[#e4e9e3] [&_span]:rounded-[10px] [&_span]:bg-[#fff] [&_span]:text-[#627064] [&_span]:text-[12px] [&_span]:font-semibold [&_span]:whitespace-nowrap min-[700px]:mt-0 min-[700px]:mx-0 min-[700px]:mb-3.5 min-[700px]:p-0 [&_span]:border-[#e3ebe4] [&_span]:shadow-[0_2px_8px_rgba(31,_60,_41,_0.025)]">
        <span>{rooms.length} rooms</span>
        <span>{beds.length} beds</span>
        <span>{occupiedBeds} occupied</span>
        <span>{availableBeds} available</span>
      </div>
      {loading ? (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 shadow-[var(--shadow)] overflow-hidden max-[760px]:rounded-[13px]">
          <div className="py-[35px] px-4.5 text-center text-[#8d978e] text-[10px]">
            Loading rooms and beds…
          </div>
        </section>
      ) : rooms.length === 0 ? (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-[#294433] [&_p]:max-w-[395px] [&_p]:text-[#889188] [&_p]:text-[10px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-[760px]:py-16.5 max-[760px]:px-5 shadow-[var(--shadow)] overflow-hidden text-[#748278] max-[760px]:rounded-[13px]">
          <span className="w-[45px] h-[45px] border border-[#e7ece6] rounded-[14px] bg-[#eaf4eb] text-[#34734a] grid place-items-center">
            <Icon name="bed" size={23} />
          </span>
          <h2>Your room and bed list starts here</h2>
          <p>Create a room and set how many individual beds it contains.</p>
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
            onClick={() => setShowForm(true)}
          >
            <Icon name="plus" size={17} /> Add first room
          </button>
        </section>
      ) : (
        <div className="p-0 grid gap-2.5 min-[700px]:grid-cols-[repeat(auto-fill,_minmax(310px,_1fr))]">
          {rooms.map((room) => {
            return (
              <RoomCard
                key={room.id}
                room={room}
                beds={beds}
                editingRoomId={editingRoomId}
                setEditingRoomId={setEditingRoomId}
                editBedCount={editBedCount}
                bedCountDraft={bedCountDraft}
                setBedCountDraft={setBedCountDraft}
                saveBedCount={saveBedCount}
                updatingBeds={updatingBeds}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
