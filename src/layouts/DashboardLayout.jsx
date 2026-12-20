import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
  UserRound,
  Settings,
  LogOut,
  Menu,
  X
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import SilkBackground from '../components/SilkBackground'
import BranchedNavigation from '../components/BranchedNavigation'

export default function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  async function handleLogout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      alert(error.message)
      return
    }

    navigate('/login')
  }

  return (
    <div className="relative min-h-screen bg-slate-950 text-white">
      <SilkBackground />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-slate-950/35"
      />

      {menuOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-300 lg:translate-x-0 ${
        menuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div>
            <h1 className="text-2xl font-bold text-blue-400">
              EvidenceChain
            </h1>
            <p className="text-xs text-slate-400">
              Digital Evidence Management
            </p>
          </div>

          <button
            onClick={() => setMenuOpen(false)}
            className="lg:hidden"
          >
            <X />
          </button>
        </div>

        <BranchedNavigation onNavigate={() => setMenuOpen(false)} />

        <div className="space-y-2 border-t border-slate-800 p-4">
          <NavLink
            to="/profile"
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
                isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'
              }`
            }
          >
            <UserRound size={19} />
            My Profile
          </NavLink>

          <NavLink
            to="/settings"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 hover:bg-slate-800"
          >
            <Settings size={19} />
            Settings
          </NavLink>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-400 hover:bg-red-950/30"
          >
            <LogOut size={19} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="relative z-10 min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-slate-800 bg-slate-950/85 px-5 backdrop-blur">
          <button
            onClick={() => setMenuOpen(true)}
            className="mr-4 text-slate-300 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={24} />
          </button>

          <p className="text-sm text-slate-400">
            EvidenceChain / Workspace
          </p>
        </header>

        <main className="p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
