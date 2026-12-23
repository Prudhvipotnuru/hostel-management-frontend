/**
 * Builds a WhatsApp "click to chat" link with the message pre-filled.
 *
 * Nothing is sent automatically: the owner presses send in WhatsApp. That keeps
 * it free, needs no Business API, and leaves the judgement about who to chase
 * with the person who knows the resident.
 */
export function waNumber(raw) {
  if (!raw) return null
  const digits = String(raw).replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`
  if (digits.length === 12 && digits.startsWith('91')) return digits
  return null
}

export function waLink(phone, message) {
  const number = waNumber(phone)
  if (!number || !message) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}
