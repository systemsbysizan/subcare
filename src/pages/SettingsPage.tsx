import {
  Download,
  Globe,
  Info,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import type { AppData, DateFormat, Settings } from '../types'
import { todayISO } from '../lib/dates'
import { isValidAppData } from '../lib/storage'
import { CURRENCIES } from '../lib/validation'

interface Props {
  data: AppData
  onChangeSettings: (patch: Partial<Settings>) => void
  onImport: (next: AppData) => void
  onReset: () => void
}

const APP_VERSION = '0.1.0'

const DATE_FORMATS: { value: DateFormat; label: string }[] = [
  { value: 'YYYY-MM-DD', label: 'Year-Month-Day (2026-12-31)' },
  { value: 'DD/MM/YYYY', label: 'Day/Month/Year (31/12/2026)' },
  { value: 'MM/DD/YYYY', label: 'Month/Day/Year (12/31/2026)' },
]

const FIELD =
  'w-full rounded-xl border bg-slate-800 px-3 py-3 text-base text-white'

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className="rounded-xl bg-indigo-500/20 p-2 text-indigo-300">
          {icon}
        </span>
        <h2 className="text-base font-semibold text-white">{title}</h2>
      </div>
      {children}
    </section>
  )
}

export default function SettingsPage({
  data,
  onChangeSettings,
  onImport,
  onReset,
}: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  )
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const showLogos = data.settings.showLogos !== false

  // Saves all your data as a .json file in the phone's Downloads.
  function handleExport() {
    const text = JSON.stringify(data, null, 2)
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `subcare-backup-${todayISO()}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setMessage({
      ok: true,
      text: 'Backup file created. Look in your phone Downloads.',
    })
  }

  // Reads the chosen file and checks it BEFORE anything is replaced.
  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setMessage(null)
    setPendingImport(null)
    if (file.size > 5_000_000) {
      setMessage({ ok: false, text: 'This file is too large to be a SubCare backup.' })
      return
    }
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isValidAppData(parsed)) {
        setMessage({
          ok: false,
          text: 'This is not a valid SubCare backup file. Nothing was changed.',
        })
        return
      }
      setPendingImport(parsed)
    } catch {
      setMessage({
        ok: false,
        text: 'Could not read this file. Choose a SubCare backup (.json) file.',
      })
    }
  }

  function confirmImport() {
    if (!pendingImport) return
    onImport(pendingImport)
    setPendingImport(null)
    setMessage({ ok: true, text: 'Backup imported. Your data was replaced.' })
  }

  function confirmResetNow() {
    onReset()
    setConfirmReset(false)
    setMessage({ ok: true, text: 'Demo data restored.' })
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400">Preferences, backup and privacy</p>
      </div>

      {message && (
        <p
          role="status"
          className={`rounded-xl border p-3 text-sm ${
            message.ok
              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-400/50 bg-red-500/10 text-red-300'
          }`}
        >
          {message.text}
        </p>
      )}

      <section className="space-y-4 rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5">
        <div>
          <label
            htmlFor="s-currency"
            className="mb-1 block text-sm font-medium text-slate-300"
          >
            Default currency
          </label>
          <select
            id="s-currency"
            value={data.settings.defaultCurrency}
            onChange={(e) => onChangeSettings({ defaultCurrency: e.target.value })}
            className={`${FIELD} border-slate-700`}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Used when you add a new subscription. Existing ones keep their own
            currency.
          </p>
        </div>

        <div>
          <label
            htmlFor="s-date"
            className="mb-1 block text-sm font-medium text-slate-300"
          >
            Date format
          </label>
          <select
            id="s-date"
            value={data.settings.dateFormat}
            onChange={(e) =>
              onChangeSettings({ dateFormat: e.target.value as DateFormat })
            }
            className={`${FIELD} border-slate-700`}
          >
            {DATE_FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <Section icon={<Globe size={20} />} title="Service icons">
        <div className="flex items-start justify-between gap-4">
          <p className="text-sm text-slate-400">
            Show the icon of each service. The icons are loaded from the
            internet. Turn this off to stop that and show letter badges
            instead.
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={showLogos}
            aria-label="Show service icons"
            onClick={() => onChangeSettings({ showLogos: !showLogos })}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              showLogos ? 'bg-indigo-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${
                showLogos ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>
      </Section>

      <Section icon={<Download size={20} />} title="Backup your data">
        <p className="mb-3 text-sm text-slate-400">
          Your data lives only in this browser. Export a backup file now and
          then, so you can restore it later or move to another phone.
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleExport}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-3 text-base font-semibold text-white"
          >
            <Download size={18} />
            Export data
          </button>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-600 py-3 text-base font-medium text-slate-200"
          >
            <Upload size={18} />
            Import data
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            onChange={handleFile}
            className="hidden"
          />
        </div>

        {pendingImport && (
          <div className="mt-4 space-y-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4">
            <p className="text-sm text-amber-200">
              This backup has {pendingImport.subscriptions.length} subscription
              {pendingImport.subscriptions.length === 1 ? '' : 's'}. Importing
              will replace ALL your current data.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmImport}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-900"
              >
                Yes, replace my data
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Section>

      <Section icon={<RotateCcw size={20} />} title="Reset demo data">
        <p className="mb-3 text-sm text-slate-400">
          Removes everything and brings back the sample subscriptions. Export a
          backup first if you want to keep your data.
        </p>
        {confirmReset ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-200">
              Delete all your data and restore the demo data?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmResetNow}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white"
              >
                Yes, reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200"
              >
                Keep my data
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full rounded-xl border border-red-400/40 py-3 text-base font-medium text-red-300"
          >
            Reset demo data
          </button>
        )}
      </Section>

      <Section icon={<ShieldCheck size={20} />} title="Privacy">
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-400">
          <li>
            Your subscriptions, prices, dates and notes are saved only on this
            phone, inside this browser.
          </li>
          <li>
            There is no account and no server. Your subscription data is never
            uploaded.
          </li>
          <li>
            One exception: when service icons are turned on, the app asks
            Google's icon service for the icon of a service's website, for
            example netflix.com. Google can see which services you look at and
            your internet address. Turn off Service icons above to stop this.
          </li>
          <li>
            Never enter bank passwords or card numbers. SubCare does not need
            them.
          </li>
          <li>
            This is not a cloud backup. Clearing the browser data or
            uninstalling can erase everything, so export a backup regularly.
          </li>
          <li>
            A backup file contains your subscription details. Keep it somewhere
            safe.
          </li>
        </ul>
      </Section>

      <Section icon={<Info size={20} />} title="About">
        <p className="text-sm text-slate-400">SubCare version {APP_VERSION}</p>
      </Section>
    </div>
  )
}