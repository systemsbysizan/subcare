import { useState } from 'react'
import type { ReactNode } from 'react'
import type { AppData, Subscription } from '../types'
import { addCycles, addMonths, daysInMonth, todayISO } from '../lib/dates'
import { formatMoney, round2, toMonthly, toYearly } from '../lib/money'

interface Props {
  data: AppData
}

interface Row {
  label: string
  value: number
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

// How many billing cycles to look backward and forward from the saved date.
const LOOK = 800

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function Card({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      {note && <p className="mb-3 mt-1 text-xs text-slate-500">{note}</p>}
      {!note && <div className="mb-3" />}
      {children}
    </section>
  )
}

function BarChart({
  rows,
  currency,
  barClass,
  emptyText,
}: {
  rows: Row[]
  currency: string
  barClass: string
  emptyText: string
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">{emptyText}</p>
  }
  const max = Math.max(0, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((row, index) => (
        <li key={`${row.label}-${index}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-300">{row.label}</span>
            <span className="shrink-0 font-medium text-white">
              {formatMoney(row.value, currency)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-700/60">
            <div
              className={`h-2 rounded-full ${barClass}`}
              style={{ width: `${max > 0 ? (row.value / max) * 100 : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function CountBox({
  label,
  value,
  style,
}: {
  label: string
  value: number
  style: string
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-3">
      <p className={`text-2xl font-bold ${style}`}>{value}</p>
      <p className="text-xs text-slate-400">{label}</p>
    </div>
  )
}

export default function AnalyticsPage({ data }: Props) {
  const today = todayISO()
  const subs = data.subscriptions

  const active = subs.filter((s) => s.status === 'active')
  // Free trials cost nothing yet, so they are not counted in the money totals.
  const paying = active.filter((s) => !s.isTrial)
  const trialCount = active.length - paying.length
  const pausedCount = subs.filter((s) => s.status === 'paused').length
  const cancelledCount = subs.filter((s) => s.status === 'cancelled').length

  // Money is always shown for ONE currency at a time. Never mixed.
  const currencies = Array.from(new Set(paying.map((s) => s.currency))).sort()
  const [picked, setPicked] = useState('')
  const currency = currencies.includes(picked)
    ? picked
    : currencies[0] ?? data.settings.defaultCurrency
  const inCurrency = paying.filter((s) => s.currency === currency)

  const monthlyOf = (s: Subscription) => toMonthly(s.price, s.billingCycle)

  const monthlyTotal = round2(
    inCurrency.reduce((sum, s) => sum + monthlyOf(s), 0),
  )
  const yearlyTotal = round2(
    inCurrency.reduce((sum, s) => sum + toYearly(s.price, s.billingCycle), 0),
  )

  function groupMonthly(keyOf: (s: Subscription) => string): Row[] {
    const totals: Record<string, number> = {}
    for (const s of inCurrency) {
      const key = keyOf(s)
      totals[key] = (totals[key] ?? 0) + monthlyOf(s)
    }
    return Object.entries(totals)
      .map(([label, value]) => ({ label, value: round2(value) }))
      .sort((a, b) => b.value - a.value)
  }

  function projectName(id: string | null): string {
    return data.projects.find((p) => p.id === id)?.name ?? 'No project'
  }

  const byCategory = groupMonthly((s) => s.category)
  const byProject = groupMonthly((s) => projectName(s.projectId))

  const topFive: Row[] = [...inCurrency]
    .sort((a, b) => monthlyOf(b) - monthlyOf(a))
    .slice(0, 5)
    .map((s) => ({ label: s.name, value: round2(monthlyOf(s)) }))

  // Real scheduled payments for this month and the next 5 months.
  const firstOfMonth = `${today.slice(0, 7)}-01`
  const months = Array.from({ length: 6 }, (_, i) => addMonths(firstOfMonth, i))
  const rangeStart = months[0]
  const lastMonth = months[5]
  const rangeEnd = `${lastMonth.slice(0, 7)}-${pad(
    daysInMonth(Number(lastMonth.slice(0, 4)), Number(lastMonth.slice(5, 7))),
  )}`

  const monthTotals: Record<string, number> = {}
  for (const m of months) monthTotals[m.slice(0, 7)] = 0
  for (const sub of inCurrency) {
    for (let i = -LOOK; i <= LOOK; i++) {
      const date = addCycles(sub.nextPaymentDate, sub.billingCycle, i)
      if (date > rangeEnd) break
      if (date >= rangeStart && date >= sub.startDate) {
        monthTotals[date.slice(0, 7)] += sub.price
      }
    }
  }
  const monthRows: Row[] = months.map((m) => ({
    label: `${MONTH_NAMES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`,
    value: round2(monthTotals[m.slice(0, 7)]),
  }))

  const hasMoney = inCurrency.length > 0

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-sm text-slate-400">
          Where your subscription money goes
        </p>
      </div>

      {currencies.length > 1 && (
        <div>
          <label
            htmlFor="a-currency"
            className="mb-1 block text-sm font-medium text-slate-300"
          >
            Show amounts in
          </label>
          <select
            id="a-currency"
            value={currency}
            onChange={(e) => setPicked(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-base text-white"
          >
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Different currencies are never added together.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4">
          <p className="text-xs text-slate-400">Monthly spending</p>
          <p className="mt-1 text-xl font-bold text-white">
            {formatMoney(monthlyTotal, currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4">
          <p className="text-xs text-slate-400">Yearly projection</p>
          <p className="mt-1 text-xl font-bold text-white">
            {formatMoney(yearlyTotal, currency)}
          </p>
        </div>
      </div>

      <Card title="Subscription status">
        <div className="grid grid-cols-2 gap-3">
          <CountBox
            label="Active (paying)"
            value={paying.length}
            style="text-emerald-300"
          />
          <CountBox label="Free trial" value={trialCount} style="text-sky-300" />
          <CountBox label="Paused" value={pausedCount} style="text-amber-300" />
          <CountBox
            label="Cancelled"
            value={cancelledCount}
            style="text-slate-300"
          />
        </div>
      </Card>

      {!hasMoney ? (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-6 text-center">
          <p className="text-slate-300">
            No active paying subscriptions yet. Add one to see your spending
            analysis.
          </p>
        </div>
      ) : (
        <>
          <Card
            title="Payments in the next 6 months"
            note="Actual scheduled charges based on each billing date. This month includes days that already passed."
          >
            <BarChart
              rows={monthRows}
              currency={currency}
              barClass="bg-indigo-400"
              emptyText="No payments."
            />
          </Card>

          <Card title="By category" note="Monthly equivalent cost">
            <BarChart
              rows={byCategory}
              currency={currency}
              barClass="bg-purple-400"
              emptyText="No data."
            />
          </Card>

          <Card title="By project" note="Monthly equivalent cost">
            <BarChart
              rows={byProject}
              currency={currency}
              barClass="bg-sky-400"
              emptyText="No data."
            />
          </Card>

          <Card title="Most expensive subscriptions" note="Top 5, monthly equivalent">
            <BarChart
              rows={topFive}
              currency={currency}
              barClass="bg-emerald-400"
              emptyText="No data."
            />
          </Card>
        </>
      )}

      <p className="text-xs text-slate-500">
        Only active, paying subscriptions are counted. Paused, cancelled and
        free-trial ones are left out. Weekly prices use 52 weeks per year. These
        are estimates, not a record of past payments.
      </p>
    </div>
  )
}