/**
 * The bill maths behind the check-in preview, kept out of the component so it
 * can be tested on its own: `node --test`.
 */

export function isoDay(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function shortDay(iso) {
  if (!iso) return ''
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function periodRange(from, to) {
  if (!from || !to) return ''
  // `to` is the day the next period starts, so the last day billed is the day before
  const last = new Date(`${to}T00:00:00`)
  last.setDate(last.getDate() - 1)
  return `${shortDay(from)} – ${shortDay(isoDay(last))}`
}

export function billFor(form, method, cycleDay) {
  const start = form.billingStartOn || form.joinedOn
  const monthly = Number(form.monthlyRent) || 0
  const rate = Number(form.dailyRate) || 0
  if (!start || !monthly) return null

  const s = new Date(`${start}T00:00:00`)
  const day = method === 'FIRST_OF_MONTH' ? 1 : method === 'CUSTOM_DAY' ? cycleDay : s.getDate()
  const dayOf = (y, m) => Math.min(day, new Date(y, m + 1, 0).getDate())
  let y = s.getFullYear()
  let m = s.getMonth()
  let boundary = new Date(y, m, dayOf(y, m))
  if (boundary < s) {
    m += 1
    if (m > 11) { m = 0; y += 1 }
    boundary = new Date(y, m, dayOf(y, m))
  }
  const days = Math.round((boundary - s) / 86400000)
  // the first full cycle starts where the proration ends and runs one month
  const monthEnd = new Date(boundary.getFullYear(), boundary.getMonth() + 1,
    dayOf(boundary.getFullYear(), boundary.getMonth() + 1))
  return {
    method,
    days,
    boundary: isoDay(boundary),
    from: start,
    to: isoDay(boundary),
    monthFrom: isoDay(boundary),
    monthTo: isoDay(monthEnd),
    proration: days > 0 ? +(days * rate).toFixed(2) : 0,
    monthly,
  }
}
