import test from 'node:test'
import assert from 'node:assert/strict'
import { unusedRefundAmount, depositForDues, deductFromDeposit, round2 } from './checkout.js'

test('an empty refund box means all of the unused rent', () => {
  assert.equal(unusedRefundAmount(500, ''), 500)
  assert.equal(unusedRefundAmount(500, null), 500)
  assert.equal(unusedRefundAmount(500, undefined), 500)
})

test('a typed 0 refunds nothing, and a big number is capped at the unused rent', () => {
  assert.equal(unusedRefundAmount(500, '0'), 0)
  assert.equal(unusedRefundAmount(500, '200'), 200)
  assert.equal(unusedRefundAmount(500, '9999'), 500)
  assert.equal(unusedRefundAmount(500, '-50'), 0)
})

test('the deposit clears dues only when the box is ticked, and never more than it holds', () => {
  assert.equal(depositForDues(1800, 1000, true), 1000)
  assert.equal(depositForDues(600, 1000, true), 600)
  assert.equal(depositForDues(1800, 1000, false), 0)
  assert.equal(depositForDues(0, 1000, true), 0)
  assert.equal(depositForDues(1800, 0, true), 0)
})

test('a deduction cannot exceed what the deposit still holds', () => {
  assert.equal(deductFromDeposit('500', 800), 500)
  assert.equal(deductFromDeposit('900', 800), 800)
  assert.equal(deductFromDeposit('', 800), 0)
  assert.equal(deductFromDeposit('100', 0), 0)
})

test('money is rounded to paise, never to floating point noise', () => {
  assert.equal(round2(0.1 + 0.2), 0.3)
  assert.equal(round2(216.66666), 216.67)
  assert.equal(round2(undefined), 0)
})
