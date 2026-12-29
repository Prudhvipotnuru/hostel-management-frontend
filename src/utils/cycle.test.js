import test from 'node:test'
import assert from 'node:assert/strict'
import { cycleLabel, ordinal } from './cycle.js'

const t = (key) => ({
  'res.dailyStay': 'Daily stay',
  'res.cycleFirst': 'Monthly · 1st',
  'res.cycleEvery': 'Monthly · {day}',
  'res.cycleJoining': 'Monthly · {day} (joined)',
})[key]

test('ordinals read the way a person writes them', () => {
  assert.equal(ordinal(1), '1st')
  assert.equal(ordinal(2), '2nd')
  assert.equal(ordinal(3), '3rd')
  assert.equal(ordinal(4), '4th')
  assert.equal(ordinal(11), '11th')
  assert.equal(ordinal(12), '12th')
  assert.equal(ordinal(13), '13th')
  assert.equal(ordinal(21), '21st')
  assert.equal(ordinal(22), '22nd')
  assert.equal(ordinal(31), '31st')
})

test('the cycle column reads in plain words', () => {
  assert.equal(cycleLabel({ billingMode: 'DAILY' }, t), 'Daily stay')
  assert.equal(cycleLabel({ billingMethod: 'FIRST_OF_MONTH', cycleDay: 1 }, t), 'Monthly · 1st')
  assert.equal(cycleLabel({ billingMethod: 'CUSTOM_DAY', cycleDay: 26 }, t), 'Monthly · 26th')
  assert.equal(cycleLabel({ billingMethod: 'JOINING_DATE', cycleDay: 18 }, t), 'Monthly · 18th (joined)')
})

test('a missing cycle day still shows a sensible day', () => {
  assert.equal(cycleLabel({ billingMethod: 'CUSTOM_DAY' }, t), 'Monthly · 1st')
})
