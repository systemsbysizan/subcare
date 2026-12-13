import { ChevronRight, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import ServiceLogo from '../components/ServiceLogo'
import { SERVICES } from '../data/services'
import type { Service } from '../data/services'

interface Props {
  onPick: (service: Service) => void
  onCustom: (name: string) => void
  showLogos?: boolean
}

const SORTED = [...SERVICES].sort((a, b) => a.name.localeCompare(b.name))

export default function ServicePicker({
  onPick,
  onCustom,
  showLogos = true,
}: Props) {
  const [search, setSearch] = useState('')
  const query = search.trim()
  const lower = query.toLowerCase()
  const matches = SORTED.filter(
    (s) => lower === '' || s.name.toLowerCase().includes(lower),
  )

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Add Subscription</h1>
        <p className="text-sm text-slate-400">
          Search for a service, or add your own.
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
          placeholder="Search services"
          aria-label="Search services"
          className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-10 pr-3 text-base text-white"
        />
      </div>

      <button
        type="button"
        onClick={() => onCustom(query)}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-indigo-400/60 bg-indigo-500/10 p-4 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-white">
          <Plus size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-white">
            {query === ''
              ? 'Add a custom subscription'
              : `Add "${query}" as a custom subscription`}
          </span>
          <span className="block text-sm text-slate-400">
            For anything that is not in the list
          </span>
        </span>
      </button>

      {matches.length === 0 ? (
        <p className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-5 text-center text-sm text-slate-300">
          No service found for "{query}". Use the custom option above.
        </p>
      ) : (
        <ul className="space-y-2">
          {matches.map((service) => (
            <li key={service.name}>
              <button
                type="button"
                onClick={() => onPick(service)}
                className="flex w-full items-center gap-3 rounded-2xl border border-slate-700/60 bg-slate-800/70 p-3 text-left"
              >
                <ServiceLogo name={service.name} enabled={showLogos} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-white">
                    {service.name}
                  </span>
                  <span className="block text-sm text-slate-400">
                    {service.category}
                  </span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-slate-500" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}