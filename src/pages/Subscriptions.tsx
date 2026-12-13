import { Ban, Pause, Pencil, Play, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import ServiceLogo from '../components/ServiceLogo'
import type {
  AppData,
  BillingCycle,
  Subscription,
  SubscriptionStatus,
} from '../types'
import { formatMoney, toMonthly } from '../lib/money'
import { formatDate, nextOnOrAfter, todayISO } from '../lib/dates'

interface Props {
  data: AppData
  onSetStatus: (id: string, status: SubscriptionStatus) => void
  onDelete: (id: string) => void
  onEdit: (id: string) => void
  showLogos?: boolean
}

type SortKey = 'renewal' | 'price-high' | 'price-low'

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

const FIELD =
  'w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-sm text-white'

function ActionButton({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium ${
        danger
          ? 'border-red-400/40 text-red-300'
          : 'border-slate-600 text-slate-200'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

export default function Subscriptions({
  data,
  onSetStatus,
  onDelete,
  onEdit,
  showLogos = true,
}: Props) {
  const today = todayISO()
  const dateFormat = data.settings.dateFormat

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [cycle, setCycle] = useState('all')
  const [sort, setSort] = useState<SortKey>('renewal')
  // The subscription waiting for "Are you sure?" before it is deleted.
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const categories = Array.from(
    new Set(data.subscriptions.map((s) => s.category)),
  ).sort()
  const hasManyCurrencies =
    new Set(data.subscriptions.map((s) => s.currency)).size > 1

  function projectName(id: string | null): string {
    return data.projects.find((p) => p.id === id)?.name ?? 'No project'
  }

  // The date shown on each card. Only active subscriptions have one.
  function dateFor(sub: Subscription): string | null {
    if (sub.status !== 'active') return null
    if (sub.isTrial && sub.trialEndDate) return sub.trialEndDate
    return nextOnOrAfter(sub.nextPaymentDate, sub.billingCycle, today)
  }

  const query = search.trim().toLowerCase()

  const items = data.subscriptions
    .filter(
      (s) =>
        (query === '' || s.name.toLowerCase().includes(query)) &&
        (category === 'all' || s.category === category) &&
        (cycle === 'all' || s.billingCycle === cycle),
    )
    .map((sub) => ({ sub, date: dateFor(sub) }))
    .sort((a, b) => {
      const monthlyA = toMonthly(a.sub.price, a.sub.billingCycle)
      const monthlyB = toMonthly(b.sub.price, b.sub.billingCycle)
      if (sort === 'price-high') return monthlyB - monthlyA
      if (sort === 'price-low') return monthlyA - monthlyB
      // Renewal order: soonest first. Paused and cancelled go last.
      return (a.date ?? '9999-12-31').localeCompare(b.date ?? '9999-12-31')
    })

  function clearFilters() {
    setSearch('')
    setCategory('all')
    setCycle('all')
  }

  function dateLine(sub: Subscription, date: string | null): string {
    if (sub.status === 'paused') return 'Paused'
    if (sub.status === 'cancelled') return 'Cancelled'
    if (!date) return ''
    const text = formatDate(date, dateFormat)
    return sub.isTrial ? `Trial ends ${text}` : `Renews ${text}`
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Subscriptions</h1>
        <p className="text-sm text-slate-400">
          Showing {items.length} of {data.subscriptions.length}
        </p>
      </div>

      <div className="relative">
        <Search
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by service name"
          aria-label="Search by service name"
          className={`${FIELD} pl-10`}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className={FIELD}
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={cycle}
          onChange={(e) => setCycle(e.target.value)}
          aria-label="Filter by billing cycle"
          className={FIELD}
        >
          <option value="all">All cycles</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      <select
        value={sort}
        onChange={(e) => setSort(e.target.value as SortKey)}
        aria-label="Sort subscriptions"
        className={FIELD}
      >
        <option value="renewal">Sort: Next renewal</option>
        <option value="price-high">Sort: Price, high to low</option>
        <option value="price-low">Sort: Price, low to high</option>
      </select>

      {sort !== 'renewal' && hasManyCurrencies && (
        <p className="text-xs text-slate-500">
          Price sorting compares the numbers only. Currencies are not converted.
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-6 text-center">
          {data.subscriptions.length === 0 ? (
            <p className="text-slate-300">
              No subscriptions yet. Use the + button to create one.
            </p>
          ) : (
            <>
              <p className="mb-3 text-slate-300">
                No subscriptions match your search or filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white"
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map(({ sub, date }) => (
            <li
              key={sub.id}
              className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <ServiceLogo name={sub.name} enabled={showLogos} />
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold text-white">
                      {sub.name}
                    </p>
                    <p className="text-sm text-slate-400">
                      {sub.category} · {projectName(sub.projectId)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[sub.status]}`}
                >
                  {sub.status}
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-3">
                <p className="text-xl font-bold text-white">
                  {formatMoney(sub.price, sub.currency)}
                  <span className="text-sm font-normal text-slate-400">
                    {' '}
                    / {CYCLE_LABEL[sub.billingCycle]}
                  </span>
                </p>
                <p className="text-sm text-slate-400">{dateLine(sub, date)}</p>
              </div>

              <div className="mt-3 border-t border-slate-700/60 pt-3">
                {confirmId === sub.id ? (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-200">
                      Delete {sub.name}? This cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(sub.id)
                          setConfirmId(null)
                        }}
                        className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white"
                      >
                        Yes, delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200"
                      >
                        Keep it
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <ActionButton
                      icon={<Pencil size={16} />}
                      label="Edit"
                      onClick={() => onEdit(sub.id)}
                    />
                    {sub.status === 'active' && (
                      <ActionButton
                        icon={<Pause size={16} />}
                        label="Pause"
                        onClick={() => onSetStatus(sub.id, 'paused')}
                      />
                    )}
                    {sub.status !== 'active' && (
                      <ActionButton
                        icon={<Play size={16} />}
                        label={sub.status === 'paused' ? 'Resume' : 'Reactivate'}
                        onClick={() => onSetStatus(sub.id, 'active')}
                      />
                    )}
                    {sub.status !== 'cancelled' && (
                      <ActionButton
                        icon={<Ban size={16} />}
                        label="Cancel"
                        onClick={() => onSetStatus(sub.id, 'cancelled')}
                      />
                    )}
                    <ActionButton
                      icon={<Trash2 size={16} />}
                      label="Delete"
                      danger
                      onClick={() => setConfirmId(sub.id)}
                    />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}