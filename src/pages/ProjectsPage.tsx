import { Check, FolderPlus, Pencil, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AppData, Subscription } from '../types'
import { formatMoney, monthlyTotals, yearlyTotals } from '../lib/money'
import type { CurrencyTotals } from '../lib/money'

interface Props {
  data: AppData
  onAdd: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}

const FIELD =
  'w-full rounded-xl border bg-slate-800 px-3 py-3 text-base text-white'

function TotalsLines({ totals, suffix }: { totals: CurrencyTotals; suffix: string }) {
  const entries = Object.entries(totals)
  if (entries.length === 0) {
    return <p className="text-lg font-bold text-slate-500">None yet</p>
  }
  return (
    <div className="space-y-0.5">
      {entries.map(([currency, amount]) => (
        <p key={currency} className="text-lg font-bold text-white">
          {formatMoney(amount, currency)}
          <span className="text-xs font-normal text-slate-400"> {suffix}</span>
        </p>
      ))}
    </div>
  )
}

// Only active, paying subscriptions are counted. Trials cost nothing yet.
function costOf(subs: Subscription[]) {
  const counted = subs.filter((s) => s.status === 'active' && !s.isTrial)
  return { monthly: monthlyTotals(counted), yearly: yearlyTotals(counted) }
}

function CostBlock({ subs }: { subs: Subscription[] }) {
  const { monthly, yearly } = costOf(subs)
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      <div>
        <p className="mb-1 text-xs text-slate-400">Monthly</p>
        <TotalsLines totals={monthly} suffix="/ mo" />
      </div>
      <div>
        <p className="mb-1 text-xs text-slate-400">Yearly</p>
        <TotalsLines totals={yearly} suffix="/ yr" />
      </div>
    </div>
  )
}

function countText(n: number): string {
  return `${n} subscription${n === 1 ? '' : 's'}`
}

export default function ProjectsPage({ data, onAdd, onRename, onDelete }: Props) {
  const [newName, setNewName] = useState('')
  const [newError, setNewError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const projectIds = new Set(data.projects.map((p) => p.id))

  // Returns an error message, or an empty text if the name is fine.
  function nameProblem(raw: string, ignoreId?: string): string {
    const name = raw.trim()
    if (name === '') return 'Please enter a project name.'
    if (name.length > 40) return 'Name is too long (40 characters max).'
    const taken = data.projects.some(
      (p) => p.id !== ignoreId && p.name.toLowerCase() === name.toLowerCase(),
    )
    if (taken) return 'A project with this name already exists.'
    return ''
  }

  function handleAdd(event: FormEvent) {
    event.preventDefault()
    const problem = nameProblem(newName)
    if (problem) {
      setNewError(problem)
      return
    }
    onAdd(newName.trim())
    setNewName('')
    setNewError('')
  }

  function startRename(id: string, name: string) {
    setEditingId(id)
    setEditName(name)
    setEditError('')
    setConfirmId(null)
  }

  function saveRename() {
    if (!editingId) return
    const problem = nameProblem(editName, editingId)
    if (problem) {
      setEditError(problem)
      return
    }
    onRename(editingId, editName.trim())
    setEditingId(null)
    setEditError('')
  }

  // Subscriptions with no project, or with a project that no longer exists.
  const unassigned = data.subscriptions.filter(
    (s) => s.projectId === null || !projectIds.has(s.projectId),
  )

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Projects</h1>
        <p className="text-sm text-slate-400">
          See what each client or project costs you. Choose a project when you
          add or edit a subscription.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        noValidate
        className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4"
      >
        <label
          htmlFor="p-new"
          className="mb-1 block text-sm font-medium text-slate-300"
        >
          New project
        </label>
        <div className="flex gap-2">
          <input
            id="p-new"
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value)
              setNewError('')
            }}
            placeholder="For example: Client C"
            className={`${FIELD} ${newError ? 'border-red-400' : 'border-slate-700'}`}
          />
          <button
            type="submit"
            aria-label="Create project"
            className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white"
          >
            <FolderPlus size={18} />
            Create
          </button>
        </div>
        {newError && <p className="mt-1 text-sm text-red-400">{newError}</p>}
      </form>

      {data.projects.length === 0 && (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-6 text-center">
          <p className="text-slate-300">
            No projects yet. Create one above, for example Client A.
          </p>
        </div>
      )}

      <ul className="space-y-3">
        {data.projects.map((project) => {
          const subs = data.subscriptions.filter((s) => s.projectId === project.id)
          return (
            <li
              key={project.id}
              className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4"
            >
              {editingId === project.id ? (
                <div className="space-y-2">
                  <label
                    htmlFor={`p-edit-${project.id}`}
                    className="block text-sm font-medium text-slate-300"
                  >
                    Project name
                  </label>
                  <input
                    id={`p-edit-${project.id}`}
                    type="text"
                    value={editName}
                    onChange={(e) => {
                      setEditName(e.target.value)
                      setEditError('')
                    }}
                    className={`${FIELD} ${editError ? 'border-red-400' : 'border-slate-700'}`}
                  />
                  {editError && <p className="text-sm text-red-400">{editError}</p>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveRename}
                      className="flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white"
                    >
                      <Check size={16} />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200"
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-white">
                        {project.name}
                      </p>
                      <p className="text-sm text-slate-400">
                        {countText(subs.length)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        aria-label={`Rename ${project.name}`}
                        onClick={() => startRename(project.id, project.name)}
                        className="rounded-xl border border-slate-600 p-2 text-slate-200"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${project.name}`}
                        onClick={() => setConfirmId(project.id)}
                        className="rounded-xl border border-red-400/40 p-2 text-red-300"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <CostBlock subs={subs} />

                  {confirmId === project.id && (
                    <div className="mt-3 space-y-3 border-t border-slate-700/60 pt-3">
                      <p className="text-sm text-slate-200">
                        Delete {project.name}?
                        {subs.length > 0
                          ? ` Its ${countText(subs.length)} will NOT be deleted. They will just have no project.`
                          : ''}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(project.id)
                            setConfirmId(null)
                          }}
                          className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white"
                        >
                          Yes, delete project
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
                  )}
                </>
              )}
            </li>
          )
        })}

        <li className="rounded-2xl border border-dashed border-slate-600 bg-slate-800/40 p-4">
          <p className="text-lg font-semibold text-white">No project</p>
          <p className="text-sm text-slate-400">{countText(unassigned.length)}</p>
          <CostBlock subs={unassigned} />
        </li>
      </ul>

      <p className="text-xs text-slate-500">
        Only active, paying subscriptions are counted. Paused, cancelled and
        free-trial ones are left out. Different currencies are never added
        together. Weekly prices use 52 weeks per year.
      </p>
    </div>
  )
}