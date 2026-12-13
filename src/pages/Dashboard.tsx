import {
  Bell,
  CalendarDays,
  Clock,
  Hourglass,
  Layers,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'
import ServiceLogo from '../components/ServiceLogo'
import type { AppData, BillingCycle, Subscription } from '../types'
import {
  formatMoney,
  monthlyTotals,
  round2,
  toMonthly,
  yearlyTotals,
} from '../lib/money'
import type { CurrencyTotals } from '../lib/money'
import {
  addCycles,
  addMonths,
  daysBetween,
  daysInMonth,
  formatDate,
  nextOnOrAfter,
  todayISO,
} from '../lib/dates'

interface Props {
  data: AppData
  showLogos?: boolean
}

const CYCLE_LABEL: Record<BillingCycle, string> = {
  weekly: 'week',
  monthly: 'month',
  quarterly: 'quarter',
  yearly: 'year',
}

const STATUS_STYLE: Record<Subscription['status'], string> = {
  active: 'bg-emerald-500/20 text-emerald-300',
  paused: 'bg-amber-500/20 text-amber-300',
  cancelled: 'bg-slate-600/40 text-slate-300',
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

function daysLabel(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

// Shows one line per currency. Different currencies are never added together.
function Totals({
  totals,
  fallbackCurrency,
}: {
  totals: CurrencyTotals
  fallbackCurrency: string
}) {
  const entries = Object.entries(totals)
  if (entries.length === 0) {
    return (
      <p className="text-3xl font-bold text-white">
        {formatMoney(0, fallbackCurrency)}
      </p>
    )
  }
  return (
    <div className="space-y-1">
      {entries.map(([currency, amount]) => (
        <p key={currency} className="text-3xl font-bold text-white">
          {formatMoney(amount, currency)}
        </p>
      ))}
    </div>
  )
}

function StatCard({
  icon,
  label,
  iconStyle,
  children,
}: {
  icon: ReactNode
  label: string
  iconStyle: string
  children: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className={`rounded-xl p-2 ${iconStyle}`}>{icon}</span>
        <span className="text-sm font-medium text-slate-300">{label}</span>
      </div>
      {children}
    </div>
  )
}

function ListCard({
  icon,
  title,
  iconStyle,
  emptyText,
  isEmpty,
  children,
}: {
  icon: ReactNode
  title: string
  iconStyle: string
  emptyText: string
  isEmpty: boolean
  children: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className={`rounded-xl p-2 ${iconStyle}`}>{icon}</span>
        <span className="text-sm font-medium text-slate-300">{title}</span>
      </div>
      {isEmpty ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-700/60">{children}</ul>
      )}
    </div>
  )
}

function Row({
  name,
  detail,
  when,
  urgent,
  showLogos,
}: {
  name: string
  detail: string
  when: string
  urgent: boolean
  showLogos: boolean
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <ServiceLogo name={name} size={36} enabled={showLogos} />
        <div className="min-w-0">
          <p className="truncate font-medium text-white">{name}</p>
          <p className="text-sm text-slate-400">{detail}</p>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
          urgent
            ? 'bg-amber-500/20 text-amber-300'
            : 'bg-indigo-500/20 text-indigo-300'
        }`}
      >
        {when}
      </span>
    </li>
  )
}

export default function Dashboard({ data, showLogos = true }: Props) {
  const defaultCurrency = data.settings.defaultCurrency
  const dateFormat = data.settings.dateFormat
  const today = todayISO()

  // Only active subscriptions count. A free trial costs nothing yet,
  // so trials are left out of the spending totals.
  const active = data.subscriptions.filter((s) => s.status === 'active')
  const paying = active.filter((s) => !s.isTrial)
  const trials = active.filter((s) => s.isTrial)

  // Payments in the next 30 days. If a saved date is already in the past,
  // it is moved forward by whole billing cycles to the next real payment.
  const upcoming = paying
    .map((sub) => {
      const date = nextOnOrAfter(sub.nextPaymentDate, sub.billingCycle, today)
      return { sub, date, days: daysBetween(today, date) }
    })
    .filter((item) => item.days <= 30)
    .sort((a, b) => a.days - b.days)

  // Payments due within 7 days, with a separate total for each currency.
  const dueSoon = upcoming.filter((item) => item.days <= 7)
  const dueTotals: CurrencyTotals = {}
  for (const { sub } of dueSoon) {
    dueTotals[sub.currency] = round2((dueTotals[sub.currency] ?? 0) + sub.price)
  }

  // Free trials that end within the next 7 days.
  const endingTrials = trials
    .flatMap((sub) =>
      sub.trialEndDate
        ? [{ sub, date: sub.trialEndDate, days: daysBetween(today, sub.trialEndDate) }]
        : [],
    )
    .filter((item) => item.days >= 0 && item.days <= 7)
    .sort((a, b) => a.days - b.days)

  // Charts show ONE currency: the default one if it is in use, else the first.
  const payingCurrencies = Array.from(new Set(paying.map((s) => s.currency))).sort()
  const chartCurrency = payingCurrencies.includes(defaultCurrency)
    ? defaultCurrency
    : payingCurrencies[0] ?? defaultCurrency
  const inChart = paying.filter((s) => s.currency === chartCurrency)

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
  for (const sub of inChart) {
    for (let i = -LOOK; i <= LOOK; i++) {
      const date = addCycles(sub.nextPaymentDate, sub.billingCycle, i)
      if (date > rangeEnd) break
      if (date >= rangeStart && date >= sub.startDate) {
        monthTotals[date.slice(0, 7)] += sub.price
      }
    }
  }
  const monthRows = months.map((m) => ({
    key: m.slice(0, 7),
    label: MONTH_NAMES[Number(m.slice(5, 7)) - 1],
    value: round2(monthTotals[m.slice(0, 7)]),
  }))
  const chartMax = Math.max(0, ...monthRows.map((r) => r.value))

  // The three biggest categories by monthly cost.
  const categoryTotals: Record<string, number> = {}
  for (const s of inChart) {
    categoryTotals[s.category] =
      (categoryTotals[s.category] ?? 0) + toMonthly(s.price, s.billingCycle)
  }
  const topCategories = Object.entries(categoryTotals)
    .map(([label, value]) => ({ label, value: round2(value) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
  const categoryMax = Math.max(0, ...topCategories.map((c) => c.value))

  // The last three subscriptions in the list, newest first.
  const recent = data.subscriptions.slice(-3).reverse()

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">SubCare</h1>
        <p className="text-sm text-slate-400">Your subscription overview</p>
      </div>

      <StatCard
        icon={<Wallet size={20} />}
        label="Monthly spending"
        iconStyle="bg-indigo-500/20 text-indigo-300"
      >
        <Totals totals={monthlyTotals(paying)} fallbackCurrency={defaultCurrency} />
      </StatCard>

      <StatCard
        icon={<CalendarDays size={20} />}
        label="Yearly spending"
        iconStyle="bg-purple-500/20 text-purple-300"
      >
        <Totals totals={yearlyTotals(paying)} fallbackCurrency={defaultCurrency} />
      </StatCard>

      <StatCard
        icon={<Layers size={20} />}
        label="Active subscriptions"
        iconStyle="bg-sky-500/20 text-sky-300"
      >
        <p className="text-3xl font-bold text-white">{active.length}</p>
        {trials.length > 0 && (
          <p className="mt-1 text-sm text-slate-400">
            Includes {trials.length} free trial{trials.length > 1 ? 's' : ''}
          </p>
        )}
      </StatCard>

      <StatCard
        icon={<Clock size={20} />}
        label="Due in the next 7 days"
        iconStyle="bg-amber-500/20 text-amber-300"
      >
        {dueSoon.length === 0 ? (
          <p className="text-sm text-slate-500">
            No payments due in the next 7 days.
          </p>
        ) : (
          <>
            <p className="text-3xl font-bold text-white">
              {dueSoon.length} payment{dueSoon.length > 1 ? 's' : ''}
            </p>
            <div className="mt-1 space-y-0.5">
              {Object.entries(dueTotals).map(([currency, amount]) => (
                <p key={currency} className="text-sm text-slate-400">
                  {formatMoney(amount, currency)} in total
                </p>
              ))}
            </div>
          </>
        )}
      </StatCard>

      <ListCard
        icon={<Hourglass size={20} />}
        title="Free trials ending soon"
        iconStyle="bg-amber-500/20 text-amber-300"
        isEmpty={endingTrials.length === 0}
        emptyText="No free trials ending in the next 7 days."
      >
        {endingTrials.map(({ sub, date, days }) => (
          <Row
            key={sub.id}
            name={sub.name}
            detail={`Trial ends ${formatDate(date, dateFormat)}`}
            when={daysLabel(days)}
            urgent
            showLogos={showLogos}
          />
        ))}
      </ListCard>

      <ListCard
        icon={<Bell size={20} />}
        title="Upcoming payments (30 days)"
        iconStyle="bg-indigo-500/20 text-indigo-300"
        isEmpty={upcoming.length === 0}
        emptyText="No payments due in the next 30 days."
      >
        {upcoming.map(({ sub, date, days }) => (
          <Row
            key={sub.id}
            name={sub.name}
            detail={`${formatMoney(sub.price, sub.currency)} / ${
              CYCLE_LABEL[sub.billingCycle]
            } · ${formatDate(date, dateFormat)}`}
            when={daysLabel(days)}
            urgent={days <= 3}
            showLogos={showLogos}
          />
        ))}
      </ListCard>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
        <h2 className="text-sm font-medium text-slate-300">
          Spending overview (6 months)
        </h2>
        <p className="mb-4 mt-1 text-xs text-slate-500">
          Scheduled payments per month in {chartCurrency}
          {payingCurrencies.length > 1
            ? '. Use the Analytics tab to see other currencies.'
            : '.'}
        </p>
        {chartMax === 0 ? (
          <p className="text-sm text-slate-500">No payments to show yet.</p>
        ) : (
          <div>
            <div className="flex gap-2">
              {monthRows.map((row) => (
                <span
                  key={row.key}
                  className="flex-1 pb-1 text-center text-[10px] text-slate-400"
                >
                  {row.value > 0 ? formatMoney(row.value, chartCurrency) : ''}
                </span>
              ))}
            </div>
            <div className="flex h-28 items-end gap-2">
              {monthRows.map((row) => (
                <div key={row.key} className="flex h-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-indigo-400"
                    style={{
                      height: `${(row.value / chartMax) * 100}%`,
                      minHeight: row.value > 0 ? 4 : 0,
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-2">
              {monthRows.map((row) => (
                <span
                  key={row.key}
                  className="flex-1 text-center text-xs text-slate-400"
                >
                  {row.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
        <h2 className="text-sm font-medium text-slate-300">Top categories</h2>
        <p className="mb-4 mt-1 text-xs text-slate-500">
          Monthly cost in {chartCurrency}
        </p>
        {topCategories.length === 0 ? (
          <p className="text-sm text-slate-500">No data yet.</p>
        ) : (
          <ul className="space-y-3">
            {topCategories.map((row) => (
              <li key={row.label}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-slate-300">{row.label}</span>
                  <span className="shrink-0 font-medium text-white">
                    {formatMoney(row.value, chartCurrency)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-700/60">
                  <div
                    className="h-2 rounded-full bg-purple-400"
                    style={{
                      width: `${categoryMax > 0 ? (row.value / categoryMax) * 100 : 0}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
        <h2 className="mb-3 text-sm font-medium text-slate-300">
          Recently added
        </h2>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500">
            No subscriptions yet. Tap the + button to create your first one.
          </p>
        ) : (
          <ul className="divide-y divide-slate-700/60">
            {recent.map((sub) => (
              <li key={sub.id} className="flex items-center gap-3 py-3">
                <ServiceLogo name={sub.name} enabled={showLogos} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">{sub.name}</p>
                  <p className="text-sm text-slate-400">
                    {formatMoney(sub.price, sub.currency)} /{' '}
                    {CYCLE_LABEL[sub.billingCycle]}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[sub.status]}`}
                >
                  {sub.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Estimates only. Free trials are not counted until they start charging.
        Weekly prices use 52 weeks per year.
      </p>
    </div>
  )
}