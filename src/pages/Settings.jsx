import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Info,
  LogOut,
  RefreshCw,
  Settings as SettingsIcon,
  UserRound
} from 'lucide-react'
import packageJson from '../../package.json'
import { supabase } from '../lib/supabase'

function formatDate(value) {
  if (!value) return 'Not available'

  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : date.toLocaleDateString()
}

export default function Settings() {
  const [reloadKey, setReloadKey] = useState(0)
  const [settingsState, setSettingsState] = useState({
    key: -1,
    user: null,
    profile: null,
    error: '',
    profileError: ''
  })
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const navigate = useNavigate()

  const loading = settingsState.key !== reloadKey
  const user = loading ? null : settingsState.user
  const profile = loading ? null : settingsState.profile
  const error = loading ? '' : settingsState.error
  const profileError = loading ? '' : settingsState.profileError

  useEffect(() => {
    let active = true

    async function loadSettings() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError) throw authError
        if (!authData.user) throw new Error('You are not signed in.')

        const { data: profileData, error: loadProfileError } =
          await supabase
            .from('profiles')
            .select('full_name, role')
            .eq('id', authData.user.id)
            .maybeSingle()

        if (!active) return

        setSettingsState({
          key: reloadKey,
          user: authData.user,
          profile: loadProfileError ? null : profileData,
          error: '',
          profileError: loadProfileError?.message || ''
        })
      } catch (loadError) {
        if (!active) return
        setSettingsState({
          key: reloadKey,
          user: null,
          profile: null,
          error: loadError instanceof Error
            ? loadError.message
            : 'Unable to load account information.',
          profileError: ''
        })
      }
    }

    loadSettings()

    return () => {
      active = false
    }
  }, [reloadKey])

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')

    try {
      const { error: authError } = await supabase.auth.signOut()
      if (authError) throw authError
      navigate('/login', { replace: true })
    } catch (authError) {
      setSignOutError(authError instanceof Error
        ? authError.message
        : 'Unable to sign out.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <SettingsIcon className="text-blue-400" size={26} />
            <h1 className="text-3xl font-bold">Settings</h1>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Account information and application details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey(key => key + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </header>

      {loading && (
        <p className="mt-8 text-slate-400" role="status">
          Loading account information...
        </p>
      )}

      {error && (
        <p role="alert" className="mt-8 rounded-xl border border-red-800 bg-red-950/30 p-5 text-red-300">
          Unable to load account information: {error}
        </p>
      )}

      {!loading && !error && user && (
        <>
          <section className="mt-8 rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <UserRound className="text-blue-400" size={22} />
              <div>
                <h2 className="text-lg font-semibold">Account Information</h2>
                <p className="text-sm text-slate-400">
                  Details from your authenticated account and profile.
                </p>
              </div>
            </div>

            {profileError && (
              <p role="alert" className="mt-4 rounded-lg border border-amber-800 bg-amber-950/30 p-3 text-sm text-amber-300">
                Profile details could not be loaded: {profileError}
              </p>
            )}

            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Full Name</dt>
                <dd className="mt-1 font-medium">
                  {profile?.full_name || user.user_metadata?.full_name || 'Not available'}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-slate-500">Email Address</dt>
                <dd className="mt-1 break-all font-medium">
                  {user.email || 'Not available'}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-slate-500">Account Role</dt>
                <dd className="mt-1 font-medium">
                  {profile?.role || 'Not assigned'}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-slate-500">Account Created</dt>
                <dd className="mt-1 font-medium">
                  {formatDate(user.created_at)}
                </dd>
              </div>

              <div className="sm:col-span-2">
                <dt className="text-sm text-slate-500">User ID</dt>
                <dd className="mt-1 break-all font-mono text-xs text-slate-400">
                  {user.id}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-slate-800 pt-5">
              {signOutError && (
                <p role="alert" className="mb-4 text-sm text-red-400">
                  Unable to sign out: {signOutError}
                </p>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-2 rounded-lg border border-red-800 px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-950/40 disabled:cursor-wait disabled:opacity-50"
              >
                {signingOut
                  ? <RefreshCw size={16} className="animate-spin" />
                  : <LogOut size={16} />
                }
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </section>

          <section className="mt-6 rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center gap-3">
              <Info className="text-blue-400" size={22} />
              <h2 className="text-lg font-semibold">Application Information</h2>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Application</dt>
                <dd className="font-medium">EvidenceChain</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Version</dt>
                <dd className="font-medium">{packageJson.version}</dd>
              </div>
            </dl>
          </section>
        </>
      )}
    </div>
  )
}
