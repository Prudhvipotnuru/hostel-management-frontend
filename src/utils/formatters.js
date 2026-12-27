// Locale-aware money and date formatting.
// The active locale is pushed in by LanguageProvider so existing call sites
// keep their simple signatures.

let currentLocale = 'en-IN'
const moneyCache = new Map()
const dateCache = new Map()

export function setFormatterLocale(locale) {
  currentLocale = locale || 'en-IN'
}

function moneyFormatter(locale) {
  if (!moneyCache.has(locale)) {
    moneyCache.set(
      locale,
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      }),
    )
  }
  return moneyCache.get(locale)
}

function dateFormatter(locale) {
  if (!dateCache.has(locale)) {
    dateCache.set(
      locale,
      new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      }),
    )
  }
  return dateCache.get(locale)
}

export const formatMoney = (value) =>
  moneyFormatter(currentLocale).format(Number(value || 0))

export function formatDate(value) {
  if (!value) return '-'
  return dateFormatter(currentLocale).format(new Date(value))
}

/**
 * A rent period runs up to, not including, its end date, so the last day it
 * covers is the day before. Every period label in the app shows that day.
 */
export function lastDayOf(periodEnd) {
  if (!periodEnd) return periodEnd
  const date = new Date(periodEnd)
  date.setDate(date.getDate() - 1)
  return date
}

/** "18 Dec 2026 - 26 Dec 2026" for a period that ends on the 27th. */
export function formatPeriod(start, end) {
  if (!start || !end) return '-'
  return `${formatDate(start)} – ${formatDate(lastDayOf(end))}`
}

export function formatLongDate(value) {
  return new Intl.DateTimeFormat(currentLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(value)
}
