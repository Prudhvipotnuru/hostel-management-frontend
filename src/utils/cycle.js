/** The rent cycle in plain words, and the ordinal it needs. */

export function ordinal(n) {
  const number = Number(n) || 1
  const teen = number % 100 >= 11 && number % 100 <= 13
  return `${number}${teen ? 'th' : (['th', 'st', 'nd', 'rd'][number % 10] ?? 'th')}`
}

/**
 * "Monthly · 26th", "Monthly · 1st", "Daily stay".
 * @param resident a row from GET /residents
 * @param t          the translation lookup
 */
export function cycleLabel(resident, t) {
  if (resident.billingMode === 'DAILY') return t('res.dailyStay')
  const day = Number(resident.cycleDay) || 1
  if (resident.billingMethod === 'FIRST_OF_MONTH') return t('res.cycleFirst')
  if (resident.billingMethod === 'CUSTOM_DAY') return t('res.cycleEvery').replace('{day}', ordinal(day))
  return t('res.cycleJoining').replace('{day}', ordinal(day))
}
