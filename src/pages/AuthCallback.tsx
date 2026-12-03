import { AlertTriangle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { completeSignIn, parseCallbackUrl } from '../api/authLinks'
import Logo from '../components/Logo'

/** One exchange per code, even when React runs effects twice or the page re-mounts. */
const exchanges = new Map<string, Promise<void>>()

/**
 * Where an emailed sign-in link lands: in the browser directly, in the native apps via the deep link
 * (see DeepLinkSignIn). Exchanges the link's code for a session, then opens the app.
 */
export default function AuthCallback() {
  const location = useLocation()
  const navigate = useNavigate()
  const [exchangeError, setExchangeError] = useState<string | null>(null)
  const params = useMemo(
    () => parseCallbackUrl(`${window.location.origin}/auth/callback${location.search}${location.hash}`),
    [location.search, location.hash],
  )
  const code = params && 'code' in params ? params.code : null
  const error = params && 'error' in params ? params.error : exchangeError

  useEffect(() => {
    if (!code) return
    let exchange = exchanges.get(code)
    if (!exchange) {
      exchange = completeSignIn(code)
      exchanges.set(code, exchange)
    }
    let cancelled = false
    exchange.then(
      () => !cancelled && navigate('/', { replace: true }),
      (e: unknown) => !cancelled && setExchangeError(e instanceof Error ? e.message : 'Sign-in failed'),
    )
    return () => {
      cancelled = true
    }
  }, [code, navigate])

  if (!params) return <Navigate to="/" replace />

  return (
    <div className="grid min-h-dvh place-items-center px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      {error ? (
        <div className="card w-full max-w-sm space-y-4 p-6 text-sm">
          <p className="flex gap-2 font-semibold">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" /> This sign-in link didn't work
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            A link only works on the device and app where you asked for it, and only once. Enter the 6-digit code from the same email instead, or request a new email.
          </p>
          {/* "Code verifier not found" just means "opened elsewhere", which the text above already says */}
          {!/code verifier/i.test(error) && <p className="text-xs text-slate-500 dark:text-slate-400">{error}</p>}
          <Link to="/settings" replace className="btn-primary w-full">Go to sign-in</Link>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <Logo className="size-10 motion-safe:animate-pulse" />
          Signing you in…
        </div>
      )}
    </div>
  )
}
