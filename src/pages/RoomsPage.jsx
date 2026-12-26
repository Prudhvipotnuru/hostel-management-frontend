import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import RoomCard from '../components/RoomCard.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { api } from '../services/apiClient.js'
import { useHostels } from '../context/HostelContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import Pager from '../components/Pager.jsx'
import { usePageSize } from '../hooks/usePageSize.js'

export default function RoomsPage() {
  const { t } = useLanguage()
  const [page, setPage] = useState(0)
  const PAGE_SIZE = usePageSize(12, 6)
  const [roomPage, setRoomPage] = useState(null)
  const { selectedHostel } = useHostels()
  const [rooms, setRooms] = useState([])
  const [beds, setBeds] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ roomNumber: '', floorLabel: '', note: '', bedCount: 1, monthlyRent: '', dailyRate: '' })
  const [editingRoomId, setEditingRoomId] = useState('')
  const [applyRentToResidents, setApplyRentToResidents] = useState(false)
  const [rentChange, setRentChange] = useState('NEXT_CYCLE')
  const [confirmRent, setConfirmRent] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [archivedRooms, setArchivedRooms] = useState([])
  const [showArchived, setShowArchived] = useState(false)
  const [bedCountDraft, setBedCountDraft] = useState('')
  const [roomRentDraft, setRoomRentDraft] = useState('')
  const [roomRateDraft, setRoomRateDraft] = useState('')
  const [roomNoteDraft, setRoomNoteDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingBeds, setUpdatingBeds] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = useCallback(async () => {
    const [roomPage, bedList, archivedPage] = await Promise.all([
      api.get(`/rooms?page=${page}&size=${PAGE_SIZE}`, { hostelId: selectedHostel.id }),
      api.get('/beds', { hostelId: selectedHostel.id }),
      api.get('/rooms?archived=true&size=50', { hostelId: selectedHostel.id }),
    ])
    setRooms(roomPage.content || [])
    setRoomPage(roomPage)
    setBeds(bedList)
    setArchivedRooms(archivedPage?.content || [])
  }, [selectedHostel, page, PAGE_SIZE])

  useEffect(() => {
    setPage(0)
  }, [PAGE_SIZE])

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
        {
          roomNumber: form.roomNumber,
          floorLabel: form.floorLabel,
          note: form.note,
          bedCount: Number(form.bedCount),
          monthlyRent: form.monthlyRent === '' ? null : Number(form.monthlyRent),
          dailyRate: form.dailyRate === '' ? null : Number(form.dailyRate),
        },
        { hostelId: selectedHostel.id },
      )
      setForm({ roomNumber: '', floorLabel: '', note: '', bedCount: 1, monthlyRent: '', dailyRate: '' })
      setShowForm(false)
      setSuccess(t('empty.roomCreated'))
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
    setRoomRentDraft(room.monthlyRent == null ? '' : String(room.monthlyRent))
    setRoomNoteDraft(room.note || '')
    setRoomRateDraft(room.dailyRate == null ? '' : String(room.dailyRate))
    setError('')
  }

  async function restoreRoom(room) {
    try {
      await api.patch(`/rooms/${room.id}/restore`, {}, { hostelId: selectedHostel.id })
      setSuccess(t('rooms.restored').replace('{room}', room.roomNumber))
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function confirmDeleteRoom() {
    const room = deleteTarget
    if (!room) return
    setDeleting(true)
    try {
      const result = await api.delete(`/rooms/${room.id}`, { hostelId: selectedHostel.id })
      setSuccess(result?.archived ? t('rooms.archived') : t('rooms.deleted'))
      setDeleteTarget(null)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  async function saveBedCount(event, room) {
    event.preventDefault()
    if (applyRentToResidents && Number(roomRentDraft) > 0 && Number(room.occupiedBeds) > 0) {
      setConfirmRent(room)
      return
    }
    await persistRoom(room)
  }

  async function persistRoom(room) {
    setUpdatingBeds(true)
    setError('')
    setSuccess('')
    try {
      await api.patch(
        `/rooms/${room.id}/beds`,
        { bedCount: Number(bedCountDraft) },
        { hostelId: selectedHostel.id },
      )
      await api.patch(
        `/rooms/${room.id}/note`,
        { note: roomNoteDraft.trim() || null },
        { hostelId: selectedHostel.id },
      )
      await api.patch(
        `/rooms/${room.id}/rates`,
        {
          monthlyRent: roomRentDraft === '' ? null : Number(roomRentDraft),
          dailyRate: roomRateDraft === '' ? null : Number(roomRateDraft),
          applyToResidents: applyRentToResidents,
          rentChange,
        },
        { hostelId: selectedHostel.id },
      )
      setEditingRoomId('')
      setApplyRentToResidents(false)
      setRentChange('NEXT_CYCLE')
      setConfirmRent(null)
      setSuccess(t('rooms.settingsSaved').replace('{room}', room.roomNumber))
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

  const blocked = deleteTarget && Number(deleteTarget.occupiedBeds) > 0
  const archived = deleteTarget && !blocked && Boolean(deleteTarget.hadResidents)

  return (
    <div className="page-content feature-page mobile-first-page w-[min(1320px,_100%)] my-0 mx-auto pt-9.5 px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-tablet:pl-[25px] max-tablet:pr-[25px] max-mobile:pt-[23px] max-mobile:px-[15px] max-mobile:pb-8.5 compact:pt-7.5 compact:px-7 compact:pb-10.5 wide:pl-14 wide:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-deep-green [.feature-page_&]:mb-[23px] max-mobile:items-start max-mobile:gap-3 max-mobile:[&_h1]:text-[34px] max-narrow:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[31px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 compact:[.mobile-first-page_&]:flex compact:[.mobile-first-page_&]:items-end compact:[.mobile-first-page_&]:justify-between compact:[.mobile-first-page_&]:gap-5 gap-4.5 max-mobile:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[14px] tracking-[1.55px] font-[750] text-eyebrow mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-eyebrow-muted">
            {t('rooms.eyebrow')}
          </p>
          <h1>{t('rooms.title')}</h1>
          <p className="text-text-subtle text-[18px] mt-2 mx-0 mb-0 max-mobile:max-w-82.5 max-mobile:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[18px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            {t('rooms.subtitle')}
          </p>
        </div>
        <button
          className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
          onClick={() => setShowForm((current) => !current)}
        >
          <Icon name="plus" size={17} />
          {showForm ? t('common.close') : t('act.addRoom')}
        </button>
      </div>
      {error && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-danger-soft-alt text-danger-strong rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-danger-line-alt [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="alert"
        >
          {error}
          <button onClick={() => load().catch((err) => setError(err.message))}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {success && (
        <div
          className="flex items-center justify-between gap-3 border border-danger-line bg-[#f2faf3] text-[#357246] rounded-[10px] py-2.5 px-3 text-[17px] mb-[13px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:text-[15px] [&_button]:[text-decoration:underline] border-[#d5ead8] [.page-content>&]:mb-4 [.page-content>&]:py-[13px] [.page-content>&]:px-[15px]"
          role="status"
        >
          {success}
          <button onClick={() => setSuccess('')}>{t('common.dismiss')}</button>
        </div>
      )}
      {showForm && (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium max-mobile:rounded-[13px] max-mobile:p-[17px]">
          <form
            className="inline-form"
            onSubmit={createRoom}
          >
            <h2>{t('rooms.addRoom')}</h2>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.roomNumber')}
                <input
                  required
                  value={form.roomNumber}
                  onChange={(event) =>
                    setForm({ ...form, roomNumber: event.target.value })
                  }
                  placeholder={t('form.roomNumberPlaceholder')}
                />
              </label>
              <label>
                Floor{' '}
                <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
                <input
                  value={form.floorLabel}
                  onChange={(event) =>
                    setForm({ ...form, floorLabel: event.target.value })
                  }
                  placeholder={t('form.floorPlaceholder')}
                />
              </label>
              <label>
                {t('form.roomNote')}{' '}
                <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
                <input
                  value={form.note}
                  onChange={(event) => setForm({ ...form, note: event.target.value })}
                  placeholder={t('form.roomNotePlaceholder')}
                  maxLength={120}
                />
              </label>
            </div>
            <label>
              {t('form.bedCount')}
              <input
                required
                type="number"
                min="1"
                max="40"
                value={form.bedCount}
                onChange={(event) => setForm({ ...form, bedCount: event.target.value })}
              />
            </label>
            <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
              Each bed is tracked separately and can be assigned to a resident.
            </p>
            <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
              <label>
                {t('form.monthlyRent')}{' '}
                <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthlyRent}
                  onChange={(event) => setForm({ ...form, monthlyRent: event.target.value })}
                  placeholder={t('form.roomRentHint')}
                />
              </label>
              <label>
                {t('form.dailyRate')}{' '}
                <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.dailyRate}
                  onChange={(event) => setForm({ ...form, dailyRate: event.target.value })}
                  placeholder={t('form.roomRentHint')}
                />
              </label>
            </div>
            <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
              {t('form.roomRentHelp')}
            </p>
            <div className="form-actions flex justify-end pt-[3px]">
              <button
                className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
                disabled={saving}
              >
                {saving ? t('common.loading') : t('act.createRoom')}
              </button>
            </div>
          </form>
        </section>
      )}
      <div className="flex gap-2 overflow-x-auto mt-0 mx-[-14px] mb-3.5 pt-0 px-3.5 pb-[5px] [&_span]:flex-none [&_span]:py-[9px] [&_span]:px-[11px] [&_span]:border [&_span]:border-[#e4e9e3] [&_span]:rounded-[10px] [&_span]:bg-surface [&_span]:text-[#627064] [&_span]:text-[17px] [&_span]:font-semibold [&_span]:whitespace-nowrap compact:mt-0 compact:mx-0 compact:mb-3.5 compact:p-0 [&_span]:border-[#e3ebe4] [&_span]:shadow-[0_2px_8px_rgba(31,_60,_41,_0.025)]">
        <span>{t('rooms.roomsCount', { count: rooms.length })}</span>
        <span>{t('rooms.bedsCount', { count: beds.length })}</span>
        <span>{t('rooms.occupiedCount', { count: occupiedBeds })}</span>
        <span>{t('rooms.availableCount', { count: availableBeds })}</span>
      </div>
      {loading ? (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden max-mobile:rounded-[13px]">
          <div className="py-[35px] px-4.5 text-center text-text-faint text-[15px]">
            {t('empty.loadingRooms')}
          </div>
        </section>
      ) : rooms.length === 0 ? (
        <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 pt-19 px-6 pb-17.5 flex flex-col items-center text-center [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:mt-[17px] [&_h2]:mx-0 [&_h2]:mb-[7px] [&_h2]:text-forest-ink [&_p]:max-w-[395px] [&_p]:text-text-muted [&_p]:text-[15px] [&_p]:leading-[1.7] [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-4.5 max-mobile:py-16.5 max-mobile:px-5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden text-text-muted max-mobile:rounded-[13px]">
          <span className="w-[45px] h-[45px] border border-line-faint rounded-[14px] bg-mint-soft text-green-mid grid place-items-center">
            <Icon name="bed" size={23} />
          </span>
          <h2>{t('rooms.title')}</h2>
          <p>Create a room and set how many individual beds it contains.</p>
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
            onClick={() => setShowForm(true)}
          >
            <Icon name="plus" size={17} /> Add first room
          </button>
        </section>
      ) : (
        <div className="p-0 grid items-start gap-2.5 compact:grid-cols-[repeat(auto-fill,_minmax(310px,_1fr))]">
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
                roomNoteDraft={roomNoteDraft}
                setRoomNoteDraft={setRoomNoteDraft}
                roomRentDraft={roomRentDraft}
                setRoomRentDraft={setRoomRentDraft}
                roomRateDraft={roomRateDraft}
                setRoomRateDraft={setRoomRateDraft}
                saveBedCount={saveBedCount}
                deleteRoom={(room) => setDeleteTarget(room)}
                applyRentToResidents={applyRentToResidents}
                setApplyRentToResidents={setApplyRentToResidents}
                rentChange={rentChange}
                setRentChange={setRentChange}
                updatingBeds={updatingBeds}
              />
            )
          })}
        </div>
      )}
        {archivedRooms.length > 0 && (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="text-[16px] font-[650] text-[#556256] bg-transparent border-0 p-0 cursor-pointer underline"
            >
              {showArchived
                ? t('rooms.hideDeactivated')
                : t('rooms.showDeactivated').replace('{count}', String(archivedRooms.length))}
            </button>
            {showArchived && (
              <div className="grid gap-2 mt-3">
                {archivedRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex items-center justify-between gap-3 rounded-[11px] border border-line-soft bg-[#f7f9f7] px-4 py-3"
                  >
                    <span className="text-[17px] font-[650] text-[#556256]">
                      {t('rooms.room')} {room.roomNumber}
                      <span className="block text-[15px] font-normal text-[#7c877c]">
                        {t('rooms.deactivatedHint')}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => restoreRoom(room)}
                      className="h-[38px] rounded-[9px] px-4 text-[16px] font-[650] border border-[#caddcc] bg-[#f6faf6] text-[#2a6940] cursor-pointer"
                    >
                      {t('rooms.restore')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <Pager
          page={roomPage?.page ?? 0}
          totalPages={roomPage?.totalPages ?? 0}
          totalElements={roomPage?.totalElements ?? 0}
          size={PAGE_SIZE}
          onChange={setPage}
        />

      <ConfirmDialog
        open={Boolean(confirmRent)}
        title={t('rooms.confirmRentTitle').replace('{room}', confirmRent?.roomNumber || '')}
        message={
          <div className="text-[16px] leading-[1.55] text-text-subtle">
            {(Number(confirmRent?.monthlyRent) > 0
              ? t('rooms.confirmRentBodyFrom')
                  .replace('{from}', '₹' + Number(confirmRent.monthlyRent).toLocaleString('en-IN'))
              : t('rooms.confirmRentBodyTo')
            ).replace('{to}', '₹' + Number(roomRentDraft || 0).toLocaleString('en-IN'))}
            <span className="block mt-2 text-[#2b4033] font-[650]">
              {rentChange === 'SPLIT' ? t('rooms.confirmRentSplit') : t('rooms.confirmRentNextCycle')}
            </span>
          </div>
        }
        confirmLabel={t('rooms.confirmRentButton')}
        cancelLabel={t('common.cancel')}
        busy={updatingBeds}
        onConfirm={() => persistRoom(confirmRent)}
        onCancel={() => setConfirmRent(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          blocked
            ? t('rooms.cannotDeleteTitle')
            : archived
              ? t('rooms.deactivateTitle')
              : t('rooms.deleteTitle')
        }
        message={
          blocked
            ? t('rooms.cannotDeleteMessage').replace('{room}', deleteTarget?.roomNumber || '')
            : archived
              ? t('rooms.deactivateMessage').replace('{room}', deleteTarget?.roomNumber || '')
              : t('rooms.deleteMessage').replace('{room}', deleteTarget?.roomNumber || '')
        }
        confirmLabel={archived ? t('rooms.deactivate') : t('rooms.delete')}
        cancelLabel={blocked ? t('common.close') : t('common.cancel')}
        tone={blocked ? 'default' : 'danger'}
        busy={deleting}
        onConfirm={blocked ? undefined : confirmDeleteRoom}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
