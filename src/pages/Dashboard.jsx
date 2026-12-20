
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import IncomingTransfers from '../components/IncomingTransfers'
import { supabase } from '../lib/supabase'

function Dashboard() {
  const [evidence, setEvidence] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadEvidence() {
      setLoading(true)
      setError('')

      const { data: evidenceData, error: evidenceError } =
        await supabase
          .from('evidence')
          .select('*')
          .order('created_at', { ascending: false })

      if (evidenceError) {
        setError(evidenceError.message)
        setLoading(false)
        return
      }

      const { data: profileData, error: profileError } =
        await supabase
          .from('profiles')
          .select('id, full_name')

      if (profileError) {
        setError(profileError.message)
        setLoading(false)
        return
      }

      setEvidence(evidenceData || [])
      setProfiles(profileData || [])
      setLoading(false)
    }

    loadEvidence()
  }, [])

  async function handleLogout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      alert(error.message)
    }
  }

  function getHolderName(holderId) {
    const profile = profiles.find(
      (p) => p.id === holderId
    )

    return profile?.full_name || 'Unknown holder'
  }

  return (
    <main className="min-h-screen bg-transparent px-6 py-8 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-5 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-widest text-blue-400">
              EVIDENCECHAIN
            </p>
            <h1 className="mt-2 text-3xl font-bold text-white">
              Evidence dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              SIMULATION: Synthetic data only.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/upload"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Upload new evidence
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Logout
            </button>
          </div>
        </header>

        <IncomingTransfers />

        <section className="mt-8">
          <h2 className="text-xl font-semibold text-white">
            Evidence records
          </h2>

          {loading && (
            <p className="mt-5 text-slate-400">Loading evidence...</p>
          )}

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-red-900 bg-red-950/50 p-4 text-sm text-red-300"
            >
              Error: {error}
            </p>
          )}

          {!loading && !error && evidence.length === 0 && (
            <p className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-400">
              No evidence uploaded yet.
            </p>
          )}

          <div className="mt-5 grid gap-4">
            {evidence.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6"
              >
                <h3 className="text-lg font-semibold text-white">
                  {item.file_name}
                </h3>

                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-400">Case ID</dt>
                    <dd className="mt-1 text-slate-200">{item.case_id}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">File size</dt>
                    <dd className="mt-1 text-slate-200">
                      {item.file_size} bytes
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-400">SHA-256</dt>
                    <dd className="mt-1 break-all font-mono text-xs text-slate-200">
                      {item.sha256}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Current holder</dt>
                    <dd className="mt-1 text-slate-200">
                      {getHolderName(item.current_holder)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Uploaded</dt>
                    <dd className="mt-1 text-slate-200">
                      {new Date(item.created_at).toLocaleString()}
                    </dd>
                  </div>
                </dl>

                <Link
                  to={`/evidence/${item.id}`}
                  className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500"
                >
                  View Details &amp; Verify
                </Link>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

export default Dashboard
