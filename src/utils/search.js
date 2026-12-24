/**
 * Find a resident by a name or number that is close enough.
 *
 * Exact substring first, then a small edit distance per word, so "anll" still
 * finds "Anil" and "9848" still finds the phone number.
 */
export function fuzzyMatch(haystack, query) {
  const q = (query || '').trim().toLowerCase()
  if (!q) return true
  const text = (haystack || '').toLowerCase()
  if (text.includes(q)) return true

  // a partial phone number, whatever spacing it was typed with
  const digits = q.replace(/\D/g, '')
  if (digits.length >= 3 && text.replace(/\D/g, '').includes(digits)) return true

  const allowed = q.length <= 4 ? 1 : 2
  return text
    .split(/[\s,·]+/)
    .filter(Boolean)
    .some((word) => word.startsWith(q) || distance(word, q) <= allowed)
}

/** Levenshtein distance, capped - the strings here are short. */
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    previous = current
  }
  return previous[b.length]
}
