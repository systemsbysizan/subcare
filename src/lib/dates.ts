import type { BillingCycle, DateFormat } from '../types'

const MS_PER_DAY = 86_400_000

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

// month is 1 to 12
export function daysInMonth(year: number, month: number): number {
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (month === 2 && isLeapYear(year)) return 29
  return days[month - 1]
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

function parseISO(value: string): { y: number; m: number; d: number } {
  const [y, m, d] = value.split('-').map(Number)
  return { y, m, d }
}

// Checks the text looks like YYYY-MM-DD and is a real calendar date.
export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const { y, m, d } = parseISO(value)
  if (m < 1 || m > 12) return false
  return d >= 1 && d <= daysInMonth(y, m)
}

// Today's date on the user's phone, as YYYY-MM-DD.
export function todayISO(): string {
  const now = new Date()
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

// Add (or subtract) days. UTC is used so daylight saving never shifts the date.
export function addDays(iso: string, days: number): string {
  const { y, m, d } = parseISO(iso)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return toISO(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

// Add months. If the day does not exist in the new month,
// use the last day of that month (Jan 31 + 1 month = Feb 28 or 29).
export function addMonths(iso: string, months: number): string {
  const { y, m, d } = parseISO(iso)
  const total = y * 12 + (m - 1) + months
  const newYear = Math.floor(total / 12)
  const newMonth = (((total % 12) + 12) % 12) + 1
  const newDay = Math.min(d, daysInMonth(newYear, newMonth))
  return toISO(newYear, newMonth, newDay)
}

// Move a date forward by `count` billing cycles.
export function addCycles(iso: string, cycle: BillingCycle, count: number): string {
  switch (cycle) {
    case 'weekly':
      return addDays(iso, 7 * count)
    case 'monthly':
      return addMonths(iso, count)
    case 'quarterly':
      return addMonths(iso, 3 * count)
    case 'yearly':
      return addMonths(iso, 12 * count)
  }
}

// Whole days from date a to date b (negative if b is earlier).
export function daysBetween(a: string, b: string): number {
  const pa = parseISO(a)
  const pb = parseISO(b)
  const ta = Date.UTC(pa.y, pa.m - 1, pa.d)
  const tb = Date.UTC(pb.y, pb.m - 1, pb.d)
  return Math.round((tb - ta) / MS_PER_DAY)
}

// First payment date that is today or later, counted from the original date.
// Counting from the original date (not from the previous result) avoids drift:
// a subscription that started on Jan 31 stays on the 31st when the month allows.
export function nextOnOrAfter(anchor: string, cycle: BillingCycle, from: string): string {
  for (let i = 0; i < 5000; i++) {
    const candidate = addCycles(anchor, cycle, i)
    if (candidate >= from) return candidate
  }
  return anchor
}

// Show a date in the format chosen in Settings.
export function formatDate(iso: string, format: DateFormat): string {
  const { y, m, d } = parseISO(iso)
  if (format === 'DD/MM/YYYY') return `${pad(d)}/${pad(m)}/${y}`
  if (format === 'MM/DD/YYYY') return `${pad(m)}/${pad(d)}/${y}`
  return toISO(y, m, d)
}