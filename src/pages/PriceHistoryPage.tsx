import { ArrowRight, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AppData, PriceChange } from '../types'
import { formatDate, isValidISODate, todayISO } from '../lib/dates'
import { formatMoney, round2 } from '../lib/money'

interface Props {
  data: AppData
  onRecord: (
    subscriptionId: string,
    newPrice: number,
    date: string,
    note: string,
  ) => void
  onDelete: (id: string) => void
}

interface Errors {
  subscription?: string
  price?: string
  date?: string
  note?: string
}

const FIELD =
  'w-full rounded-xl border bg-slate-800 px-3 py-3 text-base text-white'

function border(error?: string): string {
  return error ? 'border-red-400' : 'border-slate-700'
}

// Works out the size and direction of one price change.
function describeChange(change: PriceChange, currency: string) {
  const diff = round2(change.newPrice - change.oldPrice)
  if (diff === 0) {
    return { kind: 'same' as const, text: 'No change', percent: '' }
  }
  const sign = diff > 0 ? '+' : '−'
  const percent =
    change.oldPrice > 0
      ? ` (${sign}${Math.abs((diff / change.oldPrice) * 100).toFixed(1)}%)`
      : ''
  return {
    kind: diff > 0 ? ('up' as const) : ('down' as const),
    text: `${sign}${formatMoney(Math.abs(diff), currency)}`,
    percent,
  }
}

export default function PriceHistoryPage({ data, onRecord, onDelete }: Props) {
  const today = todayISO()
  const dateFormat = data.settings.dateFormat

  const [subId, setSubId] = useState('')
  const [price, setPrice] = useState('')
  const [date, setDate] = useState(today)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('all')
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const chosen = data.subscriptions.find((s) => s.id === subId)

  function clearError(key: keyof Errors) {
    setErrors((prev) => ({ ...prev, [key]: undefined }))
    setMessage('')
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found: Errors = {}

    if (!chosen) found.subscription = 'Please choose a subscription.'

    const priceText = price.trim()
    const newPrice = Number(priceText)
    if (priceText === '') found.price = 'Please enter the new price.'
    else if (!Number.isFinite(newPrice))
      found.price = 'Price must be a number, like 9.99.'
    else if (newPrice <= 0) found.price = 'Price must be more than 0.'
    else if (newPrice > 1000000) found.price = 'Price is too large.'
    else if (chosen && round2(newPrice) === chosen.price)
      found.price = 'This is the same as the current price.'

    if (date === '') found.date = 'Please choose a date.'
    else if (!isValidISODate(date)) found.date = 'This date is not valid.'
    else if (date > today) found.date = 'The date cannot be in the future.'

    if (note.length > 200) found.note = 'Note is too long (200 characters max).'

    if (Object.keys(found).length > 0 || !chosen) {
      setErrors(found)
      setMessage('')
      return
    }

    const finalPrice = round2(newPrice)
    onRecord(chosen.id, finalPrice, date, note.trim())
    setPrice('')
    setNote('')
    setErrors({})
    setMessage(
      `Saved. ${chosen.name} is now ${formatMoney(finalPrice, chosen.currency)}.`,
    )
  }

  // Newest first. For the same date, the most recently recorded comes first.
  const rows = data.priceHistory
    .map((change, index) => ({ change, index }))
    .filter(({ change }) => filter === 'all' || change.subscriptionId === filter)
    .sort(
      (a, b) =>
        b.change.date.localeCompare(a.change.date) || b.index - a.index,
    )

  const increases = rows.filter(({ change }) => change.newPrice > change.oldPrice).length
  const decreases = rows.filter(({ change }) => change.newPrice < change.oldPrice).length

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Price History</h1>
        <p className="text-sm text-slate-400">
          Write down price changes yourself. SubCare does not detect them
          automatically.
        </p>
      </div>

      {data.subscriptions.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-6 text-center">
          <p className="text-slate-300">
            Add a subscription first, then you can record its price changes.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4"
        >
          <h2 className="text-base font-semibold text-white">
            Record a price change
          </h2>

          {message && (
            <p
              role="status"
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-sm text-emerald-300"
            >
              {message}
            </p>
          )}

          <div>
            <label
              htmlFor="ph-sub"
              className="mb-1 block text-sm font-medium text-slate-300"
            >
              Subscription
            </label>
            <select
              id="ph-sub"
              value={subId}
              onChange={(e) => {
                setSubId(e.target.value)
                clearError('subscription')
              }}
              className={`${FIELD} ${border(errors.subscription)}`}
            >
              <option value="">Choose a subscription</option>
              {data.subscriptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {formatMoney(s.price, s.currency)}
                </option>
              ))}
            </select>
            {chosen && !errors.subscription && (
              <p className="mt-1 text-xs text-slate-500">
                Current price: {formatMoney(chosen.price, chosen.currency)}
              </p>
            )}
            {errors.subscription && (
              <p className="mt-1 text-sm text-red-400">{errors.subscription}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="ph-price"
              className="mb-1 block text-sm font-medium text-slate-300"
            >
              New price{chosen ? ` (${chosen.currency})` : ''}
            </label>
            <input
              id="ph-price"
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value)
                clearError('price')
              }}
              placeholder="9.99"
              className={`${FIELD} ${border(errors.price)}`}
            />
            {errors.price && (
              <p className="mt-1 text-sm text-red-400">{errors.price}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="ph-date"
              className="mb-1 block text-sm font-medium text-slate-300"
            >
              Date of change
            </label>
            <input
              id="ph-date"
              type="date"
              max={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                clearError('date')
              }}
              className={`${FIELD} ${border(errors.date)}`}
            />
            {errors.date && (
              <p className="mt-1 text-sm text-red-400">{errors.date}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="ph-note"
              className="mb-1 block text-sm font-medium text-slate-300"
            >
              Note (optional)
            </label>
            <input
              id="ph-note"
              type="text"
              value={note}
              onChange={(e) => {
                setNote(e.target.value)
                clearError('note')
              }}
              placeholder="For example: plan upgrade"
              className={`${FIELD} ${border(errors.note)}`}
            />
            {errors.note ? (
              <p className="mt-1 text-sm text-red-400">{errors.note}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                {note.length} / 200 characters
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-500 py-3 text-base font-semibold text-white"
          >
            Save price change
          </button>
          <p className="text-xs text-slate-500">
            Saving also updates the current price of this subscription.
          </p>
        </form>
      )}

      {data.priceHistory.length > 0 && (
        <div>
          <label
            htmlFor="ph-filter"
            className="mb-1 block text-sm font-medium text-slate-300"
          >
            Show history for
          </label>
          <select
            id="ph-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={`${FIELD} border-slate-700`}
          >
            <option value="all">All subscriptions</option>
            {data.subscriptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-6 text-center">
          <p className="text-slate-300">
            {data.priceHistory.length === 0
              ? 'No price changes recorded yet.'
              : 'No price changes for this subscription.'}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-400">
            {increases} increase{increases === 1 ? '' : 's'}, {decreases}{' '}
            decrease{decreases === 1 ? '' : 's'}
          </p>
          <ul className="space-y-3">
            {rows.map(({ change }) => {
              const sub = data.subscriptions.find(
                (s) => s.id === change.subscriptionId,
              )
              const currency = sub?.currency ?? data.settings.defaultCurrency
              const info = describeChange(change, currency)
              const badge =
                info.kind === 'up'
                  ? 'bg-red-500/20 text-red-300'
                  : info.kind === 'down'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-600/40 text-slate-300'
              return (
                <li
                  key={change.id}
                  className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-white">
                        {sub ? sub.name : 'Deleted subscription'}
                      </p>
                      <p className="text-sm text-slate-400">
                        {formatDate(change.date, dateFormat)}
                      </p>
                    </div>
                    <span
                      className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${badge}`}
                    >
                      {info.kind === 'up' && <TrendingUp size={14} />}
                      {info.kind === 'down' && <TrendingDown size={14} />}
                      {info.text}
                      {info.percent}
                    </span>
                  </div>

                  <p className="mt-3 flex items-center gap-2 text-base">
                    <span className="text-slate-400">
                      {formatMoney(change.oldPrice, currency)}
                    </span>
                    <ArrowRight size={16} className="text-slate-500" />
                    <span className="font-bold text-white">
                      {formatMoney(change.newPrice, currency)}
                    </span>
                  </p>

                  {typeof change.note === 'string' && change.note !== '' && (
                    <p className="mt-2 text-sm text-slate-400">{change.note}</p>
                  )}

                  <div className="mt-3 border-t border-slate-700/60 pt-3">
                    {confirmId === change.id ? (
                      <div className="space-y-3">
                        <p className="text-sm text-slate-200">
                          Delete this entry? The current price of the
                          subscription will not change.
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(change.id)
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
                      <button
                        type="button"
                        onClick={() => setConfirmId(change.id)}
                        className="flex items-center gap-2 rounded-xl border border-red-400/40 px-3 py-2 text-sm font-medium text-red-300"
                      >
                        <Trash2 size={16} />
                        Delete entry
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <p className="text-xs text-slate-500">
        Changing a price in the Edit screen does not create a history entry.
        Use this page to record it.
      </p>
    </div>
  )
}