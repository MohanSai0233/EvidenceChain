import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  ArrowLeft,
  FolderOpen,
  FileSearch,
  ShieldCheck
} from 'lucide-react'

export default function CaseDetail() {
  const { id } = useParams()

  const [caseData, setCaseData] = useState(null)
  const [evidence, setEvidence] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadCase() {
      setLoading(true)
      setError('')

      try {
        const { data: caseRecord, error: caseError } =
          await supabase
            .from('cases')
            .select('*')
            .eq('id', id)
            .single()

        if (caseError) throw caseError

        const { data: evidenceRecords, error: evidenceError } =
          await supabase
            .from('evidence')
            .select('id, case_id, case_uuid, file_name, file_size, sha256, created_at')
            .eq('case_uuid', id)
            .order('created_at', { ascending: false })

        if (evidenceError) throw evidenceError

        if (isMounted) {
          setCaseData(caseRecord)
          setEvidence(evidenceRecords || [])
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load case.')
          setCaseData(null)
          setEvidence([])
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadCase()

    return () => {
      isMounted = false
    }
  }, [id])

  if (loading) {
    return <p className="text-slate-400">Loading case...</p>
  }

  if (error) {
    return (
      <div role="alert" className="text-red-400">
        {error}
        <div>
          <Link to="/cases" className="text-blue-400">
            Back to Cases
          </Link>
        </div>
      </div>
    )
  }

  if (!caseData) return null

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to="/cases"
        className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
      >
        <ArrowLeft size={17} />
        Back to Cases
      </Link>

      <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6">
        <div className="flex items-center gap-3">
          <FolderOpen size={28} className="text-blue-400" />
          <div>
            <p className="text-xs text-blue-400">
              {caseData.case_number}
            </p>
            <h1 className="text-3xl font-bold">
              {caseData.title}
            </h1>
          </div>
        </div>

        <p className="mt-5 text-slate-400">
          {caseData.description || 'No case description available.'}
        </p>

        <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-400">
          <span>Status: {caseData.status || 'Unknown'}</span>
          <span>
            Created: {caseData.created_at
              ? new Date(caseData.created_at).toLocaleDateString()
              : 'N/A'}
          </span>
          <span>Evidence records: {evidence.length}</span>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-5 flex items-center gap-3">
          <FileSearch className="text-blue-400" />
          <h2 className="text-2xl font-bold">
            Associated Evidence
          </h2>
        </div>

        {evidence.length === 0 ? (
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-8 text-center">
            <ShieldCheck className="mx-auto text-slate-500" size={32} />
            <p className="mt-3 text-slate-400">
              No evidence linked to this case yet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {evidence.map((item) => (
              <Link
                key={item.id}
                to={`/evidence/${item.id}`}
                className="block rounded-xl border border-slate-700 bg-slate-900 p-5 hover:border-blue-500"
              >
                <h3 className="font-semibold">
                  {item.file_name}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  Case: {item.case_id}
                </p>

                <p className="mt-2 break-all font-mono text-xs text-slate-500">
                  SHA-256: {item.sha256}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  {item.created_at
                    ? new Date(item.created_at).toLocaleString()
                    : 'Date unavailable'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
