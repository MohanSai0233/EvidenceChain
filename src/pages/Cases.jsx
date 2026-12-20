import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { FolderOpen, Plus, Search } from 'lucide-react'

async function fetchCasesWithEvidenceCounts() {
  const [caseResult, evidenceResult] = await Promise.all([
    supabase
      .from('cases')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('evidence')
      .select('case_uuid')
      .not('case_uuid', 'is', null)
  ])

  if (caseResult.error) throw caseResult.error
  if (evidenceResult.error) throw evidenceResult.error

  const evidenceCounts = (evidenceResult.data || []).reduce((counts, item) => {
    counts.set(item.case_uuid, (counts.get(item.case_uuid) || 0) + 1)
    return counts
  }, new Map())

  return (caseResult.data || []).map((item) => ({
    ...item,
    evidence_count: evidenceCounts.get(item.id) || 0
  }))
}

const emptyForm = {
  case_number: '',
  title: '',
  description: '',
  status: 'open'
}

export default function Cases() {
  const [cases, setCases] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyForm)

  async function loadCases() {
    setLoading(true)
    setError('')

    try {
      setCases(await fetchCasesWithEvidenceCounts())
    } catch (loadError) {
      setError(loadError.message || 'Unable to load cases.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true

    async function loadInitialCases() {
      try {
        const caseRecords = await fetchCasesWithEvidenceCounts()
        if (isMounted) setCases(caseRecords)
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load cases.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadInitialCases()

    return () => {
      isMounted = false
    }
  }, [])

  async function createCase(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError
      if (!authData.user) throw new Error('User not authenticated.')

      const { error: insertError } = await supabase
        .from('cases')
        .insert({
          case_number: form.case_number.trim(),
          title: form.title.trim(),
          description: form.description.trim(),
          status: form.status,
          created_by: authData.user.id
        })

      if (insertError) throw insertError

      setForm(emptyForm)
      setShowForm(false)
      await loadCases()
    } catch (createError) {
      setError(createError.message || 'Unable to create case.')
    } finally {
      setSaving(false)
    }
  }

  const query = search.trim().toLowerCase()
  const filtered = cases.filter((item) =>
    `${item.case_number || ''} ${item.title || ''}`
      .toLowerCase()
      .includes(query)
  )

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Case Management</h1>
          <p className="mt-2 text-slate-400">
            Organize and manage case records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((isOpen) => !isOpen)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500"
        >
          <Plus size={18} />
          {showForm ? 'Cancel' : 'Create Case'}
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ['Total Cases', cases.length],
          ['Open', cases.filter((item) => item.status === 'open').length],
          ['Under Review', cases.filter((item) => item.status === 'under_review').length]
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={createCase}
          className="mt-8 space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-6"
        >
          <h2 className="text-xl font-semibold">New Case Registration</h2>

          <input
            required
            placeholder="Case Reference Number"
            aria-label="Case reference number"
            value={form.case_number}
            onChange={(event) => setForm({
              ...form,
              case_number: event.target.value
            })}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
          />

          <input
            required
            placeholder="Case Title"
            aria-label="Case title"
            value={form.title}
            onChange={(event) => setForm({
              ...form,
              title: event.target.value
            })}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
          />

          <textarea
            placeholder="Case Description"
            aria-label="Case description"
            value={form.description}
            onChange={(event) => setForm({
              ...form,
              description: event.target.value
            })}
            className="min-h-28 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
          />

          <select
            aria-label="Case status"
            value={form.status}
            onChange={(event) => setForm({
              ...form,
              status: event.target.value
            })}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
          >
            <option value="open">Open</option>
            <option value="under_review">Under Review</option>
            <option value="closed">Closed</option>
          </select>

          {error && <p role="alert" className="text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? 'Creating...' : 'Save Case'}
          </button>
        </form>
      )}

      <div className="relative mt-8">
        <Search className="absolute left-3 top-3.5 text-slate-500" size={18} />
        <input
          type="search"
          placeholder="Search cases..."
          aria-label="Search cases"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 py-3 pl-10 pr-4 text-white"
        />
      </div>

      {error && !showForm && (
        <p role="alert" className="mt-4 text-red-400">{error}</p>
      )}

      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-slate-400">Loading cases...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-10 text-center">
            <FolderOpen className="mx-auto text-slate-500" size={36} />
            <p className="mt-3 text-slate-300">No cases found.</p>
          </div>
        ) : filtered.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="text-xs text-blue-400">{item.case_number}</p>
                <h3 className="mt-1 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400">
                  {item.description || 'No description provided.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-400">
                  <span>Evidence records: {item.evidence_count}</span>
                  <span>
                    Created: {item.created_at
                      ? new Date(item.created_at).toLocaleDateString()
                      : 'N/A'}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="h-fit rounded-full bg-slate-800 px-3 py-1 text-xs capitalize text-slate-300">
                  {(item.status || 'unknown').replace(/_/g, ' ')}
                </span>
                <Link
                  to={`/cases/${item.id}`}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  Open Case
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
