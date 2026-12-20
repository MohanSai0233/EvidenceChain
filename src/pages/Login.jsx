
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import LoginGridScan from '../components/LoginGridScan'

function Login() {
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        })

        if (error) throw error

        if (data.session) {
          setMessage('Account created successfully. You are signed in.')
        } else {
          setMessage(
            'Account created. Check your email for a confirmation link before signing in.'
          )
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error
        setMessage('Login successful.')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 p-6">
      <LoginGridScan />
      <section className="login-card-entrance relative z-10 w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900/90 p-8 shadow-xl backdrop-blur-md">
        <h1 className="text-3xl font-bold text-white">
          EvidenceChain
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Secure digital evidence management
        </p>

        <div className="mt-8 grid grid-cols-2 gap-2 rounded-lg bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setMessage('')
            }}
            className={`rounded-md py-2 text-sm font-medium ${
              mode === 'login'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300'
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('signup')
              setMessage('')
            }}
            className={`rounded-md py-2 text-sm font-medium ${
              mode === 'signup'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300'
            }`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-sm text-slate-300">
                Full name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 text-white outline-none focus:border-blue-500"
                placeholder="Your full name"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 text-white outline-none focus:border-blue-500"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 text-white outline-none focus:border-blue-500"
              placeholder="At least 6 characters"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login'
                : 'Create account'}
          </button>
        </form>

        {message && (
          <p className="mt-4 rounded-lg bg-slate-800 p-3 text-sm text-slate-200">
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          Demo prototype — use synthetic evidence only.
        </p>
      </section>
    </main>
  )
}

export default Login
