import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { markStarted } from '../api/localStore'
import Logo from '../components/Logo'
import SignInForm from '../components/SignInForm'
import { isNativeApp } from '../platform'

/** Standalone sign-in page (also linked from the landing page). */
export default function Login() {
  const navigate = useNavigate()
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-600/15" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to="/" aria-label="Daily Checks home">
            <Logo className="mb-4 size-14 drop-shadow-lg" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Daily Checks</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your home, office & project checklist, synced everywhere.</p>
        </div>
        <div className="card p-6 shadow-xl shadow-slate-900/5">
          <SignInForm onSignedIn={() => navigate('/', { replace: true })} />
        </div>
        <div className="mt-5 text-center">
          <Link to="/" replace onClick={markStarted} className="btn-ghost mx-auto flex w-fit text-sm">
            Continue without an account <ArrowRight className="size-4" />
          </Link>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Your tasks stay on this device. Sign in later from Settings to sync.</p>
        </div>
        {!isNativeApp && (
          <Link to="/" className="btn-ghost mx-auto mt-4 flex w-fit text-xs">
            <ArrowLeft className="size-3.5" /> Back to home
          </Link>
        )}
      </div>
    </div>
  )
}
