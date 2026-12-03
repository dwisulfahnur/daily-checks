import { CalendarDays, CheckCircle2, CloudUpload, Settings as SettingsIcon, Tags } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { hasStarted } from './api/localStore'
import { isSupabaseConfigured } from './api/supabaseClient'
import DeepLinkSignIn from './components/DeepLinkSignIn'
import DesktopTraySync from './components/DesktopTraySync'
import Logo from './components/Logo'
import { useAuth } from './hooks/auth'
import AuthCallback from './pages/AuthCallback'
import Categories from './pages/Categories'
import History from './pages/History'
import Landing from './pages/Landing'
import { Privacy, Terms } from './pages/Legal'
import Login from './pages/Login'
import Settings from './pages/Settings'
import Setup from './pages/Setup'
import Support from './pages/Support'
import Today from './pages/Today'
import { isDesktop, isNativeApp, onDesktopEvent } from './platform'

const NAV = [
  { to: '/', label: 'Today', icon: CheckCircle2 },
  { to: '/history', label: 'History', icon: CalendarDays },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]

export default function App() {
  const { session, loading } = useAuth()
  // Re-render on navigation: "Get started" on the landing page records the choice, then goes to `/`.
  useLocation()

  if (!isSupabaseConfigured) return <Setup />
  if (loading)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Logo className="size-10 motion-safe:animate-pulse" />
      </div>
    )

  // The app works without an account (data stays on the device). Only first-time web visitors
  // see the marketing page at `/`; the native apps open straight on Today.
  const showLanding = !session && !isNativeApp && !hasStarted()

  return (
    <>
      <DeepLinkSignIn />
      <Routes>
        {/* Legal pages use the public layout whether or not you're signed in */}
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/support" element={<Support />} />
        <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
        {/* Emailed sign-in links land here (browser), or are routed here (native deep links) */}
        <Route path="/auth/callback" element={<AuthCallback />} />
        {showLanding && <Route path="/" element={<Landing />} />}
        <Route path="*" element={<AppShell />} />
      </Routes>
    </>
  )
}

function AppShell() {
  const navigate = useNavigate()
  const { session } = useAuth()
  // "New Task…" in the desktop menu bar menu: go to Today and open the task form.
  useEffect(() => onDesktopEvent('new-task', () => navigate('/', { state: { newTask: Date.now() } })), [navigate])

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col pb-24 md:pb-8">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-slate-100/80 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-xl dark:bg-slate-950/80">
        <span className="flex shrink-0 items-center gap-2 text-[15px] font-semibold tracking-tight whitespace-nowrap">
          <Logo className="size-7" />
          Daily Checks
        </span>
        <nav className="ml-auto hidden gap-1 rounded-xl bg-slate-200/60 p-1 md:flex dark:bg-slate-900">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end
              className={({ isActive }) =>
                `btn rounded-lg px-3 py-1.5 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`
              }
            >
              <n.icon className="size-4" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        {!session && (
          <Link to="/settings" className="btn-ghost ml-auto shrink-0 px-2.5 py-1.5 text-xs whitespace-nowrap md:ml-0">
            <CloudUpload className="size-4" /> Sign in to sync
          </Link>
        )}
      </header>

      {isDesktop && <DesktopTraySync />}

      <main className="flex-1 px-4 pt-1 pb-4">
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/history" element={<History />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Bottom tab bar on phones and narrow windows */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-slate-200/70 bg-white/85 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden dark:border-slate-800 dark:bg-slate-900/85">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-medium transition ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <n.icon className="size-6" strokeWidth={isActive ? 2.25 : 1.75} />
                {n.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
