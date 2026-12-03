import { supabase } from './supabaseClient'

/** The live website. The iPhone app's sign-in links point here (Universal Links, see tauri.conf.json). */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? 'https://daily-checks.app').replace(/\/$/, '')

export type LinkTarget = 'web' | 'ios' | 'mac'

/**
 * Where the emailed sign-in link should lead, per platform:
 * - web: this site's own /auth/callback (also works on localhost while developing)
 * - iPhone: the live site's /auth/callback, which iOS opens in the app (Universal Link)
 * - Mac: the `dailychecks://` URL scheme, which macOS opens in the installed app
 * Every one of these must be listed under Supabase → Authentication → URL Configuration → Redirect URLs.
 */
export function signInRedirectUrl(target: LinkTarget, origin: string): string {
  if (target === 'mac') return 'dailychecks://auth/callback'
  if (target === 'ios') return `${SITE_URL}/auth/callback`
  return `${origin}/auth/callback`
}

export type CallbackParams = { code: string } | { error: string } | null

/**
 * Reads a sign-in link that came back: the browser's /auth/callback URL, or the deep link a native
 * app was opened with. Returns null for any other URL.
 */
export function parseCallbackUrl(raw: string): CallbackParams {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  const isCallback =
    (url.protocol === 'dailychecks:' && url.host === 'auth' && url.pathname.replace(/\/$/, '') === '/callback') ||
    (/^https?:$/.test(url.protocol) && url.pathname.replace(/\/$/, '') === '/auth/callback')
  if (!isCallback) return null
  // Errors can come in the query or (for some Supabase errors) in the fragment.
  const params = new URLSearchParams(url.search)
  for (const [k, v] of new URLSearchParams(url.hash.slice(1))) if (!params.has(k)) params.set(k, v)
  const error = params.get('error_description') ?? params.get('error')
  if (error) return { error: error.replace(/\+/g, ' ') }
  const code = params.get('code')
  return code ? { code } : null
}

/** Exchanges a link's one-time code for a session (fires SIGNED_IN, which uploads local data). */
export async function completeSignIn(code: string): Promise<void> {
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) throw error
}
