import type { BillingCycle, Subscription, SubscriptionStatus } from '../types'
import { isValidISODate } from './dates'
import { round2 } from './money'

export const CATEGORIES = [
  'Entertainment',
  'AI Tools',
  'Design',
  'Development',
  'Productivity',
  'Utilities',
  'Education',
  'Business',
  'Other',
]

export const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'BDT',
  'INR',
  'CAD',
  'AUD',
  'JPY',
  'AED',
  'SAR',
]

// The form keeps everything as text, because that is what input boxes give us.
export interface SubscriptionForm {
  name: string
  price: string
  currency: string
  billingCycle: BillingCycle
  startDate: string
  nextPaymentDate: string
  category: string
  projectId: string // empty text means "no project"
  isTrial: boolean
  trialEndDate: string
  notes: string
}

export type FormErrors = Partial<Record<keyof SubscriptionForm, string>>

// A blank form with sensible starting values.
export function emptyForm(today: string, defaultCurrency: string): SubscriptionForm {
  return {
    name: '',
    price: '',
    currency: defaultCurrency,
    billingCycle: 'monthly',
    startDate: today,
    nextPaymentDate: today,
    category: 'Other',
    projectId: '',
    isTrial: false,
    trialEndDate: '',
    notes: '',
  }
}

// Turns a saved subscription back into form text (used for editing).
export function subscriptionToForm(sub: Subscription): SubscriptionForm {
  return {
    name: sub.name,
    price: String(sub.price),
    currency: sub.currency,
    billingCycle: sub.billingCycle,
    startDate: sub.startDate,
    nextPaymentDate: sub.nextPaymentDate,
    category: sub.category,
    projectId: sub.projectId ?? '',
    isTrial: sub.isTrial,
    trialEndDate: sub.trialEndDate ?? '',
    notes: sub.notes,
  }
}

function dateError(value: string): string | null {
  if (value === '') return 'Please choose a date.'
  if (!isValidISODate(value)) return 'This date is not valid.'
  return null
}

// Checks every field. An empty result means the form is valid.
export function validateForm(form: SubscriptionForm): FormErrors {
  const errors: FormErrors = {}

  const name = form.name.trim()
  if (name === '') errors.name = 'Please enter the service name.'
  else if (name.length > 60) errors.name = 'Name is too long (60 characters max).'

  const priceText = form.price.trim()
  const price = Number(priceText)
  if (priceText === '') errors.price = 'Please enter the price.'
  else if (!Number.isFinite(price)) errors.price = 'Price must be a number, like 9.99.'
  else if (price <= 0) errors.price = 'Price must be more than 0.'
  else if (price > 1000000) errors.price = 'Price is too large.'

  if (!CURRENCIES.includes(form.currency)) {
    errors.currency = 'Please choose a currency.'
  }

  if (form.category.trim() === '') errors.category = 'Please choose a category.'

  const startError = dateError(form.startDate)
  if (startError) errors.startDate = startError

  const nextError = dateError(form.nextPaymentDate)
  if (nextError) {
    errors.nextPaymentDate = nextError
  } else if (!startError && form.nextPaymentDate < form.startDate) {
    errors.nextPaymentDate = 'Next payment cannot be before the start date.'
  }

  if (form.isTrial) {
    const trialError = dateError(form.trialEndDate)
    if (trialError) {
      errors.trialEndDate = trialError
    } else if (!startError && form.trialEndDate < form.startDate) {
      errors.trialEndDate = 'Trial end cannot be before the start date.'
    }
  }

  if (form.notes.length > 300) {
    errors.notes = 'Notes are too long (300 characters max).'
  }

  return errors
}

// Creates a unique id for a new item.
export function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

// Turns a VALID form into a subscription. Call validateForm first.
export function formToSubscription(
  form: SubscriptionForm,
  id: string,
  status: SubscriptionStatus = 'active',
): Subscription {
  return {
    id,
    name: form.name.trim(),
    price: round2(Number(form.price.trim())),
    currency: form.currency,
    billingCycle: form.billingCycle,
    startDate: form.startDate,
    nextPaymentDate: form.nextPaymentDate,
    category: form.category.trim(),
    projectId: form.projectId === '' ? null : form.projectId,
    isTrial: form.isTrial,
    trialEndDate: form.isTrial ? form.trialEndDate : null,
    notes: form.notes.trim(),
    status,
  }
}