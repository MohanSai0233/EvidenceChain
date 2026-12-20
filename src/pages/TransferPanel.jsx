
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function TransferPanel({ evidence }) {
  const [users, setUsers] = useState([])
  const [recipient, setRecipient] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadUsers() {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .order('full_name')

      if (error) {
        setError(error.message)
        return
      }

      const { data: authData } =
        await supabase.auth.getUser()

      const currentUserId = authData?.user?.id

      setUsers(
        (data || []).filter(
          user => user.id !== currentUserId
        )
      )
    }

    loadUsers()
  }, [])

  async function requestTransfer(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!recipient) {
      setError('Please select a recipient.')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.rpc(
        'request_transfer',
        {
          p_evidence_id: evidence.id,
          p_to_user: recipient,
          p_note: note.trim() || null
        }
      )

      if (error) throw error

      setMessage('Transfer request submitted successfully.')
      setRecipient('')
      setNote('')
    } catch (err) {
      setError(err.message || 'Transfer request failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6 text-white">
      <h2 className="text-xl font-bold">
        Transfer Evidence Custody
      </h2>

      <p className="mt-2 text-sm text-slate-400">
        Select another registered user to receive this evidence.
      </p>

      <form onSubmit={requestTransfer} className="mt-5 space-y-4">

        <div>
          <label className="mb-2 block text-sm font-medium">
            Recipient
          </label>

          <select
            value={recipient}
            onChange={e => setRecipient(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            required
          >
            <option value="">Choose a recipient</option>

            {users.map(user => (
              <option key={user.id} value={user.id}>
                {user.full_name || 'Unnamed user'}
                {user.role ? ` (${user.role})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Transfer note (optional)
          </label>

          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            maxLength={500}
            placeholder="Reason for transferring custody..."
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            rows={3}
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-950 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-lg bg-emerald-950 p-3 text-sm text-emerald-300">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || users.length === 0}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? 'Submitting...' : 'Request Transfer'}
        </button>

        {users.length === 0 && (
          <p className="text-sm text-amber-400">
            No other registered profiles are available.
          </p>
        )}
      </form>
    </section>
  )
}
