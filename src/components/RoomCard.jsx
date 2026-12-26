import { useState } from 'react'
import { BedMeter } from './BedMeter.jsx'
import { BedDouble, ChevronRight, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function RoomCard({ room, beds }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const roomBeds = beds.filter((bed) => bed.roomId === room.id)

  return (
    <article className="room-group-mobile-first p-3.5 border-b border-b-[#eef1ed] last:border-b-0 m-0 border border-line-soft rounded-[15px] bg-[rgba(255,_255,_255,_0.94)] shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] hover:-translate-y-[2px] hover:shadow-[0_13px_30px_rgba(29,_55,_39,_0.09)] [transition:transform_0.16s_ease,_box-shadow_0.16s_ease] max-mobile:rounded-[13px]">
      <div className="flex flex-col gap-2 mb-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-2 min-w-0 min-h-12 rounded-[10px] border-0 bg-transparent p-0 text-left"
        >
          <ChevronRight
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className={`flex-none text-[#7f8c80] [transition:transform_0.16s_ease] ${open ? 'rotate-90' : ''}`}
          />
          <span className="min-w-0">
            <strong className="flex flex-wrap items-center gap-[7px] font-serif text-[20px] font-medium text-heading">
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
          </span>
        </button>
        <div className="flex items-center justify-between gap-2 pl-[28px]">
          <BedMeter
            total={room.bedCount}
            occupied={room.occupiedBeds}
            maintenance={roomBeds.filter((bed) => bed.status === 'MAINTENANCE').length}
          />
          <Link
            to={`/rooms/${room.id}/settings`}
            className="flex-none flex items-center gap-[5px] min-h-10 py-0 px-2.5 border border-[#dfe7dd] rounded-[9px] bg-[#f6faf6] text-[#2a6940] text-[16px] font-[650] [text-decoration:none] hover:bg-mint-soft hover:border-[#caddcc]"
          >
            <Settings size={15} strokeWidth={1.7} aria-hidden="true" />
            {t('rooms.roomSettings')}
          </Link>
        </div>
      </div>

      {open && (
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
