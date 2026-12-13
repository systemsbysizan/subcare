export type BillingCycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled'

export interface Subscription {
  id: string
  name: string
  price: number
  currency: string
  billingCycle: BillingCycle
  startDate: string // YYYY-MM-DD
  nextPaymentDate: string // YYYY-MM-DD
  category: string
  projectId: string | null
  isTrial: boolean
  trialEndDate: string | null // YYYY-MM-DD
  notes: string
  status: SubscriptionStatus
}

export interface Project {
  id: string
  name: string
}

export interface PriceChange {
  id: string
  subscriptionId: string
  oldPrice: number
  newPrice: number
  date: string // YYYY-MM-DD
  note?: string
}

export type ThemeMode = 'dark' | 'light'
export type DateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY'
export type Language = 'en' | 'bn'

export interface Settings {
  language: Language
  defaultCurrency: string
  theme: ThemeMode
  dateFormat: DateFormat
  // Service icons from the internet. On unless it is set to false.
  showLogos?: boolean
}

export interface AppData {
  version: number
  subscriptions: Subscription[]
  projects: Project[]
  priceHistory: PriceChange[]
  settings: Settings
}