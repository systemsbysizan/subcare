import type { BillingCycle, Subscription } from '../types'

// Number of billing periods in one year.
// Weekly uses 52 (a simple, standard estimate).
const PERIODS_PER_YEAR: Record<BillingCycle, number> = {
  weekly: 52,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
}

// Round to 2 decimal places safely.
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

// Yearly cost = price x number of periods in a year.
export function toYearly(price: number, cycle: BillingCycle): number {
  return price * PERIODS_PER_YEAR[cycle]
}

// Monthly cost = yearly cost / 12.
export function toMonthly(price: number, cycle: BillingCycle): number {
  return toYearly(price, cycle) / 12
}

// Totals grouped by currency. We NEVER add different currencies together.
// Example result: { USD: 25.5, BDT: 1200 }
export type CurrencyTotals = Record<string, number>

export function sumByCurrency(
  subs: Subscription[],
  convert: (price: number, cycle: BillingCycle) => number,
): CurrencyTotals {
  const totals: CurrencyTotals = {}
  for (const sub of subs) {
    const amount = convert(sub.price, sub.billingCycle)
    totals[sub.currency] = (totals[sub.currency] ?? 0) + amount
  }
  for (const code of Object.keys(totals)) {
    totals[code] = round2(totals[code])
  }
  return totals
}

export function monthlyTotals(subs: Subscription[]): CurrencyTotals {
  return sumByCurrency(subs, toMonthly)
}

export function yearlyTotals(subs: Subscription[]): CurrencyTotals {
  return sumByCurrency(subs, toYearly)
}

// Format an amount with its currency, for example "$12.00" or "BDT 500.00".
export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
    }).format(amount)
  } catch {
    // Unknown currency code: fall back to a plain format.
    return `${currency} ${amount.toFixed(2)}`
  }
}