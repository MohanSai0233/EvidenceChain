import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  UserRound,
  ShieldCheck,
  Mail,
  CalendarDays,
  Save,
  RefreshCw
} from 'lucide-react'

export default function Profile() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadProfile() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError) throw authError
        if (!authData.user) throw new Error('Not authenticated')

        const { data, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, role')
          .eq('id', authData.user.id)
          .single()

        if (profileError) throw profileError

        if (isMounted) {
          setProfile({
            ...data,
            full_name: data.full_name || '',
            email: authData.user.email || '',
            created_at: authData.user.created_at
          })
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load profile.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      isMounted = false
    }
  }, [])

  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError
      if (!authData.user) throw new Error('Not authenticated')

      const fullName = profile.full_name.trim()
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ full_name: fullName })
        .eq('id', authData.user.id)

      if (updateError) throw updateError

      setProfile((currentProfile) => ({
        ...currentProfile,
        full_name: fullName
      }))
      setMessage('Profile updated successfully.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="text-slate-400">Loading profile...</p>
  }

  if (!profile) {
    return <p role="alert" className="text-red-400">{error}</p>
  }

  const initials = profile.full_name
    ? profile.full_name
        .split(' ')
        .filter(Boolean)
        .map((word) => word[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'EC'

  const accountCreated = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString()
    : 'Not available'

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold">My Profile</h1>
        <p className="mt-2 text-slate-400">
          Professional account and identity management.
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-6">
        <div className="flex flex-wrap items-center gap-5">
          <div
            aria-hidden="true"
            className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-2xl font-bold"
          >
            {initials}
          </div>

          <div>
            <h2 className="text-2xl font-bold">
              {profile.full_name || 'User'}
            </h2>

            <p className="mt-1 text-slate-400">
              {profile.email}
            </p>

            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-blue-950 px-3 py-1 text-xs text-blue-300">
              <ShieldCheck size={14} />
              {profile.role || 'Role not assigned'}
            </span>
          </div>
        </div>
      </div>

      <form
        onSubmit={saveProfile}
        className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-6"
      >
        <div className="flex items-center gap-3">
          <UserRound className="text-blue-400" />
          <h2 className="text-xl font-semibold">
            Personal Information
          </h2>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="profile-full-name" className="text-sm text-slate-400">
              Full Name
            </label>

            <input
              id="profile-full-name"
              required
              maxLength={100}
              value={profile.full_name}
              onChange={(event) => setProfile({
                ...profile,
                full_name: event.target.value
              })}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="flex items-center gap-2 text-sm text-slate-400">
              <Mail size={15} />
              Email Address
            </label>

            <input
              id="profile-email"
              disabled
              value={profile.email}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white opacity-60"
            />
          </div>

          <div>
            <label htmlFor="profile-role" className="text-sm text-slate-400">
              Assigned Role
            </label>

            <input
              id="profile-role"
              disabled
              value={profile.role || 'Not assigned'}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white opacity-60"
            />
          </div>

          <div>
            <label htmlFor="profile-created-at" className="flex items-center gap-2 text-sm text-slate-400">
              <CalendarDays size={15} />
              Account Created
            </label>

            <input
              id="profile-created-at"
              disabled
              value={accountCreated}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white opacity-60"
            />
          </div>
        </div>

        <div className="mt-6 border-t border-slate-800 pt-5">
          {message && (
            <p className="mb-4 text-sm text-emerald-400">
              {message}
            </p>
          )}

          {error && (
            <p role="alert" className="mb-4 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving
              ? <RefreshCw size={18} className="animate-spin" />
              : <Save size={18} />
            }

            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      <div className="mt-6 rounded-xl border border-amber-800/50 bg-amber-950/20 p-5">
        <div className="flex items-center gap-2 text-amber-300">
          <ShieldCheck size={20} />
          <h3 className="font-semibold">Account Security</h3>
        </div>

        <p className="mt-2 text-sm text-slate-400">
          Your assigned role is read-only in this section.
          Role changes should be handled through an authorized
          administrative process.
        </p>
      </div>
    </div>
  )
}
