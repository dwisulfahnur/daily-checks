import { ArrowLeft, ArrowRight, Loader2, Mail, MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { signInRedirectUrl } from '../api/authLinks'
import { supabase } from '../api/supabaseClient'
import { isDesktop, isMobileApp } from '../platform'

const linkTarget = isMobileApp ? 'ios' : isDesktop ? 'mac' : 'web'

/**
 * Email sign-in: Supabase sends a magic link AND a 6-digit code.
 * The link opens wherever it was asked for: this site, the iPhone app (Universal Link) or the Mac
 * app (`dailychecks://`); see authLinks.ts. The code is the fallback that always works, e.g. when
 * the email is read on another device, or in a home-screen web app, whose link opens Safari.
 */
export default function SignInForm({ onSignedIn, autoFocus = true }: { onSignedIn?: () => void; autoFocus?: boolean }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sendEmail = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: signInRedirectUrl(linkTarget, window.location.origin) },
    })
    setBusy(false)
    if (error) setError(error.message)
    else setStep('code')
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError(error.message)
    else onSignedIn?.()
  }

  return (
    <>
      {step === 'email' ? (
        <form onSubmit={sendEmail} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
              <input id="email" type="email" required autoFocus={autoFocus} autoComplete="email" className="input pl-10" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button className="btn-primary w-full py-2.5" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {busy ? 'Sending…' : 'Continue with email'}
            {!busy && <ArrowRight className="size-4" />}
          </button>
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            New here? This creates your free account. By continuing you agree to the{' '}
            <Link to="/terms" className="underline hover:text-slate-900 dark:hover:text-white">Terms</Link> and{' '}
            <Link to="/privacy" className="underline hover:text-slate-900 dark:hover:text-white">Privacy Policy</Link>.
          </p>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <MailCheck className="size-5" />
            </div>
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Tap the link or enter the code we sent to{' '}
              <span className="font-medium text-slate-900 dark:text-white">{email}</span>
            </p>
          </div>
          <input
            aria-label="Sign-in code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            autoFocus
            maxLength={10}
            className="input py-3 text-center font-mono text-xl tracking-[0.5em]"
            placeholder="••••••"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button className="btn-primary w-full py-2.5" disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {busy ? 'Checking…' : 'Sign in'}
          </button>
          <button type="button" className="btn-ghost w-full text-xs" onClick={() => { setStep('email'); setCode(''); setError(null) }}>
            <ArrowLeft className="size-3.5" /> Use a different email
          </button>
        </form>
      )}
    </>
  )
}
