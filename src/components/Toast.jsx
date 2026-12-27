import { useEffect } from 'react'
import { Check } from 'lucide-react'

/** A short confirmation popup that fades itself out. */
export default function Toast({ message, onDone, duration = 3200 }) {
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => onDone?.(), duration)
    return () => clearTimeout(id)
  }, [message, onDone, duration])

  if (!message) return null
  return (
    <div
      role="status"
      className="fixed left-1/2 bottom-8 -translate-x-1/2 z-[60] flex items-center gap-2.5 rounded-[12px] bg-[#1f4a33] text-[#f2f9f3] px-4 py-3 text-[16px] font-[650] shadow-[0_14px_40px_rgba(14,_38,_24,_0.35)] max-mobile:bottom-[92px]"
    >
      <Check size={18} strokeWidth={2.4} aria-hidden="true" />
      {message}
    </div>
  )
}
