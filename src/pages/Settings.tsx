import { AlertTriangle, CloudCheck, HardDrive, Loader2, LogOut, RefreshCw, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { deleteAccount, sendDeleteCode } from '../api/account'
import { supabase } from '../api/supabaseClient'
import Modal from '../components/Modal'
import SignInForm from '../components/SignInForm'
import { useAuth } from '../hooks/auth'

export default function Settings() {
  const { session } = useAuth()
  return (
    <div className="space-y-6">
      <h1 className="px-1 text-2xl font-bold tracking-tight">Settings</h1>
      <section>
        <h2 className="section-title">Account</h2>
        {session ? <SignedIn email={session.user.email ?? ''} /> : <SignedOut />}
      </section>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">Privacy</Link>
        {' · '}
        <Link to="/terms" className="hover:text-slate-900 dark:hover:text-white">Terms</Link>
      </p>
    </div>
  )
}

function SignedOut() {
  return (
    <div className="card space-y-5 p-5">
      <div className="flex gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
          <HardDrive className="size-5" />
        </div>
        <div className="text-sm">
          <p className="font-semibold">Saved on this device only</p>
          <p className="mt-0.5 text-slate-500 dark:text-slate-400">
            Your tasks live only in this app on this device. Sign in to back them up and sync them to your other devices. Everything you've added so far comes with you.
          </p>
        </div>
      </div>
      <SignInForm autoFocus={false} />
    </div>
  )
}

function SignedIn({ email }: { email: string }) {
  const { upload, retryUpload, discardLocal } = useAuth()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  return (
    <div className="card divide-y divide-slate-100 dark:divide-slate-800">
      <div className="flex items-center gap-3 p-4">
        <div className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 uppercase dark:bg-indigo-950 dark:text-indigo-300">
          {email[0] ?? '?'}
        </div>
        <div className="min-w-0 text-sm">
          <p className="truncate font-medium" title={email}>{email}</p>
          {upload.status === 'idle' && (
            <p className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <CloudCheck className="size-3.5" /> Synced to your account
            </p>
          )}
          {upload.status === 'uploading' && (
            <p className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Loader2 className="size-3.5 animate-spin" /> Uploading this device's tasks…
            </p>
          )}
        </div>
      </div>

      {upload.status === 'error' && (
        <div className="space-y-3 p-4 text-sm">
          <p className="flex gap-2 text-red-600 dark:text-red-400">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              Couldn't upload this device's tasks to your account: {upload.message}. They're still saved here, and you're seeing them until the upload works.
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={retryUpload}>
              <RefreshCw className="size-4" /> Try again
            </button>
            <button className="btn-ghost" onClick={() => setConfirmDiscard(true)}>Discard this device's tasks</button>
          </div>
        </div>
      )}

      <div className="p-1.5">
        <button className="btn-ghost w-full justify-start" onClick={() => supabase.auth.signOut()}>
          <LogOut className="size-4" /> Sign out
        </button>
        <button className="btn-danger w-full justify-start" onClick={() => setConfirmDelete(true)}>
          <Trash2 className="size-4" /> Delete account
        </button>
      </div>

      {confirmDelete && <DeleteAccount email={email} onClose={() => setConfirmDelete(false)} />}
      {confirmDiscard && (
        <Modal title="Discard this device's tasks?" onClose={() => setConfirmDiscard(false)}>
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              The tasks, categories and history you created before signing in will be deleted from this device and won't be added to your account. This can't be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setConfirmDiscard(false)}>Cancel</button>
              <button className="btn bg-red-600 text-white hover:bg-red-500" onClick={() => { setConfirmDiscard(false); discardLocal() }}>
                Discard
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function DeleteAccount({ email, onClose }: { email: string; onClose: () => void }) {
  const [step, setStep] = useState<'confirm' | 'code'>('confirm')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sendCode = async () => {
    setBusy(true)
    setError(null)
    try {
      await sendDeleteCode()
      setCode('')
      setStep('code')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    }
    setBusy(false)
  }

  const run = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (!(await deleteAccount(code))) {
        setError('That code is wrong or has expired. Send a new code and try again.')
        setCode('')
        setBusy(false)
        return
      }
      // Signing out switches the app back to this device's (empty) data and clears the cache.
      await supabase.auth.signOut({ scope: 'local' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setBusy(false)
    }
  }

  return (
    <Modal title="Delete account" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600 dark:text-slate-300">
          This permanently deletes <span className="font-medium text-slate-900 dark:text-white">{email}</span> with all categories, tasks and history. It can't be undone.
        </p>
        {step === 'confirm' ? (
          <>
            <p className="text-slate-600 dark:text-slate-300">To make sure it's you, we'll email a 6-digit code to this address.</p>
            {error && <p className="text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn bg-red-600 text-white hover:bg-red-500" disabled={busy} onClick={sendCode}>
                {busy && <Loader2 className="size-4 animate-spin" />} Email me a code
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={run} className="space-y-4">
            <div>
              <label className="label" htmlFor="delete-code">Code from the email</label>
              <input
                id="delete-code"
                className="input tracking-[0.3em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={10}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            {error && <p className="text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" className="btn-ghost mr-auto text-xs" disabled={busy} onClick={sendCode}>Send a new code</button>
              <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn bg-red-600 text-white hover:bg-red-500" disabled={code.length < 6 || busy}>
                {busy && <Loader2 className="size-4 animate-spin" />} Delete forever
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
