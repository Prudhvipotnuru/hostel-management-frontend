import { BedSingle } from 'lucide-react'

/**
 * A room's beds as small bed icons - one per bed.
 *
 * <p>Green and filled when the bed is taken, grey outline when it is free.
 * Two states, one colour each: an owner reads it in a glance.
 */
export function BedMeter({ total, occupied, className = '' }) {
  const beds = Number(total) || 0
  const used = Number(occupied) || 0
  if (beds <= 0) return null

  // a 20-bed dorm as 20 icons is a wall of noise: show ten and the remainder
  const shown = Math.min(beds, 10)

  return (
    <span
      className={`inline-flex items-center gap-[3px] ${className}`}
      role="img"
      aria-label={`${used} of ${beds} beds occupied`}
    >
      {Array.from({ length: shown }, (_, i) => (
        <BedSingle
          key={i}
          size={17}
          strokeWidth={2.1}
          aria-hidden="true"
          style={{ color: i < used ? '#2f7a4a' : '#c8d3c9' }}
        />
      ))}
      {beds > shown && (
        <span className="text-[14px] font-[650] tabular-nums text-[#7a857b]">+{beds - shown}</span>
      )}
    </span>
  )
}
