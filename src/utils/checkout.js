/**
 * The checkout dialog's arithmetic, kept apart from the JSX so it can be
 * tested on its own. The server is still the authority - these only decide
 * what the dialog shows and what it sends.
 */

export const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100

/**
 * How much of the unused rent goes back.
 * An empty box means "all of it"; a typed 0 means none of it.
 */
export function unusedRefundAmount(unused, typed) {
  const cap = round2(Math.max(0, Number(unused) || 0))
  if (typed === '' || typed === null || typed === undefined) return cap
  return round2(Math.min(Math.max(0, Number(typed) || 0), cap))
}

/** The part of what he owes that the deposit clears, when the box is ticked. */
export function depositForDues(due, depositHeld, useDeposit) {
  if (!useDeposit) return 0
  const owed = Math.max(0, Number(due) || 0)
  const held = Math.max(0, Number(depositHeld) || 0)
  return round2(Math.min(owed, held))
}

/** What the owner may still keep from the deposit: what the dues left behind. */
export function deductFromDeposit(typed, heldAfterDues) {
  const cap = Math.max(0, Number(heldAfterDues) || 0)
  return round2(Math.min(Math.max(0, Number(typed) || 0), cap))
}
