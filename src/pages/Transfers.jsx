import { useEffect, useState } from 'react'
import { ArrowLeftRight, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'

function pairTransferEvents(events) {
  const transfers = []
  const pendingByEvidence = new Map()

  for (const event of events) {
    const evidenceId = event.evidence_id
    const evidenceKey = String(evidenceId ?? 'unknown')

    if (event.action === 'TRANSFER_REQUESTED') {
      const transfer = {
        key: `request-${event.id}`,
        evidenceId,
        requestedAt: event.created_at,
        acknowledgedAt: null,
        status: 'Pending acknowledgement'
      }

      transfers.push(transfer)
      const pending = pendingByEvidence.get(evidenceKey) || []
      pending.push(transfer)
      pendingByEvidence.set(evidenceKey, pending)
      continue
    }

    const pending = pendingByEvidence.get(evidenceKey) || []
    const request = pending.shift()

    if (request) {
      request.acknowledgedAt = event.created_at
      request.status = 'Acknowledged'
    } else {
      transfers.push({
        key: `acknowledgement-${event.id}`,
        evidenceId,
        requestedAt: null,
        acknowledgedAt: event.created_at,
        status: 'Acknowledgement without request event'
      })
    }
  }

  return transfers.reverse()
}

function formatTimestamp(value) {
  if (!value) return 'Not recorded'

  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Invalid timestamp'
    : date.toLocaleString()
}

export default function Transfers() {
  const [reloadKey, setReloadKey] = useState(0)
  const [transferState, setTransferState] = useState({
    key: -1,
    records: [],
    error: ''
  })

  const loading = transferState.key !== reloadKey
  const transfers = loading ? [] : transferState.records
  const error = loading ? '' : transferState.error

  useEffect(() => {
    let active = true

    async function loadTransfers() {
      try {
        const { data, error: loadError } = await supabase
          .from('audit_log')
          .select('id, evidence_id, action, created_at')
          .in('action', ['TRANSFER_REQUESTED', 'TRANSFER_ACKNOWLEDGED'])
          .order('id', { ascending: true })

        if (!active) return

        if (loadError) {
          setTransferState({
            key: reloadKey,
            records: [],
            error: loadError.message
          })
          return
        }

        setTransferState({
          key: reloadKey,
          records: pairTransferEvents(data || []),
          error: ''
        })
      } catch (loadError) {
        if (!active) return
        setTransferState({
          key: reloadKey,
          records: [],
          error: loadError instanceof Error
            ? loadError.message
            : 'Unable to load transfer history.'
        })
      }
    }

    loadTransfers()

    return () => {
      active = false
    }
  }, [reloadKey])

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <ArrowLeftRight className="text-blue-400" size={26} />
            <h1 className="text-3xl font-bold">Custody Transfers</h1>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Read-only transfer history from the audit log. This page does not
            create or acknowledge transfers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey(value => value + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </header>

      {loading && (
        <p className="mt-8 rounded-xl border border-slate-700 bg-slate-900 p-6 text-slate-400" role="status">
          Loading transfer history...
        </p>
      )}

      {error && (
        <p role="alert" className="mt-8 rounded-xl border border-red-800 bg-red-950/30 p-5 text-red-300">
          Unable to load transfer history: {error}
        </p>
      )}

      {!loading && !error && transfers.length === 0 && (
        <div className="mt-8 rounded-xl border border-slate-700 bg-slate-900 p-10 text-center">
          <ArrowLeftRight className="mx-auto text-slate-500" size={34} />
          <h2 className="mt-3 font-semibold">No transfer history found</h2>
          <p className="mt-2 text-sm text-slate-400">
            Audit log entries for requested or acknowledged transfers will
            appear here.
          </p>
        </div>
      )}

      {!loading && !error && transfers.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-700 bg-slate-900">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-700 text-slate-400">
              <tr>
                <th scope="col" className="p-4">Evidence ID</th>
                <th scope="col" className="p-4">Requested</th>
                <th scope="col" className="p-4">Acknowledged</th>
                <th scope="col" className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map(transfer => (
                <tr key={transfer.key} className="border-b border-slate-800 last:border-0">
                  <td className="p-4 font-mono text-xs text-slate-300">
                    {transfer.evidenceId ?? 'Unknown'}
                  </td>
                  <td className="p-4 text-slate-300">
                    {formatTimestamp(transfer.requestedAt)}
                  </td>
                  <td className="p-4 text-slate-300">
                    {formatTimestamp(transfer.acknowledgedAt)}
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      transfer.status === 'Acknowledged'
                        ? 'bg-emerald-950 text-emerald-300'
                        : transfer.status === 'Pending acknowledgement'
                          ? 'bg-amber-950 text-amber-300'
                          : 'bg-red-950 text-red-300'
                    }`}>
                      {transfer.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
