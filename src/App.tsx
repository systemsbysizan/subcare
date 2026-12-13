import {
  CalendarDays,
  Folder,
  LayoutDashboard,
  List,
  Plus,
  Settings as SettingsIcon,
  Tag,
  TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import AddSubscription from './pages/AddSubscription'
import AnalyticsPage from './pages/AnalyticsPage'
import CalendarPage from './pages/CalendarPage'
import Dashboard from './pages/Dashboard'
import PriceHistoryPage from './pages/PriceHistoryPage'
import ProjectsPage from './pages/ProjectsPage'
import ServicePicker from './pages/ServicePicker'
import SettingsPage from './pages/SettingsPage'
import Subscriptions from './pages/Subscriptions'
import { loadData, resetToDemoData, saveData } from './lib/storage'
import { newId } from './lib/validation'
import type { Service } from './data/services'
import type {
  AppData,
  PriceChange,
  Settings,
  Subscription,
  SubscriptionStatus,
} from './types'

type Tab =
  | 'dashboard'
  | 'subscriptions'
  | 'add'
  | 'calendar'
  | 'analytics'
  | 'projects'
  | 'prices'
  | 'settings'

// Projects and Prices are opened from the buttons at the top of each page.
// Add is the floating + button above the bottom navigation.
const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'dashboard', label: 'Home', icon: <LayoutDashboard size={22} /> },
  { id: 'subscriptions', label: 'List', icon: <List size={22} /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={22} /> },
  { id: 'analytics', label: 'Analytics', icon: <TrendingUp size={22} /> },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon size={22} /> },
]

export default function App() {
  // Load saved data once when the app opens.
  const [data, setData] = useState<AppData>(() => loadData())
  const [tab, setTab] = useState<Tab>('dashboard')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  // Adding has two steps: first choose a service, then fill in the form.
  const [addStep, setAddStep] = useState<'pick' | 'form'>('pick')
  const [prefill, setPrefill] = useState<
    { name: string; category: string } | undefined
  >(undefined)

  // Service icons are on unless the user turned them off in Settings.
  const showLogos = data.settings.showLogos !== false

  // Every change goes through here: update the screen AND save to the browser.
  function update(next: AppData) {
    setData(next)
    setSaveFailed(!saveData(next))
  }

  function addSubscription(sub: Subscription) {
    update({ ...data, subscriptions: [...data.subscriptions, sub] })
    setAddStep('pick')
    setPrefill(undefined)
    setTab('subscriptions')
  }

  function pickService(service: Service) {
    setPrefill({ name: service.name, category: service.category })
    setAddStep('form')
  }

  function pickCustom(name: string) {
    setPrefill(name === '' ? undefined : { name, category: 'Other' })
    setAddStep('form')
  }

  function startEdit(id: string) {
    setEditingId(id)
    setAddStep('form')
    setTab('add')
  }

  function saveEdit(updated: Subscription) {
    update({
      ...data,
      subscriptions: data.subscriptions.map((s) =>
        s.id === updated.id ? updated : s,
      ),
    })
    setEditingId(null)
    setTab('subscriptions')
  }

  function cancelEdit() {
    setEditingId(null)
    setTab('subscriptions')
  }

  function setStatus(id: string, status: SubscriptionStatus) {
    update({
      ...data,
      subscriptions: data.subscriptions.map((s) =>
        s.id === id ? { ...s, status } : s,
      ),
    })
  }

  // Deleting a subscription also removes its price history entries.
  function deleteSubscription(id: string) {
    update({
      ...data,
      subscriptions: data.subscriptions.filter((s) => s.id !== id),
      priceHistory: data.priceHistory.filter((p) => p.subscriptionId !== id),
    })
  }

  // Saves a price change AND updates the subscription's current price.
  function recordPriceChange(
    subscriptionId: string,
    newPrice: number,
    date: string,
    note: string,
  ) {
    const sub = data.subscriptions.find((s) => s.id === subscriptionId)
    if (!sub) return
    const change: PriceChange = {
      id: newId('price'),
      subscriptionId,
      oldPrice: sub.price,
      newPrice,
      date,
      ...(note !== '' ? { note } : {}),
    }
    update({
      ...data,
      subscriptions: data.subscriptions.map((s) =>
        s.id === subscriptionId ? { ...s, price: newPrice } : s,
      ),
      priceHistory: [...data.priceHistory, change],
    })
  }

  // Deleting a history entry does not change the subscription's price.
  function deletePriceChange(id: string) {
    update({
      ...data,
      priceHistory: data.priceHistory.filter((p) => p.id !== id),
    })
  }

  function addProject(name: string) {
    update({
      ...data,
      projects: [...data.projects, { id: newId('proj'), name }],
    })
  }

  function renameProject(id: string, name: string) {
    update({
      ...data,
      projects: data.projects.map((p) => (p.id === id ? { ...p, name } : p)),
    })
  }

  // Deleting a project keeps its subscriptions. They just lose the project.
  function deleteProject(id: string) {
    update({
      ...data,
      projects: data.projects.filter((p) => p.id !== id),
      subscriptions: data.subscriptions.map((s) =>
        s.projectId === id ? { ...s, projectId: null } : s,
      ),
    })
  }

  function changeSettings(patch: Partial<Settings>) {
    update({ ...data, settings: { ...data.settings, ...patch } })
  }

  function importData(next: AppData) {
    update(next)
    setEditingId(null)
  }

  function resetDemo() {
    setData(resetToDemoData())
    setSaveFailed(false)
    setEditingId(null)
  }

  function openTab(next: Tab) {
    // Leaving the edit screen (or tapping Add) always starts fresh.
    setEditingId(null)
    if (next === 'add') {
      setAddStep('pick')
      setPrefill(undefined)
    }
    setTab(next)
  }

  const editing = data.subscriptions.find((s) => s.id === editingId)
  const showActions = tab !== 'add' && tab !== 'projects' && tab !== 'prices'
  const showForm = tab === 'add' && (editing !== undefined || addStep === 'form')
  const showPicker = tab === 'add' && editing === undefined && addStep === 'pick'

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 pb-28 pt-6">
      {saveFailed && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-sm text-amber-300"
        >
          Could not save to this browser. Your latest change may be lost when
          you close the app.
        </p>
      )}

      {showActions && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => openTab('projects')}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 py-2.5 text-sm font-medium text-slate-200"
          >
            <Folder size={16} />
            Projects
          </button>
          <button
            type="button"
            onClick={() => openTab('prices')}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 py-2.5 text-sm font-medium text-slate-200"
          >
            <Tag size={16} />
            Prices
          </button>
        </div>
      )}

      {tab === 'dashboard' && <Dashboard data={data} showLogos={showLogos} />}
      {tab === 'subscriptions' && (
        <Subscriptions
          data={data}
          onSetStatus={setStatus}
          onDelete={deleteSubscription}
          onEdit={startEdit}
          showLogos={showLogos}
        />
      )}
      {showPicker && (
        <ServicePicker
          onPick={pickService}
          onCustom={pickCustom}
          showLogos={showLogos}
        />
      )}
      {showForm && (
        <AddSubscription
          key={editing ? editing.id : `new-${prefill?.name ?? ''}`}
          projects={data.projects}
          defaultCurrency={data.settings.defaultCurrency}
          editing={editing}
          prefill={prefill}
          onSave={editing ? saveEdit : addSubscription}
          onCancel={editing ? cancelEdit : undefined}
          onBack={editing ? undefined : () => setAddStep('pick')}
        />
      )}
      {tab === 'calendar' && <CalendarPage data={data} />}
      {tab === 'analytics' && <AnalyticsPage data={data} />}
      {tab === 'projects' && (
        <ProjectsPage
          data={data}
          onAdd={addProject}
          onRename={renameProject}
          onDelete={deleteProject}
        />
      )}
      {tab === 'prices' && (
        <PriceHistoryPage
          data={data}
          onRecord={recordPriceChange}
          onDelete={deletePriceChange}
        />
      )}
      {tab === 'settings' && (
        <SettingsPage
          data={data}
          onChangeSettings={changeSettings}
          onImport={importData}
          onReset={resetDemo}
        />
      )}

      {showActions && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-10">
          <div className="mx-auto flex max-w-md justify-end px-4">
            <button
              type="button"
              aria-label="Add subscription"
              onClick={() => openTab('add')}
              className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500 text-white shadow-lg shadow-indigo-950/60"
            >
              <Plus size={28} />
            </button>
          </div>
        </div>
      )}

      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 border-t border-slate-700/60 bg-slate-900/95 backdrop-blur"
      >
        <div className="mx-auto flex max-w-md">
          {TABS.map((item) => {
            const selected = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openTab(item.id)}
                aria-current={selected ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors ${
                  selected ? 'text-indigo-300' : 'text-slate-400'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}