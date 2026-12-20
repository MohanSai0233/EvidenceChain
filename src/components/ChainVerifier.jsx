import { useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { verifyChain } from '../lib/chain'

export default function ChainVerifier({ evidenceId }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [entriesState, setEntriesState] = useState({
    key: null,
    rows: [],
    error: ''
  })
  const [verificationState, setVerificationState] = useState({
    key: null,
    verifying: false,
    result: null,
    error: ''
  })

  const requestKey = evidenceId ? `${evidenceId}:${reloadKey}` : ''
  const isCurrentRequest = entriesState.key === requestKey
  const rows = isCurrentRequest ? entriesState.rows : []
  const loading = Boolean(evidenceId) && !isCurrentRequest
  const loadError = isCurrentRequest ? entriesState.error : ''
  const isCurrentVerification = verificationState.key === requestKey
  const result = isCurrentVerification ? verificationState.result : null
  const verifying = isCurrentVerification && verificationState.verifying
  const verificationError = isCurrentVerification
    ? verificationState.error
    : ''

  useEffect(() => {
    if (!evidenceId) return undefined

    let active = true
    const key = `${evidenceId}:${reloadKey}`

    async function loadEntries() {
      try {
        const { data, error } = await supabase
          .from('audit_log')
          .select('id, evidence_id, action, created_at, payload, prev_hash, entry_hash')
          .eq('evidence_id', evidenceId)
          .order('id', { ascending: true })

        if (!active) return

        if (error) {
          setEntriesState({
            key,
            rows: [],
            error: error.message
          })
          return
        }

        setEntriesState({
          key,
          rows: data || [],
          error: ''
        })
      } catch (error) {
        if (!active) return
        setEntriesState({
          key,
          rows: [],
          error: error instanceof Error
            ? error.message
            : 'Unable to load audit history.'
        })
      }
    }

    loadEntries()

    return () => {
      active = false
    }
  }, [evidenceId, reloadKey])

  async function runVerification() {
    if (!isCurrentRequest || rows.length === 0) return

    const key = requestKey
    setVerificationState({
      key,
      verifying: true,
      result: null,
      error: ''
    })

    try {
      const verification = await verifyChain(rows)
      setVerificationState({
        key,
        verifying: false,
        result: verification,
        error: ''
      })
    } catch (error) {
      setVerificationState({
        key,
        verifying: false,
        result: null,
        error: error instanceof Error
          ? error.message
          : 'Chain verification failed.'
      })
    }
  }

  return (
    <section
      aria-busy={loading || verifying}
      className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6 text-white"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-blue-400" size={22} />
            <h2 className="text-xl font-bold">
              Audit Chain Verification
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Verify the audit hashes and their links in ascending entry ID order.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey(value => value + 1)}
          disabled={loading || !evidenceId}
          aria-label="Reload audit history"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Reload
        </button>
      </div>

      <p className="mt-3 text-sm text-slate-400">
        File-integrity mismatches and audit-chain integrity are separate checks.
        A <span className="font-mono">VERIFIED_MISMATCH</span> action can still
        belong to an intact audit chain.
      </p>

      {loading && (
        <p className="mt-5 text-slate-400" role="status">
          Loading audit entries...
        </p>
      )}

      {loadError && (
        <p role="alert" className="mt-5 rounded-lg border border-red-800 bg-red-950/30 p-4 text-red-300">
          Unable to load audit history: {loadError}
        </p>
      )}

      {!loading && !loadError && (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-300">
              Total audit entries: {rows.length}
            </p>
            <button
              type="button"
              onClick={runVerification}
              disabled={verifying || rows.length === 0}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {verifying ? 'Verifying...' : 'Verify Chain'}
            </button>
          </div>

          {verificationError && (
            <p role="alert" className="mt-4 rounded-lg border border-red-800 bg-red-950/30 p-4 text-red-300">
              Verification could not be completed: {verificationError}
            </p>
          )}

          {result && (
            <div
              role="status"
              className={`mt-5 rounded-xl border p-4 ${
                result.ok
                  ? 'border-emerald-700 bg-emerald-950/30'
                  : 'border-red-700 bg-red-950/30'
              }`}
            >
              <h3 className={`text-lg font-bold ${
                result.ok ? 'text-emerald-300' : 'text-red-300'
              }`}>
                {result.ok
                  ? `CHAIN INTACT (${result.totalEntries} entries)`
                  : 'CHAIN BROKEN'}
              </h3>
              {!result.ok && (
                <p className="mt-2 text-sm text-red-200">
                  {result.entryNo
                    ? `Failure at entry #${result.entryNo}`
                    : 'Audit data could not be verified'}
                  {result.id !== undefined ? ` (ID ${result.id})` : ''}: {result.reason}
                </p>
              )}
            </div>
          )}

          {rows.length === 0 ? (
            <div className="mt-5 rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-center">
              <p className="font-medium">No audit entries for this evidence yet.</p>
              <p className="mt-2 text-sm text-slate-400">
                There is no chain history to verify.
              </p>
            </div>
          ) : (
            <ol className="mt-6 space-y-3">
              {rows.map((entry, index) => {
                const isFailure = result && !result.ok && (
                  result.id !== undefined
                    ? String(result.id) === String(entry.id)
                    : result.entryNo === index + 1
                )

                return (
                  <li
                    key={entry.id ?? `entry-${index}`}
                    className={`rounded-lg border p-4 ${
                      isFailure
                        ? 'border-red-500 bg-red-950/30'
                        : 'border-slate-700 bg-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold">
                        Entry #{index + 1} (ID {entry.id ?? 'unknown'}) — {entry.action || 'Unknown action'}
                      </p>
                      <time className="text-xs text-slate-400">
                        {entry.created_at
                          ? new Date(entry.created_at).toLocaleString()
                          : 'Timestamp unavailable'}
                      </time>
                    </div>

                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Entry hash
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-slate-300">
                      {entry.entry_hash || 'Not available'}
                    </p>

                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Previous hash
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-slate-400">
                      {entry.prev_hash || 'Not available'}
                    </p>
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
