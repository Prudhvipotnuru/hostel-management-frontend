import test from 'node:test'
import assert from 'node:assert/strict'
import { billFor, periodRange } from './billing.js'

/**
 * The first bill, date by date. Run with `npm test` (node --test).
 * Each case: joinedOn, billing method, cycle day, expected proration days,
 * the range it prints, and the first full month's range.
 */
const cases = [
  ['2025-12-26', 'CUSTOM_DAY', 6, 11, '26 Dec – 5 Jan', '6 Jan – 5 Feb'],
  ['2025-12-25', 'FIRST_OF_MONTH', 1, 7, '25 Dec – 31 Dec', '1 Jan – 31 Jan'],
  ['2026-01-01', 'FIRST_OF_MONTH', 1, 0, '', '1 Jan – 31 Jan'],
  ['2026-01-31', 'FIRST_OF_MONTH', 1, 1, '31 Jan – 31 Jan', '1 Feb – 28 Feb'],
  ['2024-02-01', 'FIRST_OF_MONTH', 1, 0, '', '1 Feb – 29 Feb'],
  ['2024-01-31', 'FIRST_OF_MONTH', 1, 1, '31 Jan – 31 Jan', '1 Feb – 29 Feb'],
  ['2025-12-31', 'CUSTOM_DAY', 31, 0, '', '31 Dec – 30 Jan'],
  ['2025-12-30', 'CUSTOM_DAY', 31, 1, '30 Dec – 30 Dec', '31 Dec – 30 Jan'],
  ['2026-02-10', 'CUSTOM_DAY', 31, 18, '10 Feb – 27 Feb', '28 Feb – 30 Mar'],
  ['2026-12-26', 'JOINING_DATE', 26, 0, '', '26 Dec – 25 Jan'],
  ['2026-01-05', 'CUSTOM_DAY', 6, 1, '5 Jan – 5 Jan', '6 Jan – 5 Feb'],
]

for (const [joinedOn, billingMethod, cycleDay, days, range, monthRange] of cases) {
  test(`${joinedOn} ${billingMethod}(${cycleDay}) → ${days} days, ${monthRange}`, () => {
    const form = { joinedOn, billingStartOn: joinedOn, billingMethod, cycleDay, monthlyRent: 6000, dailyRate: 200 }
    const bill = billFor(form, billingMethod, cycleDay)

    assert.equal(bill.days, days)
    assert.equal(bill.days > 0 ? periodRange(bill.from, bill.to) : '', range)
    assert.equal(periodRange(bill.monthFrom, bill.monthTo), monthRange)

    // the day count must match the range it prints
    const span = Math.round(
      (new Date(`${bill.to}T00:00:00`) - new Date(`${bill.from}T00:00:00`)) / 86400000,
    )
    assert.equal(span, bill.days)
  })
}

test('proration is monthly / 30 x days', () => {
  const form = { joinedOn: '2025-12-25', billingStartOn: '2025-12-25', billingMethod: 'FIRST_OF_MONTH',
    cycleDay: 1, monthlyRent: 5500, dailyRate: 183.33 }
  const bill = billFor(form, 'FIRST_OF_MONTH', 1)
  assert.equal(bill.days, 7)
  assert.equal(bill.proration, 1283.31)
  assert.equal(bill.monthly, 5500)
})

test('no monthly rent means no bill', () => {
  const form = { joinedOn: '2025-12-25', billingStartOn: '2025-12-25', billingMethod: 'FIRST_OF_MONTH',
    cycleDay: 1, monthlyRent: '', dailyRate: '' }
  assert.equal(billFor(form, 'FIRST_OF_MONTH', 1), null)
})
