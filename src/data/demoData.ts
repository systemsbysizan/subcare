import type {
  AppData,
  BillingCycle,
  Project,
  PriceChange,
  Settings,
  Subscription,
  SubscriptionStatus,
} from '../types'
import { addDays, addMonths, nextOnOrAfter, todayISO } from '../lib/dates'

// Bump this number when the saved data shape changes in a future version.
export const DATA_VERSION = 1

// Builds one normal (non-trial) demo subscription.
// monthsAgo = how many months ago it started.
// The next payment date is calculated from the start date, so it is always upcoming.
function makeSub(
  today: string,
  id: string,
  name: string,
  price: number,
  billingCycle: BillingCycle,
  monthsAgo: number,
  category: string,
  projectId: string | null,
  status: SubscriptionStatus = 'active',
): Subscription {
  const startDate = addMonths(today, -monthsAgo)
  return {
    id,
    name,
    price,
    currency: 'USD',
    billingCycle,
    startDate,
    nextPaymentDate: nextOnOrAfter(startDate, billingCycle, today),
    category,
    projectId,
    isTrial: false,
    trialEndDate: null,
    notes: '',
    status,
  }
}

// Creates a fresh copy of the demo data. All prices are SAMPLE values.
export function createDemoData(): AppData {
  const today = todayISO()

  const projects: Project[] = [
    { id: 'proj-client-a', name: 'Client A' },
    { id: 'proj-client-b', name: 'Client B' },
    { id: 'proj-personal', name: 'Personal Work' },
  ]

  const figmaTrialEnd = addDays(today, 5)

  const subscriptions: Subscription[] = [
    makeSub(today, 'sub-netflix', 'Netflix', 15, 'monthly', 8, 'Entertainment', null),
    makeSub(today, 'sub-spotify', 'Spotify', 10, 'monthly', 14, 'Entertainment', null),
    makeSub(today, 'sub-chatgpt', 'ChatGPT Plus', 20, 'monthly', 5, 'AI Tools', 'proj-client-a'),
    makeSub(today, 'sub-canva', 'Canva Pro', 120, 'yearly', 7, 'Design', 'proj-client-b'),
    {
      id: 'sub-figma',
      name: 'Figma Pro',
      price: 15,
      currency: 'USD',
      billingCycle: 'monthly',
      startDate: addDays(today, -9),
      nextPaymentDate: figmaTrialEnd,
      category: 'Design',
      projectId: 'proj-client-b',
      isTrial: true,
      trialEndDate: figmaTrialEnd,
      notes: 'Free trial. Cancel before it ends if not needed.',
      status: 'active',
    },
    makeSub(today, 'sub-coffee', 'Coffee Box', 5, 'weekly', 2, 'Other', 'proj-personal'),
    makeSub(today, 'sub-adobe', 'Adobe Creative Cloud', 55, 'monthly', 10, 'Design', 'proj-client-b', 'paused'),
    makeSub(today, 'sub-vpn', 'Old VPN', 8, 'monthly', 12, 'Utilities', null, 'cancelled'),
  ]

  const priceHistory: PriceChange[] = [
    { id: 'ph-netflix', subscriptionId: 'sub-netflix', oldPrice: 13, newPrice: 15, date: addMonths(today, -2) },
    { id: 'ph-spotify', subscriptionId: 'sub-spotify', oldPrice: 9, newPrice: 10, date: addMonths(today, -4) },
  ]

  const settings: Settings = {
    language: 'en',
    defaultCurrency: 'USD',
    theme: 'dark',
    dateFormat: 'YYYY-MM-DD',
  }

  return {
    version: DATA_VERSION,
    subscriptions,
    projects,
    priceHistory,
    settings,
  }
}