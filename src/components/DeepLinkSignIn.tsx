import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { parseCallbackUrl } from '../api/authLinks'
import { isNativeApp } from '../platform'

/** The last deep link handled, so a reloaded window doesn't replay a used (one-time) link. */
const LAST_KEY = 'dc.lastDeepLink'

/**
 * Native apps only: when a sign-in link opens the app (a Universal Link on iPhone, `dailychecks://`
 * on Mac), hand it to the /auth/callback page, which finishes the sign-in. Renders nothing.
 */
export default function DeepLinkSignIn() {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isNativeApp) return
    let unlisten: (() => void) | undefined
    let cancelled = false

    const handle = (urls: string[] | null | undefined) => {
      for (const raw of urls ?? []) {
        if (!parseCallbackUrl(raw) || localStorage.getItem(LAST_KEY) === raw) continue
        localStorage.setItem(LAST_KEY, raw)
        const url = new URL(raw)
        navigate(`/auth/callback${url.search}${url.hash}`)
      }
    }

    void import('@tauri-apps/plugin-deep-link').then(async ({ getCurrent, onOpenUrl }) => {
      const stop = await onOpenUrl(handle) // clicked while the app is running
      if (cancelled) return stop()
      unlisten = stop
      handle(await getCurrent()) // the link that launched the app
    })
    return () => {
      cancelled = true
      unlisten?.()
    }
  }, [navigate])

  return null
}
