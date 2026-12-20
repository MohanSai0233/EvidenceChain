import { useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ChainVerifier from '../components/ChainVerifier'

export default function Audit() {
  const [reloadKey, setReloadKey] = useState(0)
  const [evidenceId, setEvidenceId] = useState('')
  const [evidenceState, setEvidenceState] = useState({
    key: -1,
    records: [],
    error: ''
  })

  const loading = evidenceState.key !== reloadKey
  const evidence = loading ? [] : evidenceState.records
  const error = loading ? '' : evidenceState.error

  useEffect(() => {
    let active = true

    async function loadEvidence() {
      try {
        const { data, error: loadError } = await supabase
          .from('evidence')
          .select('id, case_id, file_name')
          .order('created_at', { ascending: false })

        if (!active) return

        if (loadError) {
          setEvidenceState({
            key: reloadKey,
            records: [],
            error: loadError.message
          })
          return
        }

        const records = data || []
        setEvidenceState({
          key: reloadKey,
          records,
          error: ''
        })
        setEvidenceId(currentId => {
          const stillAvailable = records.some(
            record => String(record.id) === currentId
          )
          return stillAvailable
            ? currentId
            : records[0]
              ? String(records[0].id)
              : ''
        })
      } catch (loadError) {
        if (!active) return
        setEvidenceState({
          key: reloadKey,
          records: [],
          error: loadError instanceof Error
            ? loadError.message
            : 'Unable to load evidence records.'
        })
      }
    }

    loadEvidence()

    return () => {
      active = false
    }
  }, [reloadKey])

  const selectedEvidence = evidence.find(
    record => String(record.id) === evidenceId
  )

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-blue-400" size={28} />
            <h1 className="text-3xl font-bold">Audit &amp; Verification</h1>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            Review an evidence record&apos;s audit timeline and verify its
            SHA-256 hash chain. File verification results and chain integrity
            are separate: a recorded file mismatch does not by itself mean the
            audit chain is broken.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey(value => value + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh evidence
        </button>
      </div>

      <section className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-6">
        <label
          htmlFor="audit-evidence"
          className="block text-sm font-medium text-slate-300"
        >
          Select evidence
        </label>

        {loading ? (
          <p className="mt-3 text-sm text-slate-400" role="status">
            Loading evidence records...
          </p>
        ) : error ? (
          <p role="alert" className="mt-3 text-sm text-red-300">
            Unable to load evidence records: {error}
          </p>
        ) : evidence.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            No evidence records are available to audit.
          </p>
        ) : (
          <>
            <select
              id="audit-evidence"
              value={evidenceId}
              onChange={event => setEvidenceId(event.target.value)}
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white focus:border-blue-500 focus:outline-none"
            >
              {evidence.map(record => (
                <option key={record.id} value={String(record.id)}>
                  {record.case_id || 'No case'} — {record.file_name || 'Unnamed evidence'}
                </option>
              ))}
            </select>

            {selectedEvidence && (
              <p className="mt-3 break-all text-xs text-slate-500">
                Evidence ID: {selectedEvidence.id}
              </p>
            )}
          </>
        )}
      </section>

      {!loading && !error && selectedEvidence && (
        <ChainVerifier
          key={evidenceId}
          evidenceId={selectedEvidence.id}
        />
      )}

      <p className="mt-6 text-xs text-slate-500">
        Simulation only: use synthetic demonstration evidence for testing.
      </p>
    </div>
  )
}
