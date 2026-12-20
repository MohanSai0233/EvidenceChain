import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import { supabase } from './lib/supabase'
import Loader from './components/Loader'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import EvidenceDetail from './pages/EvidenceDetail'
import DashboardLayout from './layouts/DashboardLayout'

import Profile from './pages/Profile'
import Cases from './pages/Cases'
import CaseDetail from './pages/CaseDetail'
import EvidenceRecords from './pages/EvidenceRecords'
import Audit from './pages/Audit'
import Transfers from './pages/Transfers'
import Settings from './pages/Settings'

function ProtectedRoute({ session, children }) {
  if (!session) {
    return <Navigate to="/login" replace />
  }

  return children
}

function AppContent() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    let sessionReady = false
    let minimumLoaderTimeElapsed = false

    function finishLoadingWhenReady() {
      if (isMounted && sessionReady && minimumLoaderTimeElapsed) {
        setLoading(false)
      }
    }

    const minimumLoaderTimer = window.setTimeout(() => {
      minimumLoaderTimeElapsed = true
      finishLoadingWhenReady()
    }, 2500)

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession()

      if (!isMounted) return

      if (error) console.error('Session error:', error.message)

      setSession(data?.session ?? null)
      sessionReady = true
      finishLoadingWhenReady()
    }

    loadSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!isMounted) return

      setSession(newSession)
      sessionReady = true
      finishLoadingWhenReady()
    })

    return () => {
      isMounted = false
      window.clearTimeout(minimumLoaderTimer)
      subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return <Loader />
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          session
            ? <Navigate to="/dashboard" replace />
            : <Login />
        }
      />

      <Route
        element={
          <ProtectedRoute session={session}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/evidence/:id" element={<EvidenceDetail />} />

        <Route path="/profile" element={<Profile />} />
        <Route path="/cases" element={<Cases />} />
        <Route path="/cases/:id" element={<CaseDetail />} />

        <Route
          path="/evidence-records"
          element={<EvidenceRecords />}
        />

        <Route
          path="/transfers"
          element={<Transfers />}
        />

        <Route
          path="/audit"
          element={<Audit />}
        />

        <Route
          path="/settings"
          element={<Settings />}
        />
      </Route>

      <Route
        path="*"
        element={
          <Navigate
            to={session ? '/dashboard' : '/login'}
            replace
          />
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}
