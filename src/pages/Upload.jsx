
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { sha256File } from '../lib/hashFile'

function Upload() {
  const [file, setFile] = useState(null)
  const [cases, setCases] = useState([])
  const [caseUuid, setCaseUuid] = useState('')
  const [casesLoading, setCasesLoading] = useState(true)
  const [casesError, setCasesError] = useState('')
  const [hash, setHash] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadCases() {
      try {
        const { data, error } = await supabase
          .from('cases')
          .select('id, case_number, title')
          .order('created_at', { ascending: false })

        if (error) throw error
        if (isMounted) setCases(data || [])
      } catch (error) {
        if (isMounted) {
          setCasesError(error.message || 'Unable to load available cases.')
        }
      } finally {
        if (isMounted) setCasesLoading(false)
      }
    }

    loadCases()

    return () => {
      isMounted = false
    }
  }, [])

  async function handleFileChange(event) {
    const selectedFile = event.target.files?.[0]

    setFile(selectedFile || null)
    setHash('')
    setMessage('')
    setSuccess(false)

    if (!selectedFile) return

    if (selectedFile.size > 50 * 1024 * 1024) {
      setFile(null)
      setMessage('Please select a file smaller than 50 MB.')
      return
    }

    try {
      setLoading(true)
      const calculatedHash = await sha256File(selectedFile)
      setHash(calculatedHash)
    } catch (error) {
      setMessage('Hash calculation failed: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleUpload(event) {
    event.preventDefault()

    const selectedCase = cases.find((item) => item.id === caseUuid)

    if (!file || !hash || !selectedCase) {
      setMessage('Please select a case and provide a file.')
      return
    }

    try {
      setLoading(true)
      setMessage('')

      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError
      if (!authData.user) throw new Error('You must be signed in to register evidence.')

      const { data, error } = await supabase
        .from('evidence')
        .insert({
          case_id: selectedCase.case_number,
          case_uuid: selectedCase.id,
          file_name: file.name,
          file_size: file.size,
          sha256: hash,
          uploaded_by: authData.user.id,
          current_holder: authData.user.id
        })
        .select()
        .single()

      if (error) throw error

      setSuccess(true)
      setMessage(
        `Evidence registered successfully. Record ID: ${data.id}`
      )

      setFile(null)
      setHash('')
      setCaseUuid('')

      const input = document.getElementById('evidence-file')
      if (input) input.value = ''

    } catch (error) {
      setSuccess(false)
      setMessage('Registration failed: ' + (error.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-transparent p-6 text-white">
      <div className="mx-auto max-w-2xl">

        <p className="text-sm font-semibold tracking-widest text-blue-400">
          EVIDENCECHAIN / EVIDENCE
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Register New Evidence
        </h1>

        <p className="mt-3 text-slate-400">
          Calculate a SHA-256 fingerprint and register
          the evidence metadata securely.
        </p>

        <form
          onSubmit={handleUpload}
          className="mt-8 space-y-6 rounded-2xl border border-slate-700 bg-slate-900 p-6"
        >

          <div>
            <label htmlFor="evidence-case" className="mb-2 block text-sm font-medium">
              Case
            </label>

            <select
              id="evidence-case"
              required
              value={caseUuid}
              onChange={(event) => setCaseUuid(event.target.value)}
              disabled={casesLoading || casesError || cases.length === 0}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white disabled:opacity-60"
            >
              <option value="">
                {casesLoading ? 'Loading cases...' : 'Select a case'}
              </option>
              {cases.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.case_number} — {item.title}
                </option>
              ))}
            </select>

            {casesError && (
              <p role="alert" className="mt-2 text-sm text-red-400">
                Unable to load cases: {casesError}
              </p>
            )}

            {!casesLoading && !casesError && cases.length === 0 && (
              <p className="mt-2 text-sm text-amber-400">
                No cases are available. Create a case before registering evidence.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Select Synthetic Evidence File
            </label>

            <input
              id="evidence-file"
              type="file"
              required
              onChange={handleFileChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm"
            />

            <p className="mt-2 text-xs text-slate-500">
              Maximum size: 50 MB. The original file stays
              in your browser.
            </p>
          </div>

          {file && (
            <div className="rounded-lg bg-slate-800 p-4">
              <p className="font-medium">{file.name}</p>
              <p className="mt-1 text-sm text-slate-400">
                {(file.size / 1024).toFixed(2)} KB
              </p>
            </div>
          )}

          {hash && (
            <div className="rounded-lg border border-emerald-800 bg-emerald-950/30 p-4">
              <p className="text-sm font-semibold text-emerald-400">
                SHA-256 fingerprint
              </p>

              <p className="mt-3 break-all font-mono text-xs text-emerald-200">
                {hash}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || casesLoading || Boolean(casesError) || !file || !hash || !caseUuid}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? 'Processing...'
              : 'Register Evidence'}
          </button>

          {message && (
            <div className={`break-words rounded-lg p-4 text-sm ${
              success
                ? 'bg-emerald-950 text-emerald-300'
                : 'bg-slate-800 text-slate-300'
            }`}>
              {message}
            </div>
          )}

        </form>

        <p className="mt-5 text-center text-xs text-amber-400">
          SIMULATION — Synthetic data only.
        </p>

      </div>
    </main>
  )
}

export default Upload
