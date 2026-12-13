import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import type { BillingCycle, Project, Subscription } from '../types'
import { todayISO } from '../lib/dates'
import {
  CATEGORIES,
  CURRENCIES,
  emptyForm,
  formToSubscription,
  newId,
  subscriptionToForm,
  validateForm,
} from '../lib/validation'
import type { FormErrors, SubscriptionForm } from '../lib/validation'

interface Props {
  projects: Project[]
  defaultCurrency: string
  // If this is set, the form edits that subscription instead of adding a new one.
  editing?: Subscription
  // Name and category chosen from the service list (new subscriptions only).
  prefill?: { name: string; category: string }
  onSave: (sub: Subscription) => void
  onCancel?: () => void
  // Goes back to the service list (new subscriptions only).
  onBack?: () => void
}

function inputClass(error?: string): string {
  return `w-full rounded-xl border bg-slate-800 px-3 py-3 text-base text-white ${
    error ? 'border-red-400' : 'border-slate-700'
  }`
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1 block text-sm font-medium text-slate-300"
      >
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  )
}

export default function AddSubscription({
  projects,
  defaultCurrency,
  editing,
  prefill,
  onSave,
  onCancel,
  onBack,
}: Props) {
  const [form, setForm] = useState<SubscriptionForm>(() => {
    if (editing) return subscriptionToForm(editing)
    const blank = emptyForm(todayISO(), defaultCurrency)
    return prefill
      ? { ...blank, name: prefill.name, category: prefill.category }
      : blank
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [showSummary, setShowSummary] = useState(false)

  // Change one field and clear its old error message.
  function set<K extends keyof SubscriptionForm>(
    key: K,
    value: SubscriptionForm[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found = validateForm(form)
    if (Object.keys(found).length > 0) {
      setErrors(found)
      setShowSummary(true)
      return
    }
    // When editing, keep the same id and the same status (active, paused...).
    onSave(
      formToSubscription(
        form,
        editing ? editing.id : newId('sub'),
        editing ? editing.status : 'active',
      ),
    )
  }

  return (
    <div className="space-y-4">
      {!editing && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-medium text-indigo-300"
        >
          <ArrowLeft size={16} />
          Choose a different service
        </button>
      )}

      <div>
        <h1 className="text-2xl font-bold text-white">
          {editing ? 'Edit Subscription' : 'Add Subscription'}
        </h1>
        <p className="text-sm text-slate-400">
          {editing
            ? 'Change the details and save.'
            : 'Enter the details of a service you pay for.'}
        </p>
      </div>

      {showSummary && Object.keys(errors).some((k) => errors[k as keyof FormErrors]) && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/50 bg-red-500/10 p-3 text-sm text-red-300"
        >
          Please fix the highlighted fields.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Service name" htmlFor="f-name" error={errors.name}>
          <input
            id="f-name"
            type="text"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="For example: Netflix"
            className={inputClass(errors.name)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Price" htmlFor="f-price" error={errors.price}>
            <input
              id="f-price"
              type="text"
              inputMode="decimal"
              value={form.price}
              onChange={(e) => set('price', e.target.value)}
              placeholder="9.99"
              className={inputClass(errors.price)}
            />
          </Field>
          <Field label="Currency" htmlFor="f-currency" error={errors.currency}>
            <select
              id="f-currency"
              value={form.currency}
              onChange={(e) => set('currency', e.target.value)}
              className={inputClass(errors.currency)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Billing cycle" htmlFor="f-cycle">
          <select
            id="f-cycle"
            value={form.billingCycle}
            onChange={(e) => set('billingCycle', e.target.value as BillingCycle)}
            className={inputClass()}
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        </Field>

        <Field label="Start date" htmlFor="f-start" error={errors.startDate}>
          <input
            id="f-start"
            type="date"
            value={form.startDate}
            onChange={(e) => set('startDate', e.target.value)}
            className={inputClass(errors.startDate)}
          />
        </Field>

        <Field
          label="Next payment date"
          htmlFor="f-next"
          error={errors.nextPaymentDate}
          hint="The date of your next charge. For a free trial, use the day the trial ends."
        >
          <input
            id="f-next"
            type="date"
            value={form.nextPaymentDate}
            onChange={(e) => set('nextPaymentDate', e.target.value)}
            className={inputClass(errors.nextPaymentDate)}
          />
        </Field>

        <Field label="Category" htmlFor="f-category" error={errors.category}>
          <select
            id="f-category"
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
            className={inputClass(errors.category)}
          >
            {/* An older saved category that is not in the list is still shown. */}
            {!CATEGORIES.includes(form.category) && (
              <option value={form.category}>{form.category}</option>
            )}
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Project (optional)" htmlFor="f-project">
          <select
            id="f-project"
            value={form.projectId}
            onChange={(e) => set('projectId', e.target.value)}
            className={inputClass()}
          >
            <option value="">No project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
          <label className="flex items-center gap-3 text-sm font-medium text-slate-200">
            <input
              type="checkbox"
              checked={form.isTrial}
              onChange={(e) => set('isTrial', e.target.checked)}
              className="h-5 w-5 accent-indigo-500"
            />
            This is a free trial
          </label>
          {form.isTrial && (
            <div className="mt-3">
              <Field
                label="Free trial end date"
                htmlFor="f-trial"
                error={errors.trialEndDate}
              >
                <input
                  id="f-trial"
                  type="date"
                  value={form.trialEndDate}
                  onChange={(e) => set('trialEndDate', e.target.value)}
                  className={inputClass(errors.trialEndDate)}
                />
              </Field>
            </div>
          )}
        </div>

        <Field
          label="Notes (optional)"
          htmlFor="f-notes"
          error={errors.notes}
          hint={`${form.notes.length} / 300 characters`}
        >
          <textarea
            id="f-notes"
            rows={3}
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            className={inputClass(errors.notes)}
          />
        </Field>

        <button
          type="submit"
          className="w-full rounded-xl bg-indigo-500 py-3 text-base font-semibold text-white"
        >
          {editing ? 'Save changes' : 'Save subscription'}
        </button>

        {editing && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl border border-slate-600 py-3 text-base font-medium text-slate-200"
          >
            Cancel
          </button>
        )}
      </form>
    </div>
  )
}