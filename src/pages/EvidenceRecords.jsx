import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  FileSearch,
  Upload,
  Eye,
  RefreshCw
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function fetchEvidenceRecords() {
  return supabase
    .from('evidence')
    .select('*')
    .order('created_at', { ascending: false })
}

export default function EvidenceRecords() {
  const [records, setRecords] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadRecords() {
    setLoading(true)
    setError('')

    const { data, error: loadError } = await fetchEvidenceRecords()

    if (loadError) {
      setError(loadError.message)
    } else {
      setRecords(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    let isMounted = true

    async function loadInitialRecords() {
      const { data, error: loadError } = await fetchEvidenceRecords()

      if (!isMounted) return

      if (loadError) {
        setError(loadError.message)
      } else {
        setRecords(data || [])
      }

      setLoading(false)
    }

    loadInitialRecords()

    return () => {
      isMounted = false
    }
  }, [])

  const query = search.trim().toLowerCase()
  const filteredRecords = records.filter((record) =>
    String(record.file_name || '').toLowerCase().includes(query) ||
    String(record.case_id || '').toLowerCase().includes(query)
  )

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Evidence Records
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            View and manage registered digital evidence.
          </p>
        </div>

        <Link
          to="/upload"
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500"
        >
          <Upload size={18} />
          Register Evidence
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Total Evidence Records
          </p>
          <p className="mt-2 text-3xl font-bold">
            {records.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Matching Records
          </p>
          <p className="mt-2 text-3xl font-bold">
            {filteredRecords.length}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search filename or case ID..."
            aria-label="Search filename or case ID"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-3 pl-10 pr-4 text-white outline-none focus:border-blue-500"
          />
        </div>

        <button
          type="button"
          onClick={loadRecords}
          disabled={loading}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 text-slate-300 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
          aria-label="Refresh records"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-800 bg-red-950/30 p-4 text-red-300"
        >
          {error}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
        {loading ? (
          <p className="p-8 text-center text-slate-400">
            Loading evidence records...
          </p>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <FileSearch
              size={42}
              className="mx-auto text-slate-600"
            />
            <h2 className="mt-4 text-lg font-semibold">
              No evidence records found
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Register evidence or change your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-slate-300">
                <tr>
                  <th scope="col" className="p-4">File Name</th>
                  <th scope="col" className="p-4">Case ID</th>
                  <th scope="col" className="p-4">Registered</th>
                  <th scope="col" className="p-4">SHA-256</th>
                  <th scope="col" className="p-4">Status</th>
                  <th scope="col" className="p-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-800/50">
                    <td className="p-4 font-medium">
                      {record.file_name || 'Unnamed file'}
                    </td>

                    <td className="p-4 text-slate-400">
                      {record.case_id || 'Unassigned'}
                    </td>

                    <td className="p-4 text-slate-400">
                      {record.created_at
                        ? new Date(record.created_at).toLocaleDateString()
                        : 'N/A'}
                    </td>

                    <td className="max-w-48 truncate p-4 font-mono text-xs text-slate-400">
                      {record.sha256 || 'N/A'}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
                        {record.status || 'Registered'}
                      </span>
                    </td>

                    <td className="p-4">
                      <Link
                        to={`/evidence/${record.id}`}
                        className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300"
                      >
                        <Eye size={16} />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Evidence records are displayed according to your
        authenticated account&apos;s database permissions.
      </p>
    </div>
  )
}
