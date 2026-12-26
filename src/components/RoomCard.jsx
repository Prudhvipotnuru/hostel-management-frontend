import { useState } from 'react'
import { BedMeter } from './BedMeter.jsx'
import { BedDouble, ChevronRight, Settings, Trash2, X } from 'lucide-react'
import { Link } from 'react-router'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function RoomCard({
  room,
  beds,
  editingRoomId,
  setEditingRoomId,
  editBedCount,
  bedCountDraft,
  setBedCountDraft,
  roomNoteDraft,
  setRoomNoteDraft,
  roomRentDraft,
  setRoomRentDraft,
  roomRateDraft,
  setRoomRateDraft,
  saveBedCount,
  updatingBeds,
  deleteRoom,
  applyRentToResidents,
  setApplyRentToResidents,
  rentChange,
  setRentChange,
}) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const roomBeds = beds.filter((bed) => bed.roomId === room.id)
  const freeBeds = roomBeds.filter((bed) => !bed.residentId && bed.status === 'AVAILABLE').length
  // adjusting the bed count needs the form visible, so the row opens itself
  const expanded = open || editingRoomId === room.id
  const protectedCount = roomBeds.filter(
    (bed) => bed.residentId || bed.status === 'MAINTENANCE',
  ).length
  const minimum = Math.max(1, protectedCount)
  return (
    <article className="room-group-mobile-first p-3.5 border-b border-b-[#eef1ed] last:border-b-0 m-0 border border-line-soft rounded-[15px] bg-[rgba(255,_255,_255,_0.94)] shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] hover:-translate-y-[2px] hover:shadow-[0_13px_30px_rgba(29,_55,_39,_0.09)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease] max-mobile:rounded-[13px]">
      <div className="flex justify-between items-center mb-3 gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setOpen((value) => !value)}
          className="flex flex-1 items-center gap-2 min-w-0 min-h-12 rounded-[10px] border-0 bg-transparent p-0 text-left"
        >
          <ChevronRight
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className={`flex-none text-[#7f8c80] [transition:transform_0.16s_ease] ${expanded ? 'rotate-90' : ''}`}
          />
          <span className="min-w-0">
            <strong className="flex items-center gap-[7px] font-serif text-[20px] font-medium text-heading">
              {t('rooms.room')} {room.roomNumber}
              {room.note && (
                <span className="font-sans text-[13px] font-[650] py-[2px] px-[7px] rounded-[6px] bg-[#eef4ee] text-[#4c6b52] whitespace-nowrap">
                  {room.note}
                </span>
              )}
            </strong>
            <span className="block text-[15px] text-[#7a857b]">
              {room.floorLabel
                ? /floor/i.test(room.floorLabel)
                  ? room.floorLabel
                  : `${t('rooms.floor')} ${room.floorLabel}`
                : ''}
            </span>
            <BedMeter
              total={room.bedCount}
              occupied={room.occupiedBeds}
              maintenance={roomBeds.filter((bed) => bed.status === 'MAINTENANCE').length}
              className="mt-[5px]"
            />
          </span>
        </button>
        <button
          type="button"
          className="flex-none flex items-center gap-[5px] min-h-10 py-0 px-2.5 border border-[#dfe7dd] rounded-[9px] bg-[#f6faf6] text-[#2a6940] text-[16px] font-[650] hover:bg-mint-soft hover:border-[#caddcc]"
          onClick={() =>
            editingRoomId === room.id ? setEditingRoomId('') : editBedCount(room)
          }
        >
          {editingRoomId === room.id ? (
            <X size={16} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Settings size={15} strokeWidth={1.7} aria-hidden="true" />
          )}
          {editingRoomId === room.id ? t('common.close') : t('rooms.roomSettings')}
        </button>
      </div>
      {editingRoomId === room.id && (
        <form
          className="bed-count-form grid gap-[9px] mt-0 mx-0 mb-3 p-3 rounded-[11px] bg-[#f5f9f4] [&_label]:grid [&_label]:gap-[5px] [&_label]:text-[#556256] [&_label]:text-[17px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:py-2 [&_input]:px-2.5 [&_input]:border [&_input]:border-[#dce5da] [&_input]:rounded-[7px] [&_input]:[font:inherit] [&_input]:text-[19px] [&_p]:m-0 [&_p]:text-[#7c877c] [&_p]:text-[16px] [&_p]:leading-[1.45] border border-[#e6eee5]"
          onSubmit={(event) => saveBedCount(event, room)}
        >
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
          <label>
            {t('form.roomNote')}{' '}
            <span className="text-[#8a948b] font-normal">{t('form.optional')}</span>
            <input
              value={roomNoteDraft ?? ''}
              onChange={(event) => setRoomNoteDraft?.(event.target.value)}
              placeholder={t('form.roomNotePlaceholder')}
            />
          </label>
          <label>
            {t('form.monthlyRent')}{' '}
            <span className="text-[#8a948b] font-normal">{t('form.optional')}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={roomRentDraft}
              onChange={(event) => setRoomRentDraft(event.target.value)}
              placeholder={t('form.roomRentHint')}
            />
          </label>
          <label>
            {t('form.dailyRate')}{' '}
            <span className="text-[#8a948b] font-normal">{t('form.optional')}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={roomRateDraft}
              onChange={(event) => setRoomRateDraft(event.target.value)}
              placeholder={t('form.roomRentHint')}
            />
          </label>
          <p>{t('form.roomRentHelp')}</p>
          <div
            className={`flex items-start gap-3 rounded-[10px] border p-3 [transition:background_0.15s_ease,border-color_0.15s_ease] ${
              applyRentToResidents
                ? 'border-[#9dc7a8] bg-mint-soft'
                : 'border-[#e0e9df] bg-surface'
            }`}
          >
            <input
              id={`apply-rent-${room.id}`}
              type="checkbox"
              className="mt-[2px] flex-none cursor-pointer accent-[#2f7a4a]"
              style={{ width: 20, height: 20 }}
              checked={Boolean(applyRentToResidents)}
              onChange={(event) => setApplyRentToResidents?.(event.target.checked)}
            />
            <label htmlFor={`apply-rent-${room.id}`} className="cursor-pointer !grid gap-0">
              <span className="text-[16px] font-[650] text-[#2b4033] leading-[1.4]">
                {t('rooms.applyToResidents')}
              </span>
              <span className="text-[15px] font-normal text-[#7c877c] mt-[2px]">
                {t('rooms.applyToResidentsHint')}
              </span>
            </label>
          </div>
          {applyRentToResidents && (
            <div className="grid gap-2">
              <span className="text-[15px] font-[650] text-[#556256]">{t('res.rentChangeWhen')}</span>
              {[
                ['NEXT_CYCLE', t('res.rentChangeNextCycle'), t('res.rentChangeNextCycleHint')],
                ['SPLIT', t('res.rentChangeSplit'), t('res.rentChangeSplitHint')],
              ].map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`flex items-start gap-2.5 rounded-[9px] border p-2.5 cursor-pointer !grid !grid-cols-[auto_1fr] ${
                    rentChange === value ? 'border-[#9dc7a8] bg-mint-soft' : 'border-[#e0e9df] bg-surface'
                  }`}
                >
                  <input
                    type="radio"
                    name={`rent-change-${room.id}`}
                    className="mt-[3px] flex-none accent-[#2f7a4a]"
                    style={{ width: 18, height: 18 }}
                    checked={rentChange === value}
                    onChange={() => setRentChange?.(value)}
                  />
                  <span className="text-[16px] font-[650] text-[#2b4033] leading-[1.35]">
                    {label}
                    <span className="block text-[14px] font-normal text-[#7c877c]">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-col items-center gap-[6px] pt-1">
            <button
              type="button"
              onClick={() => deleteRoom?.(room)}
              className="h-[42px] rounded-[10px] py-0 px-4 inline-flex items-center justify-center gap-[8px] text-[16px] font-[650] border border-[#e3c2b8] bg-[#fdf1ee] text-[#a34430] cursor-pointer hover:bg-[#fbe6e0]"
            >
              <Trash2 size={17} strokeWidth={2.2} />
              {t('rooms.deleteRoom')}
            </button>
            <p className="text-[15px] text-[#7c877c] text-center max-w-[380px] m-0">
              {t('rooms.deleteRoomHint')}
            </p>
          </div>
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
            disabled={updatingBeds}
          >
            {updatingBeds ? t('common.saving') : t('rooms.saveSettings')}
          </button>
        </form>
      )}
      {expanded && (
      <div className="grid grid-cols-[1fr] gap-[7px] max-mobile:grid-cols-[1fr] p-0">
        {roomBeds.map((bed) => {
          const state = bed.residentId
            ? 'occupied'
            : bed.status === 'MAINTENANCE'
              ? 'maintenance'
              : 'available'
          return (
            <div
              className={`bed-tile-mobile-first bed- min-h-16.5 border border-[#e8ede7] rounded-[11px] p-2.5 flex items-center gap-2 [&>div]:flex-1 [&>div]:min-w-0 [&_strong]:block [&_strong]:whitespace-nowrap [&_strong]:overflow-hidden [&_strong]:[text-overflow:ellipsis] [&_small]:block [&_small]:whitespace-nowrap [&_small]:overflow-hidden [&_small]:[text-overflow:ellipsis] [&_strong]:text-[14px] [&_strong]:font-[650] [&_small]:text-[14px] [&_small]:text-[#8c968d] [&_small]:mt-[3px] bg-[#fbfcfb] border-[#e9efea]${state}`}
              key={bed.id}
            >
              <span className="w-[29px] h-[29px] rounded-[10px] bg-mint-soft text-[#3e724c] grid place-items-center [.bed-occupied_&]:bg-[#f7f0e9] [.bed-occupied_&]:text-[#a4835c] [.bed-tile-mobile-first_&]:flex-[0_0_32px]">
                <BedDouble size={18} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div>
                <strong>{bed.bedLabel}</strong>
                <small>
                  {bed.residentName ? (
                    <Link
                      to={`/residents/${bed.residentId}?from=rooms`}
                      className="text-forest font-[650] [text-decoration:none] hover:underline"
                    >
                      {bed.residentName}
                    </Link>
                  ) : state === 'maintenance' ? (
                    t('rooms.maintenance')
                  ) : (
                    t('rooms.readyForResident')
                  )}
                </small>
              </div>
              <span
                className={`text-[14px] py-[5px] px-2 rounded-[999px] [&.available]:bg-[#eaf5eb] [&.available]:text-[#3a7148] [&.occupied]:bg-[#e9f0fa] [&.occupied]:text-[#496489] [&.maintenance]:bg-[#fff4d8] [&.maintenance]:text-[#896819] font-bold ${state}`}
              >
                {state === 'occupied'
                  ? t('status.occupied')
                  : state === 'maintenance'
                    ? t('rooms.maintenance')
                    : t('status.available')}
              </span>
            </div>
          )
        })}
      </div>
      )}
    </article>
  )
}
