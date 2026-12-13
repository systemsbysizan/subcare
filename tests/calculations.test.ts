import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  monthlyTotals,
  round2,
  toMonthly,
  toYearly,
  yearlyTotals,
} from '../src/lib/money.ts'
import {
  addCycles,
  addDays,
  addMonths,
  daysBetween,
  daysInMonth,
  formatDate,
  isLeapYear,
  isValidISODate,
  nextOnOrAfter,
} from '../src/lib/dates.ts'

// A tiny helper that builds a fake subscription for the tests.
function sub(price: number, currency: string, billingCycle: string) {
  return { price, currency, billingCycle } as never
}

test('prices become yearly costs', () => {
  assert.equal(toYearly(2, 'weekly'), 104)
  assert.equal(toYearly(10, 'monthly'), 120)
  assert.equal(toYearly(30, 'quarterly'), 120)
  assert.equal(toYearly(120, 'yearly'), 120)
})

test('prices become monthly costs', () => {
  assert.equal(round2(toMonthly(5, 'weekly')), 21.67)
  assert.equal(toMonthly(15, 'monthly'), 15)
  assert.equal(toMonthly(30, 'quarterly'), 10)
  assert.equal(toMonthly(120, 'yearly'), 10)
})

test('round2 avoids floating point surprises', () => {
  assert.equal(round2(0.1 + 0.2), 0.3)
  assert.equal(round2(1.005), 1.01)
  assert.equal(round2(76.66666), 76.67)
})

test('different currencies are never added together', () => {
  const list = [
    sub(15, 'USD', 'monthly'),
    sub(5, 'USD', 'weekly'),
    sub(500, 'BDT', 'monthly'),
  ]
  assert.deepEqual(monthlyTotals(list), { USD: 36.67, BDT: 500 })
  assert.deepEqual(yearlyTotals(list), { USD: 440, BDT: 6000 })
})

test('leap years are detected', () => {
  assert.equal(isLeapYear(2024), true)
  assert.equal(isLeapYear(2025), false)
  assert.equal(isLeapYear(1900), false)
  assert.equal(isLeapYear(2000), true)
})

test('days in each month', () => {
  assert.equal(daysInMonth(2024, 2), 29)
  assert.equal(daysInMonth(2025, 2), 28)
  assert.equal(daysInMonth(2025, 4), 30)
  assert.equal(daysInMonth(2025, 12), 31)
})

test('adding months handles month ends and leap years', () => {
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29')
  assert.equal(addMonths('2025-01-31', 1), '2025-02-28')
  assert.equal(addMonths('2024-03-31', -1), '2024-02-29')
  assert.equal(addMonths('2025-12-15', 1), '2026-01-15')
  assert.equal(addMonths('2025-01-15', -1), '2024-12-15')
  assert.equal(addMonths('2024-02-29', 12), '2025-02-28')
  assert.equal(addMonths('2024-01-31', 13), '2025-02-28')
})

test('adding days crosses month and year borders', () => {
  assert.equal(addDays('2024-02-28', 1), '2024-02-29')
  assert.equal(addDays('2025-02-28', 1), '2025-03-01')
  assert.equal(addDays('2024-12-31', 1), '2025-01-01')
  assert.equal(addDays('2025-03-01', -1), '2025-02-28')
})

test('billing cycles count from the original date', () => {
  assert.equal(addCycles('2024-01-31', 'monthly', 1), '2024-02-29')
  assert.equal(addCycles('2024-01-31', 'monthly', 2), '2024-03-31')
  assert.equal(addCycles('2024-01-31', 'quarterly', 1), '2024-04-30')
  assert.equal(addCycles('2024-02-29', 'yearly', 1), '2025-02-28')
  assert.equal(addCycles('2024-02-29', 'yearly', 4), '2028-02-29')
  assert.equal(addCycles('2024-02-26', 'weekly', 1), '2024-03-04')
})

test('days between dates', () => {
  assert.equal(daysBetween('2024-02-28', '2024-03-01'), 2)
  assert.equal(daysBetween('2025-02-28', '2025-03-01'), 1)
  assert.equal(daysBetween('2024-03-01', '2024-02-28'), -2)
  assert.equal(daysBetween('2025-05-05', '2025-05-05'), 0)
})

test('date validation', () => {
  assert.equal(isValidISODate('2024-02-29'), true)
  assert.equal(isValidISODate('2025-02-29'), false)
  assert.equal(isValidISODate('2025-13-01'), false)
  assert.equal(isValidISODate('2025-04-31'), false)
  assert.equal(isValidISODate('abc'), false)
  assert.equal(isValidISODate('2025-1-1'), false)
})

test('next payment date', () => {
  assert.equal(nextOnOrAfter('2024-01-31', 'monthly', '2024-03-01'), '2024-03-31')
  assert.equal(nextOnOrAfter('2024-01-31', 'monthly', '2024-01-31'), '2024-01-31')
  assert.equal(nextOnOrAfter('2024-03-04', 'weekly', '2024-03-05'), '2024-03-11')
  assert.equal(nextOnOrAfter('2024-06-01', 'monthly', '2024-03-01'), '2024-06-01')
})

test('date display formats', () => {
  assert.equal(formatDate('2026-12-09', 'YYYY-MM-DD'), '2026-12-09')
  assert.equal(formatDate('2026-12-09', 'DD/MM/YYYY'), '09/12/2026')
  assert.equal(formatDate('2026-12-09', 'MM/DD/YYYY'), '12/09/2026')
})