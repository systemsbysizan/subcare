import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { AppData, BillingCycle, Subscription } from '../types'
import {
  addCycles,
  addDays,
  daysBetween,
  daysInMonth,
  formatDate,
  todayISO,
} from '../lib/dates'
import { formatMoney } from '../lib/money'

interface Props {
  data: AppData
}

interface CalEvent {
  date: string
  sub: Subscription
  kind: 'payment' | 'trial'
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const CYCLE_LABEL: Record<BillingCycle, string> = {
  weekly: 'week',
  monthly: 'month',
  quarterly: 'quarter',
  yearly: 'year',
}

// How many billing cycles to look backward and forward from the saved date.
const LOOK = 800

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

// All payment and free-trial-end dates between two dates (both included).
// Only active subscriptions count. A trial shows only its end date.
function eventsBetween(subs: Subscription[], from: string, to: string): CalEvent[] {
  const events: CalEvent[] = []
  for (const sub of subs) {
    if (sub.status !== 'active') continue
    if (sub.isTrial) {
      const end = sub.trialEndDate
      if (end && end >= from && end <= to) {
        events.push({ date: end, sub, kind: 'trial' })
      }
      continue
    }
    for (let i = -LOOK; i <= LOOK; i++) {
      const date = addCycles(sub.nextPaymentDate, sub.billingCycle, i)
      if (date > to) break
      if (date >= from && date >= sub.startDate) {
        events.push({ date, sub, kind: 'payment' })
      }
    }
  }
  return events.sort(
    (a, b) => a.date.localeCompare(b.date) || a.sub.name.localeCompare(b.sub.name),
  )
}

function daysLabel(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

function EventRow({
  event,
  dateFormat,
  showWhen,
  today,
}: {
  event: CalEvent
  dateFormat: AppData['settings']['dateFormat']
  showWhen: boolean
  today: string
}) {
  const { sub, kind, date } = event
  const detail =
    kind === 'trial'
      ? `Free trial ends ${formatDate(date, dateFormat)}`
      : `${formatMoney(sub.price, sub.currency)} / ${CYCLE_LABEL[sub.billingCycle]}${
          showWhen ? ` · ${formatDate(date, dateFormat)}` : ''
        }`
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`h-3 w-3 shrink-0 rounded-full ${
            kind === 'trial' ? 'bg-amber-400' : 'bg-indigo-400'
          }`}
        />
        <div className="min-w-0">
          <p className="truncate font-medium text-white">{sub.name}</p>
          <p className="text-sm text-slate-400">{detail}</p>
        </div>
      </div>
      {showWhen && (
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
            kind === 'trial'
              ? 'bg-amber-500/20 text-amber-300'
              : 'bg-indigo-500/20 text-indigo-300'
          }`}
        >
          {daysLabel(daysBetween(today, date))}
        </span>
      )}
    </li>
  )
}

export default function CalendarPage({ data }: Props) {
  const today = todayISO()
  const dateFormat = data.settings.dateFormat

  const [view, setView] = useState(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
  }))
  const [selected, setSelected] = useState<string | null>(today)

  const { year, month } = view
  const monthStart = `${year}-${pad(month)}-01`
  const monthEnd = `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`

  function shiftMonth(delta: number) {
    setView((v) => {
      const total = v.year * 12 + (v.month - 1) + delta
      return { year: Math.floor(total / 12), month: (total % 12) + 1 }
    })
    setSelected(null)
  }

  function goToday() {
    setView({
      year: Number(today.slice(0, 4)),
      month: Number(today.slice(5, 7)),
    })
    setSelected(today)
  }

  const monthEvents = eventsBetween(data.subscriptions, monthStart, monthEnd)
  const byDate: Record<string, CalEvent[]> = {}
  for (const event of monthEvents) {
    ;(byDate[event.date] ??= []).push(event)
  }

  // Empty cells before day 1 so the dates line up with the weekday names.
  const leadingBlanks = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const cells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1),
  ]

  const upcoming = eventsBetween(data.subscriptions, today, addDays(today, 30))
  const selectedEvents = selected ? byDate[selected] ?? [] : []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Calendar</h1>
        <p className="text-sm text-slate-400">
          Payment dates and free trial endings
        </p>
      </div>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
            className="rounded-xl border border-slate-600 p-2 text-slate-200"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <p className="text-lg font-semibold text-white">
              {MONTHS[month - 1]} {year}
            </p>
            <button
              type="button"
              onClick={goToday}
              className="text-xs font-medium text-indigo-300"
            >
              Go to today
            </button>
          </div>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
            className="rounded-xl border border-slate-600 p-2 text-slate-200"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1 text-xs font-medium text-slate-500">
              {w}
            </div>
          ))}

          {cells.map((day, index) => {
            if (day === null) return <div key={`blank-${index}`} />
            const date = `${year}-${pad(month)}-${pad(day)}`
            const events = byDate[date] ?? []
            const hasPayment = events.some((e) => e.kind === 'payment')
            const hasTrial = events.some((e) => e.kind === 'trial')
            const isToday = date === today
            const isSelected = date === selected
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                aria-pressed={isSelected}
                aria-label={`${day} ${MONTHS[month - 1]}${
                  events.length > 0 ? `, ${events.length} event${events.length > 1 ? 's' : ''}` : ''
                }`}
                className={`flex h-12 flex-col items-center justify-center rounded-xl text-sm ${
                  isSelected ? 'bg-indigo-500/30 text-white' : 'text-slate-200'
                } ${isToday ? 'ring-1 ring-indigo-400' : ''}`}
              >
                <span>{day}</span>
                <span className="mt-1 flex h-2 gap-1">
                  {hasPayment && <span className="h-2 w-2 rounded-full bg-indigo-400" />}
                  {hasTrial && <span className="h-2 w-2 rounded-full bg-amber-400" />}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-3 flex gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-400" /> Payment
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Trial ends
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
        <h2 className="mb-2 text-sm font-medium text-slate-300">
          {selected ? formatDate(selected, dateFormat) : 'Selected day'}
        </h2>
        {selected === null ? (
          <p className="text-sm text-slate-500">Tap a day to see its details.</p>
        ) : selectedEvents.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing due on this day.</p>
        ) : (
          <ul className="divide-y divide-slate-700/60">
            {selectedEvents.map((event) => (
              <EventRow
                key={`${event.sub.id}-${event.kind}`}
                event={event}
                dateFormat={dateFormat}
                showWhen={false}
                today={today}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
        <h2 className="mb-2 text-sm font-medium text-slate-300">
          Upcoming renewals (next 30 days)
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nothing is due in the next 30 days.
          </p>
        ) : (
          <ul className="divide-y divide-slate-700/60">
            {upcoming.map((event) => (
              <EventRow
                key={`${event.sub.id}-${event.kind}-${event.date}`}
                event={event}
                dateFormat={dateFormat}
                showWhen
                today={today}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Dates are calculated from each subscription's saved next payment date.
        Paused, cancelled and free-trial subscriptions do not show payments.
      </p>
    </div>
  )
}