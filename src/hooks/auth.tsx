import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { setCloudUser } from '../api/backend'
import { hasLocalChanges, resetLocal } from '../api/localStore'
import { supabase } from '../api/supabaseClient'
import { uploadLocalData } from '../api/sync'

export type UploadState = { status: 'idle' } | { status: 'uploading' } | { status: 'error'; message: string }

interface AuthState {
  session: Session | null
  /** True until we know whether to show this device's data or the account's. */
  loading: boolean
  /** Where the app reads and writes right now (see `api/backend.ts`). */
  mode: 'local' | 'cloud'
  /** Moving this device's data into the account after sign-in. */
  upload: UploadState
  retryUpload: () => void
  /** Drop this device's data instead of uploading it, and switch to the account's data. */
  discardLocal: () => void
}

const noop = () => {}
const AuthContext = createContext<AuthState>({
  session: null,
  loading: true,
  mode: 'local',
  upload: { status: 'idle' },
  retryUpload: noop,
  discardLocal: noop,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'local' | 'cloud'>('local')
  const [upload, setUpload] = useState<UploadState>({ status: 'idle' })
  /** The account the api currently talks to, or null for this device. */
  const cloudUser = useRef<string | null>(null)
  /** The account whose switch-over (maybe an upload) is running, so repeated auth events don't start another. */
  const switching = useRef<string | null>(null)

  const switchTo = useCallback(
    (userId: string | null) => {
      if (cloudUser.current === userId) return
      cloudUser.current = userId
      setCloudUser(userId)
      // Cached data belongs to the previous store.
      qc.clear()
      setMode(userId ? 'cloud' : 'local')
    },
    [qc],
  )

  const apply = useCallback(
    async (next: Session | null) => {
      const userId = next?.user.id ?? null
      if (!userId) {
        switching.current = null
        switchTo(null)
        setUpload({ status: 'idle' })
        setLoading(false)
        return
      }
      // Token refreshes and repeat events for the same account change nothing.
      if (cloudUser.current === userId || switching.current === userId) return
      switching.current = userId
      if (cloudUser.current) switchTo(null)

      if (hasLocalChanges()) {
        // Stay on this device's data until the upload is done, so nothing written meanwhile is lost.
        setLoading(false)
        setUpload({ status: 'uploading' })
        try {
          await uploadLocalData()
        } catch (e) {
          if (switching.current === userId) {
            switching.current = null
            setUpload({ status: 'error', message: e instanceof Error ? e.message : 'Upload failed' })
          }
          return
        }
      }
      if (switching.current !== userId) return // signed out (or switched account) meanwhile
      switching.current = null
      switchTo(userId)
      setUpload({ status: 'idle' })
      setLoading(false)
    },
    [switchTo],
  )

  const latest = useRef<Session | null>(null)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      latest.current = next
      setSession(next)
      // Deferred: Supabase must not be called from inside this callback.
      setTimeout(() => void apply(next), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [apply])

  const retryUpload = useCallback(() => void apply(latest.current), [apply])
  const discardLocal = useCallback(() => {
    resetLocal()
    void apply(latest.current)
  }, [apply])

  return (
    <AuthContext.Provider value={{ session, loading, mode, upload, retryUpload, discardLocal }}>{children}</AuthContext.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components -- tiny hook colocated with its provider
export const useAuth = () => useContext(AuthContext)
