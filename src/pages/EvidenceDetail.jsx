
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { sha256File } from '../lib/hashFile'
import { verifyChain } from '../lib/chain'
import ChainVerifier from '../components/ChainVerifier'
import TransferPanel from './TransferPanel'

function EvidenceDetail() {
  const { id } = useParams()

  const [evidence, setEvidence] = useState(null)
  const [file, setFile] = useState(null)
  const [computedHash, setComputedHash] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')
  const [auditMessage, setAuditMessage] = useState('')
  const [reportLoading, setReportLoading] = useState(false)
  const [reportData, setReportData] = useState(null)
  const [reportError, setReportError] = useState('')
  const printAfterReport = useRef(false)

  useEffect(() => {
    async function loadEvidence() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('evidence')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        setError(error.message)
      } else {
        setEvidence(data)
      }

      setLoading(false)
    }

    loadEvidence()
  }, [id])

  useEffect(() => {
    if (!reportData || !printAfterReport.current) return

    printAfterReport.current = false
    window.print()
  }, [reportData])

  function handleFileChange(event) {
    const selected = event.target.files?.[0] || null

    setFile(selected)
    setComputedHash('')
    setResult(null)
    setError('')
    setAuditMessage('')
  }

  async function handleVerify(event) {
    event.preventDefault()

    if (!file || !evidence) {
      setError('Please select a file first.')
      return
    }

    setVerifying(true)
    setError('')
    setResult(null)
    setAuditMessage('')

    try {
      const computed = await sha256File(file)
      const ok = computed === evidence.sha256

      setComputedHash(computed)

      const { error: auditError } = await supabase
        .from('audit_log')
        .insert({
          evidence_id: evidence.id,
          action: ok ? 'VERIFIED_INTACT' : 'VERIFIED_MISMATCH',
          details: {
            computed,
          },
        })

      setResult(ok ? 'INTACT' : 'TAMPERED')

      if (auditError) {
        setAuditMessage(
          'Verification completed, but audit logging failed: ' +
          auditError.message
        )
      } else {
        setAuditMessage(
          'Verification result successfully recorded in audit log.'
        )
      }
    } catch (err) {
      setError(err.message || 'Verification failed.')
    } finally {
      setVerifying(false)
    }
  }

  async function generateReport({ downloadJson = true } = {}) {
    setReportLoading(true)
    setReportError('')
    setReportData(null)

    try {
      const { data: transfers, error: transferError } =
        await supabase
          .from('custody_transfers')
          .select('*')
          .eq('evidence_id', evidence.id)
          .order('created_at', { ascending: true })

      if (transferError) throw transferError

      const { data: auditEntries, error: auditError } =
        await supabase
          .from('audit_log')
          .select('*')
          .eq('evidence_id', evidence.id)
          .order('id', { ascending: true })

      if (auditError) throw auditError

      const entries = auditEntries || []
      const chainResult = await verifyChain(entries)

      const report = {
        reportTitle: 'EvidenceChain Audit Report',
        generatedAt: new Date().toISOString(),
        simulationNotice:
          'Simulation: synthetic data only. Not a certified forensic report.',
        evidence: {
          id: evidence.id,
          caseId: evidence.case_id,
          fileName: evidence.file_name,
          fileSize: evidence.file_size,
          sha256: evidence.sha256,
          currentHolder: evidence.current_holder
        },
        custodyHistory: transfers || [],
        auditTimeline: entries,
        chainVerification: entries.length === 0
          ? {
              status: 'NO AUDIT ENTRIES',
              entries: 0
            }
          : chainResult.ok
            ? {
                status: 'CHAIN INTACT',
                entries: entries.length
              }
            : {
                status: 'BREAK DETECTED',
                entryNo: chainResult.entryNo,
                entryId: chainResult.id,
                reason: chainResult.reason
              }
      }

      setReportData(report)

      if (downloadJson) {
        const blob = new Blob(
          [JSON.stringify(report, null, 2)],
          { type: 'application/json' }
        )
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')

        link.href = url
        link.download = `EvidenceChain_${evidence.case_id}_report.json`
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (err) {
      printAfterReport.current = false
      setReportError(
        err.message || 'Unable to generate report.'
      )
    } finally {
      setReportLoading(false)
    }
  }

  async function handlePrintReport() {
    printAfterReport.current = true
    await generateReport({ downloadJson: false })
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-transparent p-8 text-white">
        Loading evidence record...
      </main>
    )
  }

  if (error && !evidence) {
    return (
      <main className="min-h-screen bg-transparent p-8 text-white">
        <p className="text-red-400">{error}</p>
        <Link to="/dashboard" className="mt-4 inline-block text-blue-400">
          Back to Dashboard
        </Link>
      </main>
    )
  }

  if (!evidence) return null

  return (
    <main className="min-h-screen bg-transparent p-6 text-white">
      <div className="mx-auto max-w-3xl">

        <Link
          to="/dashboard"
          className="text-sm text-blue-400 hover:text-blue-300"
        >
          ← Back to Dashboard
        </Link>

        <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6">

          <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">
            Evidence Details
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            {evidence.file_name}
          </h1>

          <div className="mt-6 space-y-3 text-sm text-slate-300">
            <p>
              <strong>Case ID:</strong> {evidence.case_id}
            </p>

            <p>
              <strong>File size:</strong> {evidence.file_size} bytes
            </p>

            <div>
              <strong>Stored SHA-256:</strong>
              <p className="mt-2 break-all rounded-lg bg-slate-800 p-3 font-mono text-xs">
                {evidence.sha256}
              </p>
            </div>
          </div>

        </section>

        <ChainVerifier evidenceId={evidence.id} />

        <TransferPanel evidence={evidence} />

        <section className="print:hidden mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="text-2xl font-bold">
            Audit Report
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Generate a report containing evidence details,
            custody history and audit verification.
          </p>

          <button
            type="button"
            onClick={() => generateReport()}
            disabled={reportLoading}
            className="mt-5 w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
          >
            {reportLoading ? 'Generating...' : 'Export Report (JSON)'}
          </button>

          <button
            type="button"
            onClick={handlePrintReport}
            disabled={reportLoading}
            className="mt-3 w-full rounded-lg border border-slate-600 p-3 font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            Print / Save as PDF
          </button>

          {reportError && (
            <p role="alert" className="mt-4 text-sm text-red-400">
              {reportError}
            </p>
          )}

          {reportData && (
            <p className="mt-4 text-sm text-emerald-400">
              Report generated successfully.
            </p>
          )}
        </section>

        {reportData && (
          <section
            id="evidence-report"
            className="hidden bg-white p-8 text-black print:block"
          >
            <h1 className="text-3xl font-bold">
              EvidenceChain Audit Report
            </h1>

            <p className="mt-2 text-sm">
              Generated: {reportData.generatedAt}
            </p>

            <hr className="my-5" />

            <h2 className="text-xl font-bold">
              Evidence Details
            </h2>

            <p>Case ID: {reportData.evidence.caseId}</p>
            <p>File: {reportData.evidence.fileName}</p>
            <p>File size: {reportData.evidence.fileSize} bytes</p>
            <p>Current holder ID: {reportData.evidence.currentHolder}</p>

            <p className="mt-3 font-bold">SHA-256:</p>
            <p className="break-all font-mono text-xs">
              {reportData.evidence.sha256}
            </p>

            <hr className="my-5" />

            <h2 className="text-xl font-bold">
              Custody History
            </h2>

            {reportData.custodyHistory.map((item) => (
              <div key={item.id} className="my-3 border-b pb-3">
                <p>From: {item.from_user}</p>
                <p>To: {item.to_user}</p>
                <p>Status: {item.status}</p>
                <p>Time: {item.created_at}</p>
              </div>
            ))}

            <hr className="my-5" />

            <h2 className="text-xl font-bold">
              Audit Timeline
            </h2>

            {reportData.auditTimeline.map((item) => (
              <div key={item.id} className="my-3 border-b pb-3">
                <p>Action: {item.action}</p>
                <p>Time: {item.created_at}</p>
                <p className="break-all text-xs">
                  Hash: {item.entry_hash || 'Not available'}
                </p>
              </div>
            ))}

            <hr className="my-5" />

            <h2 className="text-xl font-bold">
              Chain Verification
            </h2>

            <p className="font-bold">
              {reportData.chainVerification.status}
            </p>

            {reportData.chainVerification.reason && (
              <>
                {reportData.chainVerification.entryId !== undefined && (
                  <p>Failing entry ID: {reportData.chainVerification.entryId}</p>
                )}
                <p>{reportData.chainVerification.reason}</p>
              </>
            )}

            <hr className="my-5" />

            <p className="text-sm">
              Simulation: synthetic data only.
              Not a certified forensic report.
            </p>
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6">

          <h2 className="text-2xl font-bold">
            Verify File Integrity
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Select the file you want to compare with the registered
            SHA-256 fingerprint.
          </p>

          <div className="mt-5 rounded-lg border border-amber-700/50 bg-amber-950/30 p-3 text-sm text-amber-300">
            SIMULATION — Use synthetic demonstration files only.
            Files are processed locally and are not uploaded.
          </div>

          <form onSubmit={handleVerify} className="mt-6 space-y-4">

            <input
              type="file"
              required
              onChange={handleFileChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white"
            />

            {file && (
              <p className="text-sm text-slate-400">
                Selected: {file.name}
              </p>
            )}

            <button
              type="submit"
              disabled={!file || verifying}
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {verifying ? 'Verifying...' : 'Verify File Integrity'}
            </button>

          </form>

          {error && (
            <p className="mt-4 rounded-lg bg-red-950/30 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          {result && (
            <div className={`mt-6 rounded-xl border p-5 ${
              result === 'INTACT'
                ? 'border-emerald-600 bg-emerald-950/30'
                : 'border-red-600 bg-red-950/30'
            }`}>

              <h3 className={`text-3xl font-bold ${
                result === 'INTACT'
                  ? 'text-emerald-400'
                  : 'text-red-400'
              }`}>
                {result === 'INTACT' ? '✓ INTACT' : '⚠ TAMPERED'}
              </h3>

              <p className="mt-2 text-sm text-slate-300">
                {result === 'INTACT'
                  ? 'The selected file matches the registered fingerprint.'
                  : 'The selected file does not match the registered fingerprint.'}
              </p>

              <div className="mt-5 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    STORED HASH
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-white">
                    {evidence.sha256}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    COMPUTED HASH
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-white">
                    {computedHash}
                  </p>
                </div>
              </div>
            </div>
          )}

          {auditMessage && (
            <p className="mt-4 text-sm text-slate-300">
              {auditMessage}
            </p>
          )}

        </section>
      </div>
      <style>{`
        @media print {
          @page {
            margin: 15mm;
          }

          body * {
            visibility: hidden !important;
          }

          #evidence-report,
          #evidence-report * {
            visibility: visible !important;
          }

          #evidence-report {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </main>
  )
}

export default EvidenceDetail
