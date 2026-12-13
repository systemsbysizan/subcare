import type {
  AppData,
  PriceChange,
  Project,
  Settings,
  Subscription,
} from '../types'
import { createDemoData, DATA_VERSION } from '../data/demoData'
import { isValidISODate } from './dates'

// The name under which data is saved inside the phone's browser.
const STORAGE_KEY = 'subtrack-data-v1'

const CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly']
const STATUSES = ['active', 'paused', 'cancelled']
const THEMES = ['dark', 'light']
const DATE_FORMATS = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY']
const LANGUAGES = ['en', 'bn']

type Obj = Record<string, unknown>

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string'
}

function isMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isSubscription(v: unknown): v is Subscription {
  if (!isObj(v)) return false
  return (
    isText(v.id) &&
    isText(v.name) &&
    isMoney(v.price) &&
    isText(v.currency) &&
    CYCLES.includes(v.billingCycle as string) &&
    isText(v.startDate) &&
    isValidISODate(v.startDate) &&
    isText(v.nextPaymentDate) &&
    isValidISODate(v.nextPaymentDate) &&
    isText(v.category) &&
    (v.projectId === null || isText(v.projectId)) &&
    typeof v.isTrial === 'boolean' &&
    (v.trialEndDate === null ||
      (isText(v.trialEndDate) && isValidISODate(v.trialEndDate))) &&
    isText(v.notes) &&
    STATUSES.includes(v.status as string)
  )
}

function isProject(v: unknown): v is Project {
  return isObj(v) && isText(v.id) && isText(v.name)
}

function isPriceChange(v: unknown): v is PriceChange {
  return (
    isObj(v) &&
    isText(v.id) &&
    isText(v.subscriptionId) &&
    isMoney(v.oldPrice) &&
    isMoney(v.newPrice) &&
    isText(v.date) &&
    isValidISODate(v.date)
  )
}

function isSettings(v: unknown): v is Settings {
  return (
    isObj(v) &&
    LANGUAGES.includes(v.language as string) &&
    isText(v.defaultCurrency) &&
    THEMES.includes(v.theme as string) &&
    DATE_FORMATS.includes(v.dateFormat as string)
  )
}

// Returns true only if the whole object is a valid, safe AppData.
export function isValidAppData(value: unknown): value is AppData {
  if (!isObj(value)) return false
  return (
    value.version === DATA_VERSION &&
    Array.isArray(value.subscriptions) &&
    value.subscriptions.every(isSubscription) &&
    Array.isArray(value.projects) &&
    value.projects.every(isProject) &&
    Array.isArray(value.priceHistory) &&
    value.priceHistory.every(isPriceChange) &&
    isSettings(value.settings)
  )
}

// Reads saved data. If nothing is saved, or the saved data is
// damaged or invalid, it falls back to fresh demo data.
export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isValidAppData(parsed)) return parsed
    }
  } catch {
    // Browser storage blocked or text is not valid JSON.
  }
  const demo = createDemoData()
  saveData(demo)
  return demo
}

// Saves data. Returns false if the browser refused (for example, storage is full).
export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

// Replaces everything with fresh demo data (the Reset Demo Data button).
export function resetToDemoData(): AppData {
  const demo = createDemoData()
  saveData(demo)
  return demo
}